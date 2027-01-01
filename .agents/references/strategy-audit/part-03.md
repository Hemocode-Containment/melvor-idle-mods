# Player strategy audit ledger (3 of 10)

[Previous: part-02.md](./part-02.md) · [Summary](../strategy-audit.md) · [Next: part-04.md](./part-04.md)

### [Combat Guide/Into the Abyss · revision 87035](https://wiki.melvoridle.com/index.php?title=Combat_Guide/Into_the_Abyss&oldid=87035)

[combat-guide-into-the-abyss](../strategies/combat-guide-into-the-abyss.md). Possibly outdated; last updated for 1.3. The source marks itself incomplete, including missing skill-tree paths and nonexistent Into the Abyss FAQ pages.

<a id="combat-guide-into-the-abyss--entry"></a>

#### combat-guide-into-the-abyss:entry

**Entry and reversed combat triangle.** Complete Impending Darkness before entry. Obtain Superior Undead, Dragon, Magic and Gods enhancements beforehand.

**Inputs:** Base gates and stronghold requirements only; never substitute Normal DR for Abyssal Resistance.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence combat-guide-into-the-abyss:entry 1645001ba63f4ee4f3b2c2db3d132575a053325ed4ed36ff01b1efc3e0927799 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Base prerequisites** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Impending Darkness clears 0; strongholds Stronghold of the Undead standard  augmented melvorF:Undead_Enhancement_1,melvorF:Undead_Enhancement_2,melvorF:Undead_Enhancement_3 superior melvorF:Undead_Enhancement_1_Augmented,melvorF:Undead_Enhancement_2_Augmented,melvorF:Undead_Enhancement_3_Augmented | Stronghold of Magic standard  augmented melvorF:Magic_Enhancement_1,melvorF:Magic_Enhancement_2,melvorF:Magic_Enhancement_3 superior melvorF:Magic_Enhancement_1_Augmented,melvorF:Magic_Enhancement_2_Augmented,melvorF:Magic_Enhancement_3_Augmented | Stronghold of Dragons standard  augmented melvorF:Dragon_Enhancement_1,melvorF:Dragon_Enhancement_2,melvorF:Dragon_Enhancement_3 superior melvorF:Dragon_Enhancement_1_Augmented,melvorF:Dragon_Enhancement_2_Augmented,melvorF:Dragon_Enhancement_3_Augmented | Stronghold of the Gods standard  augmented melvorF:Gods_Enhancement_1,melvorF:Gods_Enhancement_2,melvorF:Gods_Enhancement_3 superior melvorF:Gods_Enhancement_1_Augmented,melvorF:Gods_Enhancement_2_Augmented,melvorF:Gods_Enhancement_3_Augmented
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Tier prerequisites are not current ownership or earned reward probability.
  - **coverage:** An Abyss entry or reversed triangle is not represented.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-into-the-abyss--crossover"></a>

#### combat-guide-into-the-abyss:crossover

**Starting Gear; Stats and Buffs.** Scaled or Ranged Power shield, Blazing Helmet, Perfect Sight Legs, Voodoo Trinket, Eradicating Gloves (m), Malice (m), Fury/Agile/Lurker gems, Elusive Boots; Fox/Spider vs Centaur/Dragon, Siren or Occultist + Lightning Spirit; Critical Strike IV 20% vs Shadeveil IV 20% and 50% application.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-into-the-abyss:crossover 9130279b04a3383738d2e9577ecda79b76351f1c49bb47bdbd0b89c8a0a9525d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Reversed triangle, soul prayers and Abyssal loadouts cannot be scored by the Normal damage model.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Scaled_Shield: no captured static modifiers; melvorF:Scaled_Shield equipment stats rangedAttackBonus=25,magicAttackBonus=-10,rangedStrengthBonus=28,meleeDefenceBonus=38,rangedDefenceBonus=38,magicDefenceBonus=29,resistance=8; base selector melvorF:Scaled_Shield | Shield_Of_Ranged_Power: melvorF:Shield_Of_Ranged_Power:melvorD:rangedMaxHit=10; melvorF:Shield_Of_Ranged_Power:melvorD:rangedCritChance=10; melvorF:Shield_Of_Ranged_Power equipment stats resistance=9; base selector melvorF:Shield_Of_Ranged_Power | Blazing_Helmet: melvorTotH:Blazing_Helmet:melvorD:effectIgnoreChance=10; melvorTotH:Blazing_Helmet equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeDefenceBonus=83,rangedDefenceBonus=85,magicDefenceBonus=-1,resistance=12; base selector none | Perfect_Sight_Legs: melvorTotH:Perfect_Sight_Legs:melvorD:accuracyRating=20; melvorTotH:Perfect_Sight_Legs equipment stats rangedAttackBonus=42,magicAttackBonus=-13,rangedStrengthBonus=12,meleeDefenceBonus=71,rangedDefenceBonus=76,magicDefenceBonus=64,resistance=12; base selector none | Voodoo_Trinket: melvorTotH:Voodoo_Trinket:melvorD:allowNonMagicCurses=1; melvorTotH:Voodoo_Trinket equipment stats meleeDefenceBonus=-120,rangedDefenceBonus=-120,magicDefenceBonus=-120; base selector none | Eradicating_Gloves: melvorAoD:Eradicating_Gloves:melvorD:unholyMarkOnHit=1; melvorAoD:Eradicating_Gloves:melvorD:allowUnholyPrayerUse=1; melvorAoD:Eradicating_Gloves equipment stats stabAttackBonus=20,slashAttackBonus=20,blockAttackBonus=20,rangedAttackBonus=20,magicAttackBonus=20,meleeStrengthBonus=15,rangedStrengthBonus=4,magicDamageBonus=8,meleeDefenceBonus=30,rangedDefenceBonus=30,magicDefenceBonus=30,resistance=9; base selector none | Ring_of_Malice: melvorAoD:Ring_of_Malice:melvorD:unholyMarkOnHit=1; melvorAoD:Ring_of_Malice:melvorD:allowUnholyPrayerUse=1; base selector none | Combination_Fury_Gem: no captured static modifiers; base selector none | Agile_Gem: no captured static modifiers; base selector none | Lurker_Gem: no captured static modifiers; base selector none | Elusive_Boots: no captured static modifiers; melvorAoD:Elusive_Boots equipment stats resistance=3; base selector none | Enhanced_Township_Food_Scroll: melvorItA:Enhanced_Township_Food_Scroll:melvorD:skillXP=3; melvorItA:Enhanced_Township_Food_Scroll:melvorD:abyssalSkillXP=3; melvorItA:Enhanced_Township_Food_Scroll:melvorD:additionalPrimaryProductChance=5; melvorItA:Enhanced_Township_Food_Scroll:melvorD:flatMonsterRespawnInterval=-200; melvorItA:Enhanced_Township_Food_Scroll:melvorD:dragonBreathDamage=-10; base selector none | Fear_Consumable_III: melvorItA:Fear_Consumable_III:melvorD:effectIgnoreChance=40; base selector none | Abyssal_Resist_Consumable_III: melvorItA:Abyssal_Resist_Consumable_III:melvorD:flatResistance=8; base selector none | Critical_Strike_Potion_IV: no captured static modifiers; base selector none | Shadeveil_Potion_IV: no captured static modifiers; base selector none | Minotaur: melvorF:Summoning_Familiar_Minotaur:melvorD:meleeMaxHit=3; melvorF:Summoning_Familiar_Minotaur:melvorD:meleeAccuracyRating=3; melvorItA:Summoning_Familiar_Abyssal_Minotaur:melvorD:meleeMaxHit=3; melvorItA:Summoning_Familiar_Abyssal_Minotaur:melvorD:meleeAccuracyRating=3; melvorF:Summoning_Familiar_Minotaur equipment stats summoningMaxhit=7.8; melvorItA:Summoning_Familiar_Abyssal_Minotaur equipment stats summoningMaxhit=70; base selector melvorF:Summoning_Familiar_Minotaur | Centaur: melvorF:Summoning_Familiar_Centaur:melvorD:rangedMaxHit=3; melvorF:Summoning_Familiar_Centaur:melvorD:rangedAccuracyRating=3; melvorItA:Summoning_Familiar_Abyssal_Centaur:melvorD:rangedMaxHit=3; melvorItA:Summoning_Familiar_Abyssal_Centaur:melvorD:rangedAccuracyRating=3; melvorF:Summoning_Familiar_Centaur equipment stats summoningMaxhit=9.7; melvorItA:Summoning_Familiar_Abyssal_Centaur equipment stats summoningMaxhit=90; base selector melvorF:Summoning_Familiar_Centaur | Witch: melvorF:Summoning_Familiar_Witch:melvorD:magicMaxHit=3; melvorF:Summoning_Familiar_Witch:melvorD:magicAccuracyRating=3; melvorItA:Summoning_Familiar_Abyssal_Witch:melvorD:magicMaxHit=3; melvorItA:Summoning_Familiar_Abyssal_Witch:melvorD:magicAccuracyRating=3; melvorF:Summoning_Familiar_Witch equipment stats summoningMaxhit=11.6; melvorItA:Summoning_Familiar_Abyssal_Witch equipment stats summoningMaxhit=110; base selector melvorF:Summoning_Familiar_Witch | Spectre: no captured static modifiers; melvorTotH:Summoning_Familiar_Spectre equipment stats summoningMaxhit=21.7; base selector none | Fox: melvorTotH:Summoning_Familiar_Fox:melvorD:summoningMaxHit=5; melvorTotH:Summoning_Familiar_Fox:melvorD:skillInterval=-5; base selector none | Siren: no captured static modifiers; melvorTotH:Summoning_Familiar_Siren equipment stats summoningMaxhit=20.7; base selector none | Occultist: melvorF:Summoning_Familiar_Occultist:melvorD:evasion=10; melvorItA:Summoning_Familiar_Abyssal_Occultist:melvorD:evasion=10; melvorF:Summoning_Familiar_Occultist equipment stats summoningMaxhit=4; melvorItA:Summoning_Familiar_Abyssal_Occultist equipment stats summoningMaxhit=40; base selector melvorF:Summoning_Familiar_Occultist | Dragon: melvorD:Dragon_Throwing_Knife:melvorD:ammoPreservationChance=15; melvorD:Dragonfire_Shield:melvorD:flatMaxHitpoints=3; melvorD:Dragonfire_Shield:melvorD:dragonBreathDamage=-30; melvorF:Dragon_Javelin:melvorD:ammoPreservationChance=15; melvorF:Dragonbreath_Deterer:melvorD:dragonBreathDamage=-10; melvorF:Dragon_Enhancement_1:melvorD:rangedCritChance=2; melvorF:Dragon_Enhancement_2:melvorD:masteryXP=2; melvorF:Dragon_Enhancement_3:melvorD:damageDealtToMonstersInArea=3; melvorF:Dragon_Enhancement_1_Augmented:melvorD:rangedCritChance=4; melvorF:Dragon_Enhancement_2_Augmented:melvorD:masteryXP=4; melvorF:Dragon_Enhancement_3_Augmented:melvorD:damageDealtToMonstersInArea=6; melvorF:Dragon_Enhancement_Superior:melvorD:rangedCritChance=4; melvorF:Dragon_Enhancement_Superior:melvorD:masteryXP=4; melvorF:Dragon_Enhancement_Superior:melvorD:damageDealtToMonstersInArea=6; melvorAoD:Dragon_Helmet_T_B:melvorD:barrierSummonDamage=15; melvorAoD:Dragon_Helmet_T_B:melvorD:flatBarrierSummonDamage=4.5; melvorAoD:Dragon_Helmet_T_B:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Platelegs_T_B:melvorD:barrierSummonDamage=15; melvorAoD:Dragon_Platelegs_T_B:melvorD:flatBarrierSummonDamage=4.5; melvorAoD:Dragon_Platelegs_T_B:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Platebody_T_B:melvorD:barrierSummonDamage=15; melvorAoD:Dragon_Platebody_T_B:melvorD:flatBarrierSummonDamage=4.5; melvorAoD:Dragon_Platebody_T_B:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Helmet_T_C:melvorD:barrierSummonDamage=15; melvorAoD:Dragon_Helmet_T_C:melvorD:flatBarrierSummonDamage=4.5; melvorAoD:Dragon_Helmet_T_C:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Helmet_T_C:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Platelegs_T_C:melvorD:barrierSummonDamage=15; melvorAoD:Dragon_Platelegs_T_C:melvorD:flatBarrierSummonDamage=4.5; melvorAoD:Dragon_Platelegs_T_C:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Platelegs_T_C:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Platebody_T_C:melvorD:barrierSummonDamage=15; melvorAoD:Dragon_Platebody_T_C:melvorD:flatBarrierSummonDamage=4.5; melvorAoD:Dragon_Platebody_T_C:melvorD:effectIgnoreChance=25; melvorAoD:Dragon_Platebody_T_C:melvorD:effectIgnoreChance=25; melvorF:DragonFight:melvorD:flatMonsterRespawnInterval=-300; melvorF:DragonFight:melvorD:autoEatEfficiency=-16; melvorD:Dragon_Dagger equipment stats attackSpeed=2200,stabAttackBonus=50,slashAttackBonus=25,blockAttackBonus=50,meleeStrengthBonus=40; melvorD:Dragon_Sword equipment stats attackSpeed=2400,stabAttackBonus=67,slashAttackBonus=41,blockAttackBonus=26,meleeStrengthBonus=63; melvorD:Dragon_Battleaxe equipment stats attackSpeed=3100,stabAttackBonus=-2,slashAttackBonus=35,blockAttackBonus=35,meleeStrengthBonus=149; melvorD:Dragon_2H_Sword equipment stats attackSpeed=3600,stabAttackBonus=-4,slashAttackBonus=115,blockAttackBonus=115,meleeStrengthBonus=167; melvorD:Dragon_Helmet equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeDefenceBonus=45,rangedDefenceBonus=46,magicDefenceBonus=-1; melvorD:Dragon_Boots equipment stats rangedAttackBonus=-1,magicAttackBonus=-3,meleeDefenceBonus=16; melvorD:Dragon_Platelegs equipment stats rangedAttackBonus=-7,magicAttackBonus=-21,meleeDefenceBonus=68,rangedDefenceBonus=65,magicDefenceBonus=-4; melvorD:Dragon_Platebody equipment stats rangedAttackBonus=-10,magicAttackBonus=-30,meleeDefenceBonus=109,rangedDefenceBonus=106,magicDefenceBonus=-6; melvorD:Dragon_Shield equipment stats rangedAttackBonus=-2,magicAttackBonus=-8,meleeDefenceBonus=56,rangedDefenceBonus=58,magicDefenceBonus=-1; melvorD:Dragon_Helmet_T_S equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeStrengthBonus=7,meleeDefenceBonus=50,rangedDefenceBonus=46,magicDefenceBonus=-1; melvorD:Dragon_Boots_T_S equipment stats rangedAttackBonus=-1,magicAttackBonus=-3,meleeStrengthBonus=7,meleeDefenceBonus=18; melvorD:Dragon_Platelegs_T_S equipment stats rangedAttackBonus=-7,magicAttackBonus=-21,meleeStrengthBonus=7,meleeDefenceBonus=75,rangedDefenceBonus=65,magicDefenceBonus=-4; melvorD:Dragon_Platebody_T_S equipment stats rangedAttackBonus=-10,magicAttackBonus=-30,meleeStrengthBonus=7,meleeDefenceBonus=120,rangedDefenceBonus=106,magicDefenceBonus=-6; melvorD:Dragon_Shield_T_S equipment stats rangedAttackBonus=-2,magicAttackBonus=-8,meleeStrengthBonus=7,meleeDefenceBonus=62,rangedDefenceBonus=58,magicDefenceBonus=-1; melvorD:Dragon_Helmet_T_G equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeStrengthBonus=8,meleeDefenceBonus=56,rangedDefenceBonus=46,magicDefenceBonus=-1,resistance=6; melvorD:Dragon_Boots_T_G equipment stats rangedAttackBonus=-1,magicAttackBonus=-3,meleeStrengthBonus=8,meleeDefenceBonus=20,resistance=6; melvorD:Dragon_Platelegs_T_G equipment stats rangedAttackBonus=-7,magicAttackBonus=-21,meleeStrengthBonus=8,meleeDefenceBonus=85,rangedDefenceBonus=65,magicDefenceBonus=-4,resistance=6; melvorD:Dragon_Platebody_T_G equipment stats rangedAttackBonus=-10,magicAttackBonus=-30,meleeStrengthBonus=8,meleeDefenceBonus=136,rangedDefenceBonus=106,magicDefenceBonus=-6,resistance=6; melvorD:Dragon_Shield_T_G equipment stats rangedAttackBonus=-2,magicAttackBonus=-8,meleeStrengthBonus=8,meleeDefenceBonus=70,rangedDefenceBonus=58,magicDefenceBonus=-1,resistance=6; melvorD:Dragon_Arrows equipment stats rangedStrengthBonus=60; melvorD:Dragon_Scimitar equipment stats attackSpeed=2400,stabAttackBonus=8,slashAttackBonus=67,blockAttackBonus=8,meleeStrengthBonus=66; melvorD:Dragon_Gloves equipment stats stabAttackBonus=8,slashAttackBonus=8,blockAttackBonus=8,meleeStrengthBonus=8,meleeDefenceBonus=8; melvorD:Dragon_Throwing_Knife equipment stats attackSpeed=2000,rangedAttackBonus=6,rangedStrengthBonus=48; melvorD:Dragonfire_Shield equipment stats rangedAttackBonus=-4,magicAttackBonus=-10,meleeStrengthBonus=15,meleeDefenceBonus=79,rangedDefenceBonus=63,magicDefenceBonus=-3,resistance=8; melvorD:Throwing_Dragon_Sword equipment stats attackSpeed=2400,rangedAttackBonus=67,rangedStrengthBonus=63; melvorF:Dragon_Claw equipment stats attackSpeed=2200,stabAttackBonus=57,slashAttackBonus=57,blockAttackBonus=57,meleeStrengthBonus=56,meleeDefenceBonus=26; melvorF:Dragon_Crossbow equipment stats attackSpeed=3200,rangedAttackBonus=65,rangedStrengthBonus=102; melvorF:Dragon_Javelin equipment stats attackSpeed=2200,rangedAttackBonus=13,rangedStrengthBonus=93; melvorF:Summoning_Familiar_Dragon equipment stats summoningMaxhit=19.2; melvorAoD:Dragon_Helmet_T_B equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeStrengthBonus=8,meleeDefenceBonus=56,rangedDefenceBonus=46,magicDefenceBonus=-1,resistance=6; melvorAoD:Dragon_Platelegs_T_B equipment stats rangedAttackBonus=-7,magicAttackBonus=-21,meleeStrengthBonus=8,meleeDefenceBonus=85,rangedDefenceBonus=65,magicDefenceBonus=-4,resistance=6; melvorAoD:Dragon_Platebody_T_B equipment stats rangedAttackBonus=-10,magicAttackBonus=-30,meleeStrengthBonus=8,meleeDefenceBonus=136,rangedDefenceBonus=106,magicDefenceBonus=-6,resistance=6; melvorAoD:Dragon_Helmet_T_C equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeStrengthBonus=8,meleeDefenceBonus=56,rangedDefenceBonus=46,magicDefenceBonus=-1,resistance=6; melvorAoD:Dragon_Platelegs_T_C equipment stats rangedAttackBonus=-7,magicAttackBonus=-21,meleeStrengthBonus=8,meleeDefenceBonus=85,rangedDefenceBonus=65,magicDefenceBonus=-4,resistance=6; melvorAoD:Dragon_Platebody_T_C equipment stats rangedAttackBonus=-10,magicAttackBonus=-30,meleeStrengthBonus=8,meleeDefenceBonus=136,rangedDefenceBonus=106,magicDefenceBonus=-6,resistance=6; melvorItA:Summoning_Familiar_Abyssal_Dragon equipment stats summoningMaxhit=190; base selector melvorD:Dragon_Dagger, melvorD:Dragon_Sword, melvorD:Dragon_Battleaxe, melvorD:Dragon_2H_Sword, melvorD:Dragon_Helmet, melvorD:Dragon_Boots, melvorD:Dragon_Platelegs, melvorD:Dragon_Platebody, melvorD:Dragon_Shield, melvorD:Dragon_Helmet_T_S, melvorD:Dragon_Boots_T_S, melvorD:Dragon_Platelegs_T_S, melvorD:Dragon_Platebody_T_S, melvorD:Dragon_Shield_T_S, melvorD:Dragon_Helmet_T_G, melvorD:Dragon_Boots_T_G, melvorD:Dragon_Platelegs_T_G, melvorD:Dragon_Platebody_T_G, melvorD:Dragon_Shield_T_G, melvorD:Dragon_Arrows, melvorD:Dragon_Scimitar, melvorD:Dragon_Gloves, melvorD:Dragon_Throwing_Knife, melvorD:Dragonfire_Shield, melvorF:Dragon_Claw, melvorF:Dragon_Crossbow, melvorF:Dragon_Javelin, melvorF:Summoning_Familiar_Dragon, melvorF:Dragonbreath_Deterer, melvorF:Dragon_Enhancement_1, melvorF:Dragon_Enhancement_2, melvorF:Dragon_Enhancement_3, melvorF:Dragon_Enhancement_1_Augmented, melvorF:Dragon_Enhancement_2_Augmented, melvorF:Dragon_Enhancement_3_Augmented, melvorF:Dragon_Enhancement_Superior | Spider: no captured static modifiers; melvorTotH:Summoning_Familiar_Spider equipment stats summoningMaxhit=21.2; base selector none | Lightning_Spirit: no captured static modifiers; melvorTotH:Summoning_Familiar_Lightning_Spirit equipment stats summoningMaxhit=20.2; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-into-the-abyss--combat-pois"></a>

#### combat-guide-into-the-abyss:combat-pois

**Stats and Buffs.** Combat POIs: Unhallowed Wasteland respawn, Dark Waters melee, Bandit Hideout ranged, Academia Arcanum magic.

**Inputs:** One discovered, occupied POI at a time; the same supplied loadouts against the same targets, no travel or discovery time.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-into-the-abyss:combat-pois 307135b51a182cb97fe4ae5ad6635c6b82a402713ae7d0f3aa18a6d86e5837c9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **No POI** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **UnhallowedWasteland** ([state 81](./part-10.md#state-81); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI UnhallowedWasteland. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **DarkWaters** ([state 82](./part-10.md#state-82); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI DarkWaters. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **BanditHideout** ([state 83](./part-10.md#state-83); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI BanditHideout. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **AcademiaArcanum** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Abyssal early, middle, late, skill tree and prayers.** Depths of Woe through Final Depth, reversed triangle, Soul Point prayers, enhancements and Exodius are Abyssal objectives. Tree paths and encounter setups are missing. Herald/Atlas completion preference has no matching Base Game goal.

### [Combat Guide/Atlas of Discovery · revision 86854](https://wiki.melvoridle.com/index.php?title=Combat_Guide/Atlas_of_Discovery&oldid=86854)

[combat-guide-atlas-of-discovery](../strategies/combat-guide-atlas-of-discovery.md). Possibly outdated; last updated for 1.2.3.

<a id="combat-guide-atlas-of-discovery--entry"></a>

#### combat-guide-atlas-of-discovery:entry

**Entry prerequisites and Barrier combat.** After Air prefer accurate gear, Air/Water/Earth then optional Fire. Tortoise + Dragon at 90 vs Spectre + Spider at 115. Necromancers Palace set, Golden Cloud weapons and Superior Max for Barrier.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-atlas-of-discovery:entry f16e9c3145a01f449437470e69ce5fa0b4ea6757faff31a4bcef3df4321cc831 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Summoning_Familiar_Barrier: melvorAoD:Summoning_Familiar_Barrier:melvorD:barrierSummonDamage=75; melvorAoD:Summoning_Familiar_Barrier equipment stats summoningMaxhit=16; base selector none | Summoning_Familiar_Dragon: no captured static modifiers; melvorF:Summoning_Familiar_Dragon equipment stats summoningMaxhit=19.2; base selector melvorF:Summoning_Familiar_Dragon | Summoning_Familiar_Spectre: no captured static modifiers; melvorTotH:Summoning_Familiar_Spectre equipment stats summoningMaxhit=21.7; base selector none | Summoning_Familiar_Spider: no captured static modifiers; melvorTotH:Summoning_Familiar_Spider equipment stats summoningMaxhit=21.2; base selector none | Hood_of_Shade_Summon: no captured static modifiers; melvorTotH:Hood_of_Shade_Summon equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeDefenceBonus=70,rangedDefenceBonus=72,magicDefenceBonus=-1,resistance=10; base selector none | Amulet_of_Curse_Totem_Summon: no captured static modifiers; base selector none | Gloves_of_Greater_Shade_Summon: no captured static modifiers; melvorTotH:Gloves_of_Greater_Shade_Summon equipment stats stabAttackBonus=13,slashAttackBonus=13,blockAttackBonus=13,rangedAttackBonus=24,meleeDefenceBonus=16,meleeStrengthBonus=20,rangedStrengthBonus=20,magicDamageBonus=20,magicDefenceBonus=25,resistance=10; base selector none | Ring_of_Phantom_Summon: no captured static modifiers; melvorTotH:Ring_of_Phantom_Summon equipment stats stabAttackBonus=30,slashAttackBonus=30,blockAttackBonus=30,rangedAttackBonus=30,magicAttackBonus=30,meleeStrengthBonus=10,rangedStrengthBonus=10,magicDamageBonus=10; base selector none | Agile_Wings_Rapier: no captured static modifiers; melvorTotH:Agile_Wings_Rapier equipment stats attackSpeed=2200,stabAttackBonus=208,slashAttackBonus=65,blockAttackBonus=78,meleeStrengthBonus=209,meleeDefenceBonus=10; base selector none | Feather_Storm_Crossbow: no captured static modifiers; melvorTotH:Feather_Storm_Crossbow equipment stats attackSpeed=3200,rangedAttackBonus=214,rangedStrengthBonus=243; base selector none | Slicing_Maelstrom_Wand: no captured static modifiers; melvorTotH:Slicing_Maelstrom_Wand equipment stats attackSpeed=2600,magicAttackBonus=65,magicDamageBonus=80,magicDefenceBonus=48; base selector none | Superior_Max_Skillcape: melvorTotH:Superior_Max_Skillcape:melvorD:minHitBasedOnMaxHit=5; melvorTotH:Superior_Max_Skillcape:melvorD:meleeStrengthBonus=5; melvorTotH:Superior_Max_Skillcape:melvorD:reflectDamage=5; melvorTotH:Superior_Max_Skillcape:melvorD:lifesteal=5; melvorTotH:Superior_Max_Skillcape:melvorD:rangedStrengthBonus=5; melvorTotH:Superior_Max_Skillcape:melvorD:doubleRuneProvision=2; melvorTotH:Superior_Max_Skillcape:melvorD:magicDamageBonus=5; melvorTotH:Superior_Max_Skillcape:melvorD:prayerPointCost=-75; melvorTotH:Superior_Max_Skillcape:melvorD:prayerPointPreservationChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:damageDealtToSlayerTasks=8; melvorTotH:Superior_Max_Skillcape:melvorD:flatSlayerAreaEffectNegation=35; melvorTotH:Superior_Max_Skillcape:melvorD:bypassAllSlayerItems=1; melvorTotH:Superior_Max_Skillcape:melvorD:currencyGain=10; melvorTotH:Superior_Max_Skillcape:melvorD:currencyGain=150; melvorTotH:Superior_Max_Skillcape:melvorD:currencyGain=20; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-20; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-25; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-10; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-10; melvorTotH:Superior_Max_Skillcape:melvorD:doubleItemsSkill=1; melvorTotH:Superior_Max_Skillcape:melvorD:doubleItemsSkill=1; melvorTotH:Superior_Max_Skillcape:melvorD:doubleItemsSkill=1; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=15; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=50; melvorTotH:Superior_Max_Skillcape:melvorD:additionalRandomSkillItemChance=1@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:skillXP=8; melvorTotH:Superior_Max_Skillcape:melvorD:randomProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:randomProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:randomProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:successfulCookChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:perfectCookChance=4; melvorTotH:Superior_Max_Skillcape:melvorD:bonusCoalMining=2; melvorTotH:Superior_Max_Skillcape:melvorD:smithingCoalCost=-75; melvorTotH:Superior_Max_Skillcape:melvorD:flatSkillInterval=-800; melvorTotH:Superior_Max_Skillcape:melvorD:flatSkillInterval=-800; melvorTotH:Superior_Max_Skillcape:melvorD:thievingStealth=270; melvorTotH:Superior_Max_Skillcape:melvorD:thievingStunAvoidanceChance=20@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:basePrimaryProductQuantity=40; melvorTotH:Superior_Max_Skillcape:melvorD:skillItemDoublingChance=20; melvorTotH:Superior_Max_Skillcape:melvorD:skillItemDoublingChance=25; melvorTotH:Superior_Max_Skillcape:melvorD:flatAdditionalPrimaryProductQuantity=8; melvorTotH:Superior_Max_Skillcape:melvorD:runePreservationChance=10; melvorTotH:Superior_Max_Skillcape:melvorD:potionChargePreservationChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:skillPreservationChance=25; melvorTotH:Superior_Max_Skillcape:melvorD:summoningChargePreservationChance=15; melvorTotH:Superior_Max_Skillcape:melvorD:flatBasePrimaryProductQuantity=1; melvorTotH:Superior_Max_Skillcape:melvorD:flatBasePrimaryProductQuantity=10@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:summoningMaxHit=10; melvorTotH:Superior_Max_Skillcape:melvorD:flatBaseRandomProductQuantity=2; melvorTotH:Superior_Max_Skillcape:melvorD:flatBaseRandomProductQuantity=2; melvorTotH:Superior_Max_Skillcape:melvorD:flatBaseRandomProductQuantity=1; melvorTotH:Superior_Max_Skillcape:melvorD:agilityObstacleCost=-30@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:townshipBuildingCost=-20; melvorTotH:Superior_Max_Skillcape:melvorD:gemVeinChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:agilityPillarCost=-20@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:foodPreservationChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:flatHPRegen=1.5; melvorTotH:Superior_Max_Skillcape:melvorD:ammoPreservationChance=75; melvorTotH:Superior_Max_Skillcape equipment stats stabAttackBonus=45,slashAttackBonus=45,blockAttackBonus=45,meleeStrengthBonus=23,meleeDefenceBonus=120,rangedDefenceBonus=120,magicDefenceBonus=120,magicAttackBonus=100; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-atlas-of-discovery--boosts"></a>

#### combat-guide-atlas-of-discovery:boosts

**Stats and Buffs.** Without Waterfall Crossing use Diamond Luck IV, or max-hit, DR, Penetration/Critical Strike IV. Compare offensive and defensive prayers.

**Inputs:** Same Base Game fight, not a simulated Barrier clear.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence combat-guide-atlas-of-discovery:boosts 9ac333414bde9f5807e7f541dd0c0f3743844373413b09579360437051ba2480 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Passive and active buffs** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). no buffs: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable;  | Diamond Luck IV: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable;  | DR IV: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable;  | hidden Attack +6: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Direct supplied potion effects; potion charge/recipe and boon acquisition not included in one-kill rate.
  - **evidence:** Only supported single-potion effects compared; never infer other combinations or mastery.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-atlas-of-discovery--consumables"></a>

#### combat-guide-atlas-of-discovery:consumables

**Stats and Buffs.** Battleborn/Battleheart, Valor/Avidity/Divination, Piety/Rigour/Augury, Holy Aegis/Stone Skin; Fervor/Monster Hunter, Summoner’s Blessing, Blood Chalice or Power Crystals.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-atlas-of-discovery:consumables a1ed3427c100a78fd2bec28f7aa3e2f65bde3b8ed05b52ea7f7f9b47fa4d48c4 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Battleborn: no captured static modifiers; base selector none | Battleheart: no captured static modifiers; base selector none | Valor: no captured static modifiers; base selector none | Avidity: no captured static modifiers; base selector none | Divination: no captured static modifiers; base selector none | Piety: no captured static modifiers; base selector none | Rigour: no captured static modifiers; base selector none | Augury: no captured static modifiers; base selector none | Holy_Aegis: no captured static modifiers; base selector none | Stone_Skin: no captured static modifiers; base selector none | Fervor_Scroll: no captured static modifiers; base selector melvorF:Fervor_Scroll | Monster_Hunter_Scroll: no captured static modifiers; base selector melvorF:Monster_Hunter_Scroll | Summoners_Blessing: melvorAoD:Summoners_Blessing:melvorD:summoningAttackInterval=-5; base selector none | Blood_Chalice: melvorAoD:Blood_Chalice:melvorD:selfDamageOnHitBasedOnCurrentHitpoints=5; melvorAoD:Blood_Chalice:melvorD:flatHiddenSkillLevel=5; melvorAoD:Blood_Chalice:melvorD:flatHiddenSkillLevel=5; melvorAoD:Blood_Chalice:melvorD:flatHiddenSkillLevel=5; melvorAoD:Blood_Chalice:melvorD:flatHiddenSkillLevel=5; melvorAoD:Blood_Chalice:melvorD:flatHiddenSkillLevel=5; melvorAoD:Blood_Chalice:melvorD:flatHiddenSkillLevel=5; base selector none | Power_Crystals: no captured static modifiers; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-atlas-of-discovery--combat-pois"></a>

#### combat-guide-atlas-of-discovery:combat-pois

**Stats and Buffs.** Combat POIs: Unhallowed Wasteland respawn, Dark Waters melee, Bandit Hideout ranged, Academia Arcanum magic.

**Inputs:** One discovered, occupied POI at a time; the same supplied loadouts against the same targets, no travel or discovery time.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-atlas-of-discovery:combat-pois 307135b51a182cb97fe4ae5ad6635c6b82a402713ae7d0f3aa18a6d86e5837c9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **No POI** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **UnhallowedWasteland** ([state 81](./part-10.md#state-81); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI UnhallowedWasteland. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **DarkWaters** ([state 82](./part-10.md#state-82); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI DarkWaters. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **BanditHideout** ([state 83](./part-10.md#state-83); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI BanditHideout. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **AcademiaArcanum** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Attack/Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit | Ranged/DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Magic/FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; complete kit
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.
  - **evidence:** Absolute point estimates are subject to model limitations and incomplete supply routing.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-atlas-of-discovery--summon-set"></a>

#### combat-guide-atlas-of-discovery:summon-set

**Early and Mid Atlas.** Barrier Gems for Tortoise or gem slot, Old/Ring/Lesser Summoning, Barrier Touch, Sapping, Ancient Infernal or Max cape, 11 Draining Gems, Adaptive Amulet; Aeris before Terran (B), skip helmets with Hood; Blessed vs Phantom ring.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-atlas-of-discovery:summon-set 02236b712746f2d96e816e5a805a7c2e996e4af92e843bacd6e7e38ae8a19a4e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Barrier_Gem: melvorAoD:Barrier_Gem:melvorD:flatBarrierDamage=1.5; melvorAoD:Basic_Barrier_Gem:melvorD:flatBarrierDamage=1; melvorAoD:Sapping_Barrier_Gem:melvorD:barrierSummonDamage=10; melvorAoD:Sapping_Barrier_Gem:melvorD:flatBarrierSummonDamage=2; melvorAoD:Draining_Barrier_Gem:melvorD:barrierSummonDamage=15; melvorAoD:Draining_Barrier_Gem:melvorD:flatBarrierSummonDamage=2.5; melvorAoD:Eroding_Barrier_Gem:melvorD:barrierSummonDamage=20; melvorAoD:Eroding_Barrier_Gem:melvorD:flatBarrierSummonDamage=3; melvorAoD:Siphoning_Barrier_Gem:melvorD:barrierSummonDamage=25; melvorAoD:Siphoning_Barrier_Gem:melvorD:flatBarrierSummonDamage=3.5; melvorAoD:Devouring_Barrier_Gem:melvorD:barrierSummonDamage=30; melvorAoD:Devouring_Barrier_Gem:melvorD:flatBarrierSummonDamage=4; base selector none | Old_Summoning_Amulet: melvorAoD:Old_Summoning_Amulet:melvorD:summoningMaxHit=10; melvorAoD:Old_Summoning_Amulet:melvorD:summoningChargePreservationChance=10; base selector none | Ring_of_Summoning: melvorAoD:Ring_of_Summoning:melvorD:flatSkillInterval=-200; melvorAoD:Ring_of_Summoning:melvorD:skillXP=8; melvorAoD:Ring_of_Summoning:melvorD:summoningChargePreservationChance=5; base selector none | Lesser_Summoning_Amulet: no captured static modifiers; base selector none | Ring_of_Barrier_Touch: melvorAoD:Ring_of_Barrier_Touch:melvorD:flatBarrierSummonDamage=1; base selector none | Sapping_Barrier_Gem: melvorAoD:Sapping_Barrier_Gem:melvorD:barrierSummonDamage=10; melvorAoD:Sapping_Barrier_Gem:melvorD:flatBarrierSummonDamage=2; base selector none | Barrier_Sapping_Gloves: melvorAoD:Barrier_Sapping_Gloves:melvorD:flatBarrierSummonDamage=4; melvorAoD:Barrier_Sapping_Gloves equipment stats stabAttackBonus=5,slashAttackBonus=5,blockAttackBonus=5,rangedAttackBonus=5,magicAttackBonus=5,meleeDefenceBonus=-5,rangedDefenceBonus=-5,magicDefenceBonus=-5,resistance=1; base selector none | Ancient_Infernal_Cape: melvorAoD:Ancient_Infernal_Cape:melvorD:meleeCritChance=3; melvorAoD:Ancient_Infernal_Cape:melvorD:rangedCritChance=3; melvorAoD:Ancient_Infernal_Cape:melvorD:magicCritChance=3; melvorAoD:Ancient_Infernal_Cape equipment stats stabAttackBonus=15,slashAttackBonus=15,blockAttackBonus=15,rangedAttackBonus=15,magicAttackBonus=15,meleeStrengthBonus=6,rangedStrengthBonus=2,meleeDefenceBonus=13,rangedDefenceBonus=13,magicDefenceBonus=13,resistance=5; base selector none | Max_Skillcape: melvorF:Max_Skillcape:melvorD:flatHPRegen=1; melvorF:Max_Skillcape:melvorD:damageDealtToSlayerTasks=5; melvorF:Max_Skillcape:melvorD:ammoPreservationChance=50; melvorF:Max_Skillcape:melvorD:flatSlayerAreaEffectNegation=25; melvorF:Max_Skillcape:melvorD:skillInterval=-15; melvorF:Max_Skillcape:melvorD:skillInterval=-15; melvorF:Max_Skillcape:melvorD:flatSkillInterval=-500; melvorF:Max_Skillcape:melvorD:flatSkillInterval=-500; melvorF:Max_Skillcape:melvorD:skillXP=5; melvorF:Max_Skillcape:melvorD:basePrimaryProductQuantity=25; melvorF:Max_Skillcape:melvorD:skillPreservationChance=20; melvorF:Max_Skillcape:melvorD:skillItemDoublingChance=15; melvorF:Max_Skillcape:melvorD:flatAdditionalPrimaryProductQuantity=5; melvorF:Max_Skillcape:melvorD:agilityObstacleCost=-20@melvorD:Melvor; melvorF:Max_Skillcape:melvorD:successfulCookChance=100; melvorF:Max_Skillcape:melvorD:randomProductChance=100; melvorF:Max_Skillcape:melvorD:randomProductChance=100; melvorF:Max_Skillcape:melvorD:doubleItemsSkill=1; melvorF:Max_Skillcape:melvorD:doubleItemsSkill=1; melvorF:Max_Skillcape:melvorD:doubleItemsSkill=1; melvorF:Max_Skillcape:melvorD:bonusCoalMining=1; melvorF:Max_Skillcape:melvorD:smithingCoalCost=-50; melvorF:Max_Skillcape:melvorD:doubleRuneProvision=1; melvorF:Max_Skillcape:melvorD:bypassSlayerItems=1; melvorF:Max_Skillcape:melvorD:summoningChargePreservationChance=10; melvorF:Max_Skillcape:melvorD:flatBasePrimaryProductQuantity=10; melvorF:Max_Skillcape:melvorD:prayerPointCost=-50; melvorF:Max_Skillcape:melvorD:currencyGain=100; melvorF:Max_Skillcape:melvorD:currencyGain=10; melvorF:Max_Skillcape:melvorD:thievingStealth=150; melvorF:Max_Skillcape:melvorD:perfectCookChance=2; melvorF:Max_Skillcape:melvorD:flatBaseRandomProductQuantity=1; melvorF:Max_Skillcape:melvorD:flatBaseRandomProductQuantity=1; melvorF:Max_Skillcape:melvorD:townshipBuildingCost=-15; melvorTotH:Superior_Max_Skillcape:melvorD:minHitBasedOnMaxHit=5; melvorTotH:Superior_Max_Skillcape:melvorD:meleeStrengthBonus=5; melvorTotH:Superior_Max_Skillcape:melvorD:reflectDamage=5; melvorTotH:Superior_Max_Skillcape:melvorD:lifesteal=5; melvorTotH:Superior_Max_Skillcape:melvorD:rangedStrengthBonus=5; melvorTotH:Superior_Max_Skillcape:melvorD:doubleRuneProvision=2; melvorTotH:Superior_Max_Skillcape:melvorD:magicDamageBonus=5; melvorTotH:Superior_Max_Skillcape:melvorD:prayerPointCost=-75; melvorTotH:Superior_Max_Skillcape:melvorD:prayerPointPreservationChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:damageDealtToSlayerTasks=8; melvorTotH:Superior_Max_Skillcape:melvorD:flatSlayerAreaEffectNegation=35; melvorTotH:Superior_Max_Skillcape:melvorD:bypassAllSlayerItems=1; melvorTotH:Superior_Max_Skillcape:melvorD:currencyGain=10; melvorTotH:Superior_Max_Skillcape:melvorD:currencyGain=150; melvorTotH:Superior_Max_Skillcape:melvorD:currencyGain=20; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-20; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-25; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-10; melvorTotH:Superior_Max_Skillcape:melvorD:skillInterval=-10; melvorTotH:Superior_Max_Skillcape:melvorD:doubleItemsSkill=1; melvorTotH:Superior_Max_Skillcape:melvorD:doubleItemsSkill=1; melvorTotH:Superior_Max_Skillcape:melvorD:doubleItemsSkill=1; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=15; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:additionalPrimaryProductChance=50; melvorTotH:Superior_Max_Skillcape:melvorD:additionalRandomSkillItemChance=1@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:skillXP=8; melvorTotH:Superior_Max_Skillcape:melvorD:randomProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:randomProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:randomProductChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:successfulCookChance=100; melvorTotH:Superior_Max_Skillcape:melvorD:perfectCookChance=4; melvorTotH:Superior_Max_Skillcape:melvorD:bonusCoalMining=2; melvorTotH:Superior_Max_Skillcape:melvorD:smithingCoalCost=-75; melvorTotH:Superior_Max_Skillcape:melvorD:flatSkillInterval=-800; melvorTotH:Superior_Max_Skillcape:melvorD:flatSkillInterval=-800; melvorTotH:Superior_Max_Skillcape:melvorD:thievingStealth=270; melvorTotH:Superior_Max_Skillcape:melvorD:thievingStunAvoidanceChance=20@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:basePrimaryProductQuantity=40; melvorTotH:Superior_Max_Skillcape:melvorD:skillItemDoublingChance=20; melvorTotH:Superior_Max_Skillcape:melvorD:skillItemDoublingChance=25; melvorTotH:Superior_Max_Skillcape:melvorD:flatAdditionalPrimaryProductQuantity=8; melvorTotH:Superior_Max_Skillcape:melvorD:runePreservationChance=10; melvorTotH:Superior_Max_Skillcape:melvorD:potionChargePreservationChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:skillPreservationChance=25; melvorTotH:Superior_Max_Skillcape:melvorD:summoningChargePreservationChance=15; melvorTotH:Superior_Max_Skillcape:melvorD:flatBasePrimaryProductQuantity=1; melvorTotH:Superior_Max_Skillcape:melvorD:flatBasePrimaryProductQuantity=10@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:summoningMaxHit=10; melvorTotH:Superior_Max_Skillcape:melvorD:flatBaseRandomProductQuantity=2; melvorTotH:Superior_Max_Skillcape:melvorD:flatBaseRandomProductQuantity=2; melvorTotH:Superior_Max_Skillcape:melvorD:flatBaseRandomProductQuantity=1; melvorTotH:Superior_Max_Skillcape:melvorD:agilityObstacleCost=-30@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:townshipBuildingCost=-20; melvorTotH:Superior_Max_Skillcape:melvorD:gemVeinChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:agilityPillarCost=-20@melvorD:Melvor; melvorTotH:Superior_Max_Skillcape:melvorD:foodPreservationChance=5; melvorTotH:Superior_Max_Skillcape:melvorD:flatHPRegen=1.5; melvorTotH:Superior_Max_Skillcape:melvorD:ammoPreservationChance=75; melvorF:Max_Skillcape equipment stats stabAttackBonus=40,slashAttackBonus=40,blockAttackBonus=40,meleeStrengthBonus=20,meleeDefenceBonus=80,rangedDefenceBonus=80,magicDefenceBonus=80; melvorTotH:Superior_Max_Skillcape equipment stats stabAttackBonus=45,slashAttackBonus=45,blockAttackBonus=45,meleeStrengthBonus=23,meleeDefenceBonus=120,rangedDefenceBonus=120,magicDefenceBonus=120,magicAttackBonus=100; base selector melvorF:Max_Skillcape | Draining_Barrier_Gem: melvorAoD:Draining_Barrier_Gem:melvorD:barrierSummonDamage=15; melvorAoD:Draining_Barrier_Gem:melvorD:flatBarrierSummonDamage=2.5; base selector none | Adaptive_Summoning_Amulet: melvorAoD:Adaptive_Summoning_Amulet:melvorD:summoningMaxHit=30; melvorAoD:Adaptive_Summoning_Amulet:melvorD:maxHit=-15; base selector none | Aeris_God_Helmet_B: no captured static modifiers; base selector none | Terran_God_Helmet_B: no captured static modifiers; base selector none | Hood_of_Shade_Summon: no captured static modifiers; melvorTotH:Hood_of_Shade_Summon equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeDefenceBonus=70,rangedDefenceBonus=72,magicDefenceBonus=-1,resistance=10; base selector none | Summoners_Blessed_Ring: melvorAoD:Summoners_Blessed_Ring:melvorD:summoningAttackInterval=-10; base selector none | Ring_of_Phantom_Summon: no captured static modifiers; melvorTotH:Ring_of_Phantom_Summon equipment stats stabAttackBonus=30,slashAttackBonus=30,blockAttackBonus=30,rangedAttackBonus=30,magicAttackBonus=30,meleeStrengthBonus=10,rangedStrengthBonus=10,magicDamageBonus=10; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="combat-guide-atlas-of-discovery--melantis"></a>

#### combat-guide-atlas-of-discovery:melantis

**Late Atlas.** After optional Into the Mist passive slot, Longbow first, Staff/Trident alternatives. Eradicating Gloves (m) vs Hood; Devouring Shield and passive Knight’s Summoning Defender for Lumi.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence combat-guide-atlas-of-discovery:melantis 903485ad37545da4663d6c0d6f90450dadbc761d3e3cd046f637cbf7e0c01ed5 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Engulfing_Vortex_Longbow: no captured static modifiers; melvorAoD:Engulfing_Vortex_Longbow equipment stats attackSpeed=3000,resistance=8,rangedAttackBonus=90,rangedStrengthBonus=90; base selector none | Water_Pulse_Staff: no captured static modifiers; melvorAoD:Water_Pulse_Staff equipment stats attackSpeed=3000,resistance=8,magicAttackBonus=49,meleeDefenceBonus=5,magicDefenceBonus=31,magicDamageBonus=33; base selector none | Hasty_Trident: melvorAoD:Hasty_Trident:melvorD:maxHit=100; melvorAoD:Hasty_Trident equipment stats attackSpeed=3200,stabAttackBonus=140,slashAttackBonus=140,blockAttackBonus=70,meleeStrengthBonus=303,meleeDefenceBonus=40,rangedDefenceBonus=40,magicDefenceBonus=40,resistance=8; base selector none | Devouring_Barrier_Gem: melvorAoD:Devouring_Barrier_Gem:melvorD:barrierSummonDamage=30; melvorAoD:Devouring_Barrier_Gem:melvorD:flatBarrierSummonDamage=4; base selector none | Eradicating_Gloves: melvorAoD:Eradicating_Gloves:melvorD:unholyMarkOnHit=1; melvorAoD:Eradicating_Gloves:melvorD:allowUnholyPrayerUse=1; melvorAoD:Eradicating_Gloves equipment stats stabAttackBonus=20,slashAttackBonus=20,blockAttackBonus=20,rangedAttackBonus=20,magicAttackBonus=20,meleeStrengthBonus=15,rangedStrengthBonus=4,magicDamageBonus=8,meleeDefenceBonus=30,rangedDefenceBonus=30,magicDefenceBonus=30,resistance=9; base selector none | Hood_of_Shade_Summon: no captured static modifiers; melvorTotH:Hood_of_Shade_Summon equipment stats rangedAttackBonus=-2,magicAttackBonus=-6,meleeDefenceBonus=70,rangedDefenceBonus=72,magicDefenceBonus=-1,resistance=10; base selector none | Devouring_Barrier_Shield: melvorAoD:Devouring_Barrier_Shield:melvorD:barrierSummonDamage=30; melvorAoD:Devouring_Barrier_Shield:melvorD:flatBarrierSummonDamage=3; melvorAoD:Devouring_Barrier_Shield equipment stats stabAttackBonus=-8,slashAttackBonus=-8,blockAttackBonus=-8,rangedAttackBonus=-8,magicAttackBonus=-8,meleeStrengthBonus=11,meleeDefenceBonus=101,rangedDefenceBonus=86,magicDefenceBonus=-7,resistance=12; base selector none | Knights_Summoning_Defender: no captured static modifiers; melvorAoD:Knights_Summoning_Defender equipment stats meleeStrengthBonus=9,stabAttackBonus=9,slashAttackBonus=9,blockAttackBonus=9; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Atlas dungeon, clue and Lumi completion.** Old Route Chart through Lost Cursed Text, Cult Imp/Member and Melantis objectives, underwater encounters and Lumi are absent from Base Game completion. Transferable gear and prerequisite gates retained.

### [Barrier/Guide · revision 86937](https://wiki.melvoridle.com/index.php?title=Barrier/Guide&oldid=86937)

[barrier-guide](../strategies/barrier-guide.md). Guide explicitly says outdated/overtuned and needs a major overhaul. Its strategies are not established current safety evidence.

<a id="barrier-guide--tablet-supply"></a>

#### barrier-guide:tablet-supply

**Preparing familiars and entry gear.** Perfect Ancient Market +1 refinement, about 1,000–5,000 Barrier Gems, equal Tortoise/Dragon tablets. Necromancer 20/50/75/90, Signet and Ring of Summoning; Summoning/Max cape to conserve.

**Inputs:** Separate Dragon tablet production and maintenance from preservation, doubling and Tortoise access.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence barrier-guide:tablet-supply 5b4b681ebf7ce13254661ddf0feed9d775e9adde642e7a44fab3169aac20e9b0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No map quality, refinement or Barrier tablet recipe in Base Game methods; joint stock duration is unpriced.

- **Crafting and costs** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Dragon: stock 0, 0 producers; Summoning: Dragon p=1, Township Task: melvorF:Elite21 p=1 | Summoning_Familiar_Barrier: not in base item catalog | Barrier_Gem: not in base item catalog | Necromancer Hat: stock 0, 0 producers; Shop: Necromancer Hat p=1 | Necromancer Robes: stock 0, 0 producers; Shop: Necromancer Robes p=1 | Necromancer Bottoms: stock 0, 0 producers; Shop: Necromancer Bottoms p=1 | Necromancer Boots: stock 0, 0 producers; Shop: Necromancer Boots p=1 | Aorpheat's Signet Ring: stock 0, 2 producers; Upgrade from Signet Ring Half (a) p=1, Upgrade from Signet Ring Half (b) p=1, Township Task: melvorF:Elite12 p=1 | Summoning Skillcape: stock 0, 0 producers; Shop: Summoning Skillcape p=1 | Maximum Skillcape: stock 0, 1 producers; Shop: Maximum Skillcape p=1
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Dragon suppliers include shard and non-shard inputs; Barrier familiar and excavation are not contained in the base catalog. Equal tablets require both recipes and replenishment.
  - **coverage:** Direct inventory and source lists do not price multi-item or expansion acquisition.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="barrier-guide--entry"></a>

#### barrier-guide:entry

**Preparing familiars and entry gear; Golem Territory.** Archaeology 6/Cartography 5; Crafting 20 and Cartography 35; Monuments 35, tablet 24. Prefer accurate two-hand melee, optional Pure Crystal 2H Axe (80/85/90/95/99, Attack 60), not familiar weapons. Two Touch gems, Lesser Amulet and Sapping gloves; farm ten Draining Gems less three from first task.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence barrier-guide:entry d3e505d01183e589780719a5e11db35dcc87ce78637006c48ad35de0b2fc81cf -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Pure_Crystal_2H_Axe: no captured static modifiers; melvorAoD:Pure_Crystal_2H_Axe equipment stats attackSpeed=3600,stabAttackBonus=-20,slashAttackBonus=128,blockAttackBonus=80,meleeStrengthBonus=181,resistance=5; base selector none | Barrier_Touch_Gem: melvorAoD:Barrier_Touch_Gem:melvorD:barrierSummonDamage=5; melvorAoD:Barrier_Touch_Gem:melvorD:flatBarrierSummonDamage=1.5; base selector none | Lesser_Summoning_Amulet: no captured static modifiers; base selector none | Barrier_Sapping_Gloves: melvorAoD:Barrier_Sapping_Gloves:melvorD:flatBarrierSummonDamage=4; melvorAoD:Barrier_Sapping_Gloves equipment stats stabAttackBonus=5,slashAttackBonus=5,blockAttackBonus=5,rangedAttackBonus=5,magicAttackBonus=5,meleeDefenceBonus=-5,rangedDefenceBonus=-5,magicDefenceBonus=-5,resistance=1; base selector none | Draining_Barrier_Gem: melvorAoD:Draining_Barrier_Gem:melvorD:barrierSummonDamage=15; melvorAoD:Draining_Barrier_Gem:melvorD:flatBarrierSummonDamage=2.5; base selector none | Barrier_Draining_Gloves: melvorAoD:Barrier_Draining_Gloves:melvorD:flatBarrierSummonDamage=6; melvorAoD:Barrier_Draining_Gloves:melvorD:barrierSummonDamage=5; melvorAoD:Barrier_Draining_Gloves equipment stats stabAttackBonus=10,slashAttackBonus=10,blockAttackBonus=10,rangedAttackBonus=10,magicAttackBonus=10,meleeDefenceBonus=-5,rangedDefenceBonus=-5,magicDefenceBonus=-5,resistance=3; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="barrier-guide--rush"></a>

#### barrier-guide:rush

**Golem Territory and first dungeon clears.** Unholy Forest Ancient melee, then ranged Trickery Temple: Ancient vs Dragon knives, Aeris, Ranged Power vs Scaled shield, Draining vs Throwing Power gloves. Limit max hit; use one manual clear and prefer Cult Grounds to farming Trickery.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence barrier-guide:rush 98ce10e5fa5d1470a061e5771867a10f5a5b54808c5fc22dde89761f52dc6a34 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Ancient_Throwing_Knife: melvorF:Ancient_Throwing_Knife:melvorD:ammoPreservationChance=15; melvorF:Ancient_Throwing_Knife equipment stats attackSpeed=2000,rangedAttackBonus=7,rangedStrengthBonus=63; base selector melvorF:Ancient_Throwing_Knife | Dragon_Throwing_Knife: melvorD:Dragon_Throwing_Knife:melvorD:ammoPreservationChance=15; melvorD:Dragon_Throwing_Knife equipment stats attackSpeed=2000,rangedAttackBonus=6,rangedStrengthBonus=48; base selector melvorD:Dragon_Throwing_Knife | Shield_Of_Ranged_Power: melvorF:Shield_Of_Ranged_Power:melvorD:rangedMaxHit=10; melvorF:Shield_Of_Ranged_Power:melvorD:rangedCritChance=10; melvorF:Shield_Of_Ranged_Power equipment stats resistance=9; base selector melvorF:Shield_Of_Ranged_Power | Scaled_Shield: no captured static modifiers; melvorF:Scaled_Shield equipment stats rangedAttackBonus=25,magicAttackBonus=-10,rangedStrengthBonus=28,meleeDefenceBonus=38,rangedDefenceBonus=38,magicDefenceBonus=29,resistance=8; base selector melvorF:Scaled_Shield | Barrier_Draining_Gloves: melvorAoD:Barrier_Draining_Gloves:melvorD:flatBarrierSummonDamage=6; melvorAoD:Barrier_Draining_Gloves:melvorD:barrierSummonDamage=5; melvorAoD:Barrier_Draining_Gloves equipment stats stabAttackBonus=10,slashAttackBonus=10,blockAttackBonus=10,rangedAttackBonus=10,magicAttackBonus=10,meleeDefenceBonus=-5,rangedDefenceBonus=-5,magicDefenceBonus=-5,resistance=3; base selector none | Throwing_Power_Gloves: no captured static modifiers; base selector melvorF:Throwing_Power_Gloves
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="barrier-guide--cult"></a>

#### barrier-guide:cult

**Cult Grounds.** Aeris crossbow vs Member or Big ol Ron vs Imp. Cheapest Aeris (B) first (4/2, 10/5, 6/3, 5/5 shards/gems); 2,000 bars, nominal 24,000 Dust. Starter Imp ~2,400 vs full Terran (B) ~3,100 Dust/h; optional Terran before Ragnar, (U) vambraces, Blessed Ring, Trickery Mirror and passive Burn Shield.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence barrier-guide:cult ba444792cfaebebbe87a9ce9fade0bf0d21805e4cb3668bc61582ea2c1800d79 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Big_Ron: melvorF:Big_Ron:melvorD:combatLootDoublingChance=100; melvorF:Big_Ron equipment stats attackSpeed=3600,stabAttackBonus=-4,slashAttackBonus=138,blockAttackBonus=138,meleeStrengthBonus=275,meleeDefenceBonus=21; base selector melvorF:Big_Ron | Ancient_Crossbow: no captured static modifiers; melvorF:Ancient_Crossbow equipment stats attackSpeed=3200,rangedAttackBonus=76,rangedStrengthBonus=132; base selector melvorF:Ancient_Crossbow | Aeris_God_Helmet_B: no captured static modifiers; base selector none | Terran_God_Helmet_B: no captured static modifiers; base selector none | Ragnar_God_Helmet_B: no captured static modifiers; base selector none | Ancient_Dhide_Vambraces_U: no captured static modifiers; melvorF:Ancient_Dhide_Vambraces_U equipment stats rangedAttackBonus=18,magicAttackBonus=-10,rangedStrengthBonus=4,meleeDefenceBonus=10,magicDefenceBonus=18,resistance=6; base selector melvorF:Ancient_Dhide_Vambraces_U | Summoners_Blessed_Ring: melvorAoD:Summoners_Blessed_Ring:melvorD:summoningAttackInterval=-10; base selector none | Barrier_Burn_Shield: melvorAoD:Barrier_Burn_Shield:melvorD:barrierSummonDamage=20; melvorAoD:Barrier_Burn_Shield equipment stats rangedAttackBonus=-4,magicAttackBonus=-10,meleeStrengthBonus=4,meleeDefenceBonus=72,rangedDefenceBonus=67,magicDefenceBonus=-3; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="barrier-guide--triangle"></a>

#### barrier-guide:triangle

**Melantis and Underwater Ruins weapon triangle.** Cartography and Archaeology 90. Ultima vs Mermaid Archer (Terran 54% DR) → Vortex vs Merman (Aeris 49%, Ranged Strength vs Diamond Luck) → Water Pulse vs Guard (Glacia 49%, Magic Damage vs Cloudburst missing 8 DR), or trident first.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence barrier-guide:triangle bd0090e4731dce7109e8cc8711fdc039666a262aae76e8121e9cd3536e5b3967 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Ultima_Godsword: no captured static modifiers; melvorF:Ultima_Godsword equipment stats attackSpeed=3800,stabAttackBonus=-3,slashAttackBonus=174,blockAttackBonus=174,meleeStrengthBonus=365,meleeDefenceBonus=30,resistance=8; base selector melvorF:Ultima_Godsword | Engulfing_Vortex_Longbow: no captured static modifiers; melvorAoD:Engulfing_Vortex_Longbow equipment stats attackSpeed=3000,resistance=8,rangedAttackBonus=90,rangedStrengthBonus=90; base selector none | Ancient_Arrow: no captured static modifiers; melvorF:Ancient_Arrow equipment stats rangedStrengthBonus=75; base selector melvorF:Ancient_Arrow | Water_Pulse_Staff: no captured static modifiers; melvorAoD:Water_Pulse_Staff equipment stats attackSpeed=3000,resistance=8,magicAttackBonus=49,meleeDefenceBonus=5,magicDefenceBonus=31,magicDamageBonus=33; base selector none | Cloudburst_Staff: melvorF:Cloudburst_Staff:melvorD:flatMagicMaxHit=40; melvorF:Cloudburst_Staff equipment stats attackSpeed=3000,magicAttackBonus=45,meleeDefenceBonus=5,magicDefenceBonus=28,magicDamageBonus=30; base selector melvorF:Cloudburst_Staff | Hasty_Trident: melvorAoD:Hasty_Trident:melvorD:maxHit=100; melvorAoD:Hasty_Trident equipment stats attackSpeed=3200,stabAttackBonus=140,slashAttackBonus=140,blockAttackBonus=70,meleeStrengthBonus=303,meleeDefenceBonus=40,rangedDefenceBonus=40,magicDefenceBonus=40,resistance=8; base selector none | Ancient_Infernal_Cape: melvorAoD:Ancient_Infernal_Cape:melvorD:meleeCritChance=3; melvorAoD:Ancient_Infernal_Cape:melvorD:rangedCritChance=3; melvorAoD:Ancient_Infernal_Cape:melvorD:magicCritChance=3; melvorAoD:Ancient_Infernal_Cape equipment stats stabAttackBonus=15,slashAttackBonus=15,blockAttackBonus=15,rangedAttackBonus=15,magicAttackBonus=15,meleeStrengthBonus=6,rangedStrengthBonus=2,meleeDefenceBonus=13,rangedDefenceBonus=13,magicDefenceBonus=13,resistance=5; base selector none | Cape_Of_Prat: no captured static modifiers; melvorD:Cape_Of_Prat equipment stats rangedAttackBonus=30,rangedStrengthBonus=30,rangedDefenceBonus=-30; base selector melvorD:Cape_Of_Prat | Skull_Cape: melvorF:Skull_Cape:melvorD:runePreservationChance=20; melvorF:Skull_Cape equipment stats stabAttackBonus=-10,slashAttackBonus=-10,blockAttackBonus=-10,rangedAttackBonus=-20,magicAttackBonus=20,meleeStrengthBonus=-8,rangedStrengthBonus=-8,magicDamageBonus=5,meleeDefenceBonus=20,rangedDefenceBonus=-20,magicDefenceBonus=20,resistance=3; base selector melvorF:Skull_Cape | Old_Summoning_Amulet: melvorAoD:Old_Summoning_Amulet:melvorD:summoningMaxHit=10; melvorAoD:Old_Summoning_Amulet:melvorD:summoningChargePreservationChance=10; base selector none | Devouring_Barrier_Gem: melvorAoD:Devouring_Barrier_Gem:melvorD:barrierSummonDamage=30; melvorAoD:Devouring_Barrier_Gem:melvorD:flatBarrierSummonDamage=4; base selector none | Barrier_Burn_Shield: melvorAoD:Barrier_Burn_Shield:melvorD:barrierSummonDamage=20; melvorAoD:Barrier_Burn_Shield equipment stats rangedAttackBonus=-4,magicAttackBonus=-10,meleeStrengthBonus=4,meleeDefenceBonus=72,rangedDefenceBonus=67,magicDefenceBonus=-3; base selector none | Ranged_Strength_Potion_IV: no captured static modifiers; base selector none | Magic_Damage_Potion_IV: no captured static modifiers; base selector none | Diamond_Luck_Potion_IV: no captured static modifiers; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="barrier-guide--city"></a>

#### barrier-guide:city

**Underwater City.** 59% example gear vs 70%+ with DR IV, Piety/Battleheart and Agility. Tidal Edge, Relic Shield (13%, Smithing 99 and Defence 90+) vs Earth Layered or Devouring (−4); passive Burn Shield, Hinder scroll, Eradicating Gloves, (C) armor or return after Herald.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence barrier-guide:city 7f6119961746d6fe96e65714f3e21e7acccb52dc62290b1fc8412b2e728045f8 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Tidal_Edge: no captured static modifiers; melvorF:Tidal_Edge equipment stats attackSpeed=2400,stabAttackBonus=89,slashAttackBonus=120,blockAttackBonus=89,meleeStrengthBonus=100; base selector melvorF:Tidal_Edge | Relic_Shield: melvorAoD:Relic_Shield:melvorD:flatResistancePer30Defence=1; melvorAoD:Relic_Shield equipment stats stabAttackBonus=-30,slashAttackBonus=-30,blockAttackBonus=-30,rangedAttackBonus=-30,magicAttackBonus=-30,meleeStrengthBonus=11,meleeDefenceBonus=105,rangedDefenceBonus=89,magicDefenceBonus=-8,resistance=13; base selector none | Earth_Layered_Shield: no captured static modifiers; melvorF:Earth_Layered_Shield equipment stats stabAttackBonus=-9,slashAttackBonus=-9,blockAttackBonus=-9,rangedAttackBonus=-9,magicAttackBonus=-9,meleeStrengthBonus=10,meleeDefenceBonus=92,rangedDefenceBonus=78,magicDefenceBonus=-8,resistance=12; base selector melvorF:Earth_Layered_Shield | Devouring_Barrier_Shield: melvorAoD:Devouring_Barrier_Shield:melvorD:barrierSummonDamage=30; melvorAoD:Devouring_Barrier_Shield:melvorD:flatBarrierSummonDamage=3; melvorAoD:Devouring_Barrier_Shield equipment stats stabAttackBonus=-8,slashAttackBonus=-8,blockAttackBonus=-8,rangedAttackBonus=-8,magicAttackBonus=-8,meleeStrengthBonus=11,meleeDefenceBonus=101,rangedDefenceBonus=86,magicDefenceBonus=-7,resistance=12; base selector none | Barrier_Burn_Shield: melvorAoD:Barrier_Burn_Shield:melvorD:barrierSummonDamage=20; melvorAoD:Barrier_Burn_Shield equipment stats rangedAttackBonus=-4,magicAttackBonus=-10,meleeStrengthBonus=4,meleeDefenceBonus=72,rangedDefenceBonus=67,magicDefenceBonus=-3; base selector none | Melee_Hinder_Scroll: no captured static modifiers; base selector melvorF:Melee_Hinder_Scroll | Eradicating_Gloves: melvorAoD:Eradicating_Gloves:melvorD:unholyMarkOnHit=1; melvorAoD:Eradicating_Gloves:melvorD:allowUnholyPrayerUse=1; melvorAoD:Eradicating_Gloves equipment stats stabAttackBonus=20,slashAttackBonus=20,blockAttackBonus=20,rangedAttackBonus=20,magicAttackBonus=20,meleeStrengthBonus=15,rangedStrengthBonus=4,magicDamageBonus=8,meleeDefenceBonus=30,rangedDefenceBonus=30,magicDefenceBonus=30,resistance=9; base selector none | Damage_Reduction_Potion_IV: no captured static modifiers; base selector none | Piety: no captured static modifiers; base selector none | Battleheart: no captured static modifiers; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics exception, optional 100-kill Township tasks, Atlas maps and completion objectives.** Special-mode exemptions, Blind Ghost/Slime Shooter tasks, chart/clue discoveries, Lost Temple, Cult Grounds, Melantis, City and Crystal Depths are not Base Game completion targets. No safety transfer from this explicitly outdated guide.

### [Ghostly Parrot/Guide · revision 86311](https://wiki.melvoridle.com/index.php?title=Ghostly_Parrot/Guide&oldid=86311)

[ghostly-parrot-guide](../strategies/ghostly-parrot-guide.md). Version not stated.

<a id="ghostly-parrot-guide--woodcutting"></a>

#### ghostly-parrot-guide:woodcutting

**Skillcape when interval or dig chance drives mastery.** Woodcutting: Skillcape for speed despite few token rolls.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:woodcutting e39e0a63283a6c34d9f1061dd871b98b4f7729b20ab5f6f391e0dad321646f63 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Woodcutting: 220.091 active h, 0 wall h, 0 gather h, 9 actions; Train Normal Tree (Lv 1→99); Build the pool to 25%, then spend the excess on Magic, Redwood, Teak, Mahogany.; off-item 0%, token pool 5.946 XP/action. Woodcutting: Normal Tree [skill:melvorD:Woodcutting:melvorD:Normal; idle-safe]; 0.001h/batch; XP melvorD:Woodcutting 10; GP 0, output sales 2.75, GP cost 0; outputs melvorD:Bird_Nest 0.005, melvorD:Normal_Logs 1, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Woodcutting direct Woodcutting: Magic Tree: 72,315 GP/h; Magic Tree, best Fletching: Dragon Javelin: 101,760.937 GP/h; Dragon Javelin; Resupply: Woodcutting: Redwood Tree; Redwood Tree; Resupply: Shop: Mining Gloves charges; Resupply: Mining: Dragonite (Mining Gloves); Dragonite; Equip Mining Gloves (75,000 GP per 500 charges); Resupply: Shop: Gem Gloves charges; Resupply: Mining: Runite (Gem Gloves); Runite; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Mining: Coal (Gem Gloves); Coal; Resupply: Smithing: Dragonite Bar; Dragonite Bar; Resupply: Smithing: Dragon Javelin Heads; Dragon Javelin Heads, ; 99: no current-stock step; 120: Woodcutting: Redwood Tree
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Woodcutting: 219.965 active h, 0 wall h, 0 gather h, 9 actions; Train Normal Tree (Lv 1→99); Build the pool to 25%, then spend the excess on Redwood, Maple, Willow, Yew.; off-item 10%, token pool 6.541 XP/action. Woodcutting: Normal Tree [skill:melvorD:Woodcutting:melvorD:Normal; idle-safe]; 0.001h/batch; XP melvorD:Woodcutting 10; GP 0, output sales 2.75, GP cost 0; outputs melvorD:Bird_Nest 0.005, melvorD:Normal_Logs 1, inputs none
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Woodcutting direct Woodcutting: Magic Tree: 72,315 GP/h; Magic Tree, best Fletching: Dragon Javelin: 101,766.656 GP/h; Dragon Javelin; Resupply: Woodcutting: Redwood Tree; Redwood Tree; Resupply: Shop: Mining Gloves charges; Resupply: Mining: Dragonite (Mining Gloves); Dragonite; Equip Mining Gloves (75,000 GP per 500 charges); Resupply: Shop: Gem Gloves charges; Resupply: Mining: Runite (Gem Gloves); Runite; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Mining: Coal (Gem Gloves); Coal; Resupply: Smithing: Dragonite Bar; Dragonite Bar; Resupply: Smithing: Dragon Javelin Heads; Dragon Javelin Heads, ; 99: no current-stock step; 120: Woodcutting: Redwood Tree
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Woodcutting_Skillcape"}} [3]** ([state 87](./part-10.md#state-87); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Woodcutting_Skillcape"}}). Woodcutting: 219.976 active h, 0 wall h, 0 gather h, 9 actions; Train Normal Tree (Lv 1→99); Build the pool to 25%, then spend the excess on Magic, Mahogany, Oak, Yew.; off-item 0%, token pool 5.946 XP/action. Woodcutting: Normal Tree [skill:melvorD:Woodcutting:melvorD:Normal; idle-safe]; 0.001h/batch; XP melvorD:Woodcutting 10; GP 0, output sales 2.75, GP cost 0; outputs melvorD:Bird_Nest 0.005, melvorD:Normal_Logs 1, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Woodcutting direct Woodcutting: Magic Tree: 85,076.471 GP/h; Magic Tree, best Fletching: Dragon Javelin: 104,705.788 GP/h; Dragon Javelin; Resupply: Woodcutting: Redwood Tree; Redwood Tree; Resupply: Shop: Mining Gloves charges; Resupply: Mining: Dragonite (Mining Gloves); Dragonite; Equip Mining Gloves (75,000 GP per 500 charges); Resupply: Shop: Gem Gloves charges; Resupply: Mining: Runite (Gem Gloves); Runite; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Mining: Coal (Gem Gloves); Coal; Resupply: Smithing: Dragonite Bar; Dragonite Bar; Resupply: Smithing: Dragon Javelin Heads; Dragon Javelin Heads, ; 99: no current-stock step; 120: Woodcutting: Redwood Tree
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Woodcutting: the rate used by the action crossing Normal Tree mastery 10 is not verified.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--cooking"></a>

#### ghostly-parrot-guide:cooking

**Skillcape when interval or dig chance drives mastery.** Cooking: Skillcape for more cooks and token rolls.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:cooking 9fa4fd6897c3a228c37c67eb782fc9901aa869058ef7a650a4bf4b1a49283849 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Cooking: time unavailable: About 757.1h of extra gathering is needed once banked stock runs out., 31 actions; Train Beef (Lv 1→99); Build the pool to 50%, then spend the excess on Strawberry Cake, Carrot Cake, Cream Corn Soup, Shrimp.; off-item 0%, token pool 49.622 XP/action. Cooking: Shrimp [skill:melvorD:Cooking:melvorD:Shrimp; idle-safe]; 0.001h/batch; XP melvorD:Cooking 3.824; GP 0, output sales 1.412, GP cost 0; outputs melvorD:Shrimp 0.706, inputs melvorD:Raw_Shrimp 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Cooking direct Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, best Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, ; 99: no current-stock step; 120: Restock Raw Whale (melvorD:Raw_Whale): 1 more needed for Cooking: Whale.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 757.1h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Cooking: time unavailable: About 762.8h of extra gathering is needed once banked stock runs out., 31 actions; Train Beef (Lv 1→99); Build the pool to 50%, then spend the excess on Meat Pizza Slice, Carrot Cake, Cream Corn Soup, Shrimp.; off-item 10%, token pool 54.584 XP/action. Cooking: Shrimp [skill:melvorD:Cooking:melvorD:Shrimp; idle-safe]; 0.001h/batch; XP melvorD:Cooking 3.824; GP 0, output sales 1.412, GP cost 0; outputs melvorD:Shrimp 0.706, inputs melvorD:Raw_Shrimp 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Cooking direct Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, best Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, ; 99: no current-stock step; 120: Restock Raw Whale (melvorD:Raw_Whale): 1 more needed for Cooking: Whale.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 762.8h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Cooking_Skillcape"}} [3]** ([state 88](./part-10.md#state-88); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Cooking_Skillcape"}}). Cooking: time unavailable: About 757.1h of extra gathering is needed once banked stock runs out., 31 actions; Train Beef (Lv 1→99); Build the pool to 50%, then spend the excess on Strawberry Cake, Carrot Cake, Cream Corn Soup, Shrimp.; off-item 0%, token pool 49.622 XP/action. Cooking: Shrimp [skill:melvorD:Cooking:melvorD:Shrimp; idle-safe]; 0h/batch; XP melvorD:Cooking 5; GP 0, output sales 2.02, GP cost 0; outputs melvorD:Shrimp 0.98, melvorD:Shrimp_Perfect 0.02, inputs melvorD:Raw_Shrimp 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 259,307.521 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Cooking direct Cooking: Whale: 259,307.521 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, best Cooking: Whale: 259,307.521 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, ; 99: no current-stock step; 120: Restock Raw Whale (melvorD:Raw_Whale): 1 more needed for Cooking: Whale.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 757.1h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--thieving"></a>

#### ghostly-parrot-guide:thieving

**Skillcape when interval or dig chance drives mastery.** Thieving: Skillcape for faster attempts and more token rolls.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:thieving 7bb825dd54eb14e67ff9698749b925fdd39bd5378ef60c60da6fd550cc8f4394 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Thieving: 459.956 active h, 0 wall h, 0 gather h, 23 actions; Train Man (Lv 1→99); Build the pool to 95%, then spend the excess on Knight, King, Princess, Wizard.; off-item 0%, token pool 21.135 XP/action. No current action.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Thieving direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Thieving training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Thieving: 457.736 active h, 0 wall h, 0 gather h, 23 actions; Train Man (Lv 1→99); Build the pool to 95%, then spend the excess on Knight, King, Princess, Wizard.; off-item 10%, token pool 23.249 XP/action. No current action.
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Thieving direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Thieving training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Thieving_Skillcape"}} [3]** ([state 89](./part-10.md#state-89); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Thieving_Skillcape"}}). Thieving: 367.325 active h, 0 wall h, 0 gather h, 23 actions; Train Man (Lv 1→99); Build the pool to 95%, then spend the excess on Knight, King, Princess, Wizard.; off-item 0%, token pool 21.135 XP/action. No current action.
  - **Planner:** timed GP=complete, routes=complete; active Thieving: Marauder: 513,190.843 GP/h; Marauder; Food: melvorD:Whale; passive none; Thieving direct Thieving: Marauder: 513,190.843 GP/h; Marauder; Food: melvorD:Whale, best Thieving: Marauder: 513,190.843 GP/h; Marauder; Food: melvorD:Whale, ; 99: no current-stock step; 120: Thieving: Marauder
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--crafting"></a>

#### ghostly-parrot-guide:crafting

**Skillcape when interval or dig chance drives mastery.** Crafting: Skillcape for faster crafting.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:crafting ec8d99fd52c9b3af2665d1e08341e228a071092819586f5adfad552b3e310a4d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Crafting: time unavailable: About 1185.2h of extra gathering is needed once banked stock runs out., 57 actions; Train Leather Gloves (Lv 1→99); Build the pool to 95%, then spend the excess on Ring of Blade Echoes, Ring of Barrage, Ring of Spirit Power, Medium Urn.; off-item 0%, token pool 221.838 XP/action. Crafting: Leather Gloves [skill:melvorD:Crafting:melvorF:Leather_Gloves; idle-safe]; 0.001h/batch; XP melvorD:Crafting 13; GP 0, output sales 75, GP cost 0; outputs melvorF:Leather_Gloves 1, inputs melvorD:Leather 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Crafting direct Crafting: Gold Diamond Ring: 103,809.6 GP/h; Gold Diamond Ring; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Gold Bar; Gold Bar; Resupply: Mining: Copper (Gem Gloves); Copper, best Crafting: Gold Diamond Ring: 103,809.6 GP/h; Gold Diamond Ring; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Gold Bar; Gold Bar; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Gold Bar (melvorD:Gold_Bar): 1 more needed for Crafting: Ring of Barrage.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1185.2h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Crafting: time unavailable: About 1163.5h of extra gathering is needed once banked stock runs out., 57 actions; Train Leather Gloves (Lv 1→99); Build the pool to 95%, then spend the excess on Ring of Blade Echoes, Ring of Barrage, Ring of Spirit Power, Medium Urn.; off-item 10%, token pool 244.022 XP/action. Crafting: Leather Gloves [skill:melvorD:Crafting:melvorF:Leather_Gloves; idle-safe]; 0.001h/batch; XP melvorD:Crafting 13; GP 0, output sales 75, GP cost 0; outputs melvorF:Leather_Gloves 1, inputs melvorD:Leather 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Crafting direct Crafting: Gold Diamond Ring: 103,809.6 GP/h; Gold Diamond Ring; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Gold Bar; Gold Bar; Resupply: Mining: Copper (Gem Gloves); Copper, best Crafting: Gold Diamond Ring: 103,809.6 GP/h; Gold Diamond Ring; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Gold Bar; Gold Bar; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Gold Bar (melvorD:Gold_Bar): 1 more needed for Crafting: Ring of Barrage.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1163.5h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Crafting_Skillcape"}} [3]** ([state 90](./part-10.md#state-90); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Crafting_Skillcape"}}). Crafting: time unavailable: About 1185.8h of extra gathering is needed once banked stock runs out., 57 actions; Train Leather Gloves (Lv 1→99); Build the pool to 95%, then spend the excess on Ring of Blade Echoes, Ring of Barrage, Ring of Spirit Power, Medium Urn.; off-item 0%, token pool 221.838 XP/action. Crafting: Leather Gloves [skill:melvorD:Crafting:melvorF:Leather_Gloves; idle-safe]; 0.001h/batch; XP melvorD:Crafting 13; GP 0, output sales 75, GP cost 0; outputs melvorF:Leather_Gloves 1, inputs melvorD:Leather 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Crafting direct Crafting: Gold Diamond Ring: 104,436.217 GP/h; Gold Diamond Ring; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Gold Bar; Gold Bar; Resupply: Mining: Copper (Gem Gloves); Copper, best Crafting: Gold Diamond Ring: 104,436.217 GP/h; Gold Diamond Ring; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Gold Bar; Gold Bar; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Gold Bar (melvorD:Gold_Bar): 1 more needed for Crafting: Ring of Barrage.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1185.8h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--summoning"></a>

#### ghostly-parrot-guide:summoning

**Skillcape when interval or dig chance drives mastery.** Summoning: Skillcape for speed, preservation and tablet yield.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:summoning 5beb03abdc262ee18be30ade4b803bf40477badd1ed96b95748a7a1c201b11f5 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Summoning: 0 active h, 0 wall h, 0 gather h, 20 actions; Summoning mastery: changing tablet ingredient choices, discounts, and currency costs are not yet priced across mastery thresholds.; Build the pool to 95%, then spend the excess.; off-item 0%, token pool 16.459 XP/action. No current action.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Summoning direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Summoning training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** Captured cape has preservation, charge preservation and tablet output but no interval modifier.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Summoning: 0 active h, 0 wall h, 0 gather h, 20 actions; Summoning mastery: changing tablet ingredient choices, discounts, and currency costs are not yet priced across mastery thresholds.; Build the pool to 95%, then spend the excess.; off-item 10%, token pool 18.105 XP/action. No current action.
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Summoning direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Summoning training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** Captured cape has preservation, charge preservation and tablet output but no interval modifier.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Summoning_Skillcape"}} [3]** ([state 91](./part-10.md#state-91); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Summoning_Skillcape"}}). Summoning: 0 active h, 0 wall h, 0 gather h, 20 actions; Summoning mastery: changing tablet ingredient choices, discounts, and currency costs are not yet priced across mastery thresholds.; Build the pool to 95%, then spend the excess.; off-item 0%, token pool 16.459 XP/action. No current action.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Summoning direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Summoning training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** Captured cape has preservation, charge preservation and tablet output but no interval modifier.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--fishing"></a>

#### ghostly-parrot-guide:fishing

**Ghostly Parrot when extra output is not the goal.** Fishing: Parrot unless doubled fish matter.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:fishing 3a421b46720f282f21ef8d43255bc0078ba4a61a8d4e22bcc037a1a70f2f5e09 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Fishing: 333.711 active h, 0 wall h, 0 gather h, 23 actions; Train Raw Blowfish (Lv 1→99); Build the pool to 95%, then spend the excess on Leaping Trout, Leaping Salmon, Leaping Broad Fish, Raw Magic Fish.; off-item 0%, token pool 28.108 XP/action. Fishing: Raw Shrimp [skill:melvorD:Fishing:melvorD:Raw_Shrimp; idle-safe]; 0.002h/batch; XP melvorD:Fishing 4; GP 0, output sales 0.753, GP cost 0; outputs melvorD:Raw_Shrimp 0.753, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Fishing direct Fishing: Raw Whale: 139,412.571 GP/h; Raw Whale, best Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, ; 99: no current-stock step; 120: Fishing: Raw Whale
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Fishing: 327.853 active h, 0 wall h, 0 gather h, 23 actions; Train Raw Blowfish (Lv 1→99); Build the pool to 95%, then spend the excess on Leaping Trout, Leaping Salmon, Leaping Broad Fish, Raw Magic Fish.; off-item 10%, token pool 30.919 XP/action. Fishing: Raw Shrimp [skill:melvorD:Fishing:melvorD:Raw_Shrimp; idle-safe]; 0.002h/batch; XP melvorD:Fishing 4; GP 0, output sales 0.753, GP cost 0; outputs melvorD:Raw_Shrimp 0.753, inputs none
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Fishing direct Fishing: Raw Whale: 139,412.571 GP/h; Raw Whale, best Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale, ; 99: no current-stock step; 120: Fishing: Raw Whale
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Fishing_Skillcape"}} [3]** ([state 92](./part-10.md#state-92); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Fishing_Skillcape"}}). Fishing: 333.711 active h, 0 wall h, 0 gather h, 23 actions; Train Raw Blowfish (Lv 1→99); Build the pool to 95%, then spend the excess on Leaping Trout, Leaping Salmon, Leaping Broad Fish, Raw Magic Fish.; off-item 0%, token pool 28.108 XP/action. Fishing: Raw Shrimp [skill:melvorD:Fishing:melvorD:Raw_Shrimp; idle-safe]; 0.002h/batch; XP melvorD:Fishing 4; GP 0, output sales 1.506, GP cost 0; outputs melvorD:Raw_Shrimp 1.506, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Fishing: Raw Whale: 278,825.143 GP/h; Raw Whale; passive none; Fishing direct Fishing: Raw Whale: 278,825.143 GP/h; Raw Whale, best Fishing: Raw Whale: 278,825.143 GP/h; Raw Whale, ; 99: no current-stock step; 120: Fishing: Raw Whale
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--firemaking"></a>

#### ghostly-parrot-guide:firemaking

**Ghostly Parrot when extra output is not the goal.** Firemaking: Parrot except when stocking task #17.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:firemaking c0c5cb664e3c2f4b0712a14f7cb2f158decf078b8b162bdd3ee7eb85e2e61ba6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Firemaking: time unavailable: About 710.5h of extra gathering is needed once banked stock runs out., 9 actions; Train Normal Logs (Lv 1→99); Build the pool to 95%, then spend the excess on Oak, Willow, Teak, Yew.; off-item 0%, token pool 5.946 XP/action. Firemaking: Normal Logs [skill:melvorD:Firemaking:melvorD:Normal_Logs; idle-safe]; 0.001h/batch; XP melvorD:Firemaking 19.475; GP 0, output sales 18.2, GP cost 0; outputs melvorD:Coal_Ore 0.4, melvorD:Generous_Fire_Spirit 0.001, melvorF:Ash 0.2, inputs melvorD:Normal_Logs 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Firemaking direct Firemaking: Normal Logs: 14,509.091 GP/h; Normal Logs; Estimated bonfire XP bonus; Resupply: Woodcutting: Normal Tree; Normal Tree, best Crafting: Medium Urn: 16,695.197 GP/h; Medium Urn; Resupply: Woodcutting: Maple Tree; Maple Tree; Resupply: Woodcutting: Normal Tree; Normal Tree; Resupply: Firemaking: Normal Logs; Normal Logs; Estimated bonfire XP bonus, ; 99: no current-stock step; 120: Restock Magic Logs (melvorD:Magic_Logs): 1 more needed for Firemaking: Magic Logs.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 710.5h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Firemaking: time unavailable: About 708.2h of extra gathering is needed once banked stock runs out., 9 actions; Train Normal Logs (Lv 1→99); Build the pool to 95%, then spend the excess on Oak, Willow, Teak, Yew.; off-item 10%, token pool 6.541 XP/action. Firemaking: Normal Logs [skill:melvorD:Firemaking:melvorD:Normal_Logs; idle-safe]; 0.001h/batch; XP melvorD:Firemaking 19.475; GP 0, output sales 18.2, GP cost 0; outputs melvorD:Coal_Ore 0.4, melvorD:Generous_Fire_Spirit 0.001, melvorF:Ash 0.2, inputs melvorD:Normal_Logs 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Firemaking direct Firemaking: Normal Logs: 14,509.091 GP/h; Normal Logs; Estimated bonfire XP bonus; Resupply: Woodcutting: Normal Tree; Normal Tree, best Crafting: Medium Urn: 16,695.197 GP/h; Medium Urn; Resupply: Woodcutting: Maple Tree; Maple Tree; Resupply: Woodcutting: Normal Tree; Normal Tree; Resupply: Firemaking: Normal Logs; Normal Logs; Estimated bonfire XP bonus, ; 99: no current-stock step; 120: Restock Magic Logs (melvorD:Magic_Logs): 1 more needed for Firemaking: Magic Logs.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 708.2h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Firemaking_Skillcape"}} [3]** ([state 93](./part-10.md#state-93); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Firemaking_Skillcape"}}). Firemaking: time unavailable: About 710.5h of extra gathering is needed once banked stock runs out., 9 actions; Train Normal Logs (Lv 1→99); Build the pool to 95%, then spend the excess on Oak, Willow, Teak, Yew.; off-item 0%, token pool 5.946 XP/action. Firemaking: Normal Logs [skill:melvorD:Firemaking:melvorD:Normal_Logs; idle-safe]; 0.001h/batch; XP melvorD:Firemaking 20.425; GP 0, output sales 18.2, GP cost 0; outputs melvorD:Coal_Ore 0.4, melvorD:Generous_Fire_Spirit 0.001, melvorF:Ash 0.2, inputs melvorD:Normal_Logs 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Firemaking direct Firemaking: Normal Logs: 14,509.091 GP/h; Normal Logs; Estimated bonfire XP bonus; Resupply: Woodcutting: Normal Tree; Normal Tree, best Crafting: Medium Urn: 16,695.197 GP/h; Medium Urn; Resupply: Woodcutting: Maple Tree; Maple Tree; Resupply: Woodcutting: Normal Tree; Normal Tree; Resupply: Firemaking: Normal Logs; Normal Logs; Estimated bonfire XP bonus, ; 99: no current-stock step; 120: Restock Magic Logs (melvorD:Magic_Logs): 1 more needed for Firemaking: Magic Logs.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 710.5h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--mining"></a>

#### ghostly-parrot-guide:mining

**Ghostly Parrot when extra output is not the goal.** Mining: Parrot if Township supplies coal after 99.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:mining 96002b71545b41c4a29557f786a82f40368bfc264f4f98f8f55eb64bb8b28e42 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Mining: 263.701 active h, 0 wall h, 0 gather h, 11 actions; Train Rune Essence (Lv 1→99); Build the pool to 95%, then spend the excess on Dragonite, Runite, Adamantite, Mithril.; off-item 0%, token pool 8.081 XP/action. Mining: Rune Essence [skill:melvorD:Mining:melvorD:Rune_Essence; idle-safe]; 0.001h/batch; XP melvorD:Mining 5; GP 0, output sales 0, GP cost 0; outputs melvorD:Rune_Essence 2, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: no current-stock step; 120: Mining: Mithril
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Mining: 263.895 active h, 0 wall h, 0 gather h, 11 actions; Train Rune Essence (Lv 1→99); Build the pool to 95%, then spend the excess on Dragonite, Runite, Adamantite, Mithril.; off-item 10%, token pool 8.889 XP/action. Mining: Rune Essence [skill:melvorD:Mining:melvorD:Rune_Essence; idle-safe]; 0.001h/batch; XP melvorD:Mining 5; GP 0, output sales 0, GP cost 0; outputs melvorD:Rune_Essence 2, inputs none
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: no current-stock step; 120: Mining: Mithril
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Mining_Skillcape"}} [3]** ([state 94](./part-10.md#state-94); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Mining_Skillcape"}}). Mining: 263.701 active h, 0 wall h, 0 gather h, 11 actions; Train Rune Essence (Lv 1→99); Build the pool to 95%, then spend the excess on Dragonite, Runite, Adamantite, Mithril.; off-item 0%, token pool 8.081 XP/action. Mining: Rune Essence [skill:melvorD:Mining:melvorD:Rune_Essence; idle-safe]; 0.001h/batch; XP melvorD:Mining 5; GP 0, output sales 0, GP cost 0; outputs melvorD:Rune_Essence 2, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: no current-stock step; 120: Mining: Mithril
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--smithing"></a>

#### ghostly-parrot-guide:smithing

**Ghostly Parrot when extra output is not the goal.** Smithing: Parrot if Township supplies coal after 99.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:smithing efbf94cd192ceeacfa85f07067f4f519f9fd1018b18b5c605f63f75168e2ad12 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Smithing: time unavailable: About 1389.7h of extra gathering is needed once banked stock runs out., 115 actions; Train Iron Bar (Lv 1→99); Build the pool to 95%, then spend the excess on Dragonite Bar, Runite Bar, Adamantite Bar, Mithril Bar.; off-item 0%, token pool 888.108 XP/action. Smithing: Bronze Bar [skill:melvorD:Smithing:melvorD:Bronze_Bar; idle-safe]; 0.001h/batch; XP melvorD:Smithing 5; GP 0, output sales 6, GP cost 0; outputs melvorD:Bronze_Bar 1, inputs melvorD:Copper_Ore 1, melvorD:Tin_Ore 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Smithing direct Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: no current-stock step; 120: Restock Dragonite Bar (melvorD:Dragonite_Bar): 5 more needed for Smithing: Dragon Platebody.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1389.7h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Smithing: time unavailable: About 1389.7h of extra gathering is needed once banked stock runs out., 115 actions; Train Iron Bar (Lv 1→99); Build the pool to 95%, then spend the excess on Dragonite Bar, Runite Bar, Adamantite Bar, Mithril Bar.; off-item 10%, token pool 976.919 XP/action. Smithing: Bronze Bar [skill:melvorD:Smithing:melvorD:Bronze_Bar; idle-safe]; 0.001h/batch; XP melvorD:Smithing 5; GP 0, output sales 6, GP cost 0; outputs melvorD:Bronze_Bar 1, inputs melvorD:Copper_Ore 1, melvorD:Tin_Ore 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Smithing direct Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: no current-stock step; 120: Restock Dragonite Bar (melvorD:Dragonite_Bar): 5 more needed for Smithing: Dragon Platebody.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1389.7h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Smithing_Skillcape"}} [3]** ([state 95](./part-10.md#state-95); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorD:Smithing_Skillcape"}}). Smithing: time unavailable: About 1383.9h of extra gathering is needed once banked stock runs out., 115 actions; Train Iron Bar (Lv 1→99); Build the pool to 95%, then spend the excess on Dragonite Bar, Runite Bar, Bronze Platebody, Iron Platebody.; off-item 0%, token pool 888.108 XP/action. Smithing: Bronze Bar [skill:melvorD:Smithing:melvorD:Bronze_Bar; idle-safe]; 0.001h/batch; XP melvorD:Smithing 5; GP 0, output sales 6, GP cost 0; outputs melvorD:Bronze_Bar 1, inputs melvorD:Copper_Ore 1, melvorD:Tin_Ore 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Smithing direct Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: no current-stock step; 120: Restock Dragonite Bar (melvorD:Dragonite_Bar): 5 more needed for Smithing: Dragon Platebody.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1383.9h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--fletching"></a>

#### ghostly-parrot-guide:fletching

**Ghostly Parrot when extra output is not the goal.** Fletching: Parrot unless arrows, bolts or javelins matter.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:fletching 45577fcf829de9307a69dc20c12ded0537ced108f29bf2a1afcc6172ae1d5750 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Fletching: time unavailable: About 2408.8h of extra gathering is needed once banked stock runs out., 57 actions; Train Normal Shortbow (u) (Lv 1→99); Build the pool to 95%, then spend the excess on Headless Arrows, Bronze Arrows, Iron Arrows, Steel Arrows.; off-item 0%, token pool 189.973 XP/action. Fletching: Arrow Shafts (Normal Logs) [skill:melvorD:Fletching:melvorF:Arrow_Shafts:melvorD:Normal_Logs:1x1; idle-safe]; 0.001h/batch; XP melvorD:Fletching 5; GP 0, output sales 0, GP cost 0; outputs melvorF:Arrow_Shafts 15, inputs melvorD:Normal_Logs 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Jadestone (melvorF:Jadestone): 1 more needed for Fletching: Jadestone Bolts.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 2408.8h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Fletching: time unavailable: About 2408.8h of extra gathering is needed once banked stock runs out., 57 actions; Train Normal Shortbow (u) (Lv 1→99); Build the pool to 95%, then spend the excess on Headless Arrows, Bronze Arrows, Iron Arrows, Steel Arrows.; off-item 10%, token pool 208.97 XP/action. Fletching: Arrow Shafts (Normal Logs) [skill:melvorD:Fletching:melvorF:Arrow_Shafts:melvorD:Normal_Logs:1x1; idle-safe]; 0.001h/batch; XP melvorD:Fletching 5; GP 0, output sales 0, GP cost 0; outputs melvorF:Arrow_Shafts 15, inputs melvorD:Normal_Logs 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Jadestone (melvorF:Jadestone): 1 more needed for Fletching: Jadestone Bolts.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 2408.8h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Fletching_Skillcape"}} [3]** ([state 96](./part-10.md#state-96); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Fletching_Skillcape"}}). Fletching: time unavailable: About 2408.8h of extra gathering is needed once banked stock runs out., 57 actions; Train Normal Shortbow (u) (Lv 1→99); Build the pool to 95%, then spend the excess on Headless Arrows, Bronze Arrows, Iron Arrows, Steel Arrows.; off-item 0%, token pool 189.973 XP/action. Fletching: Arrow Shafts (Normal Logs) [skill:melvorD:Fletching:melvorF:Arrow_Shafts:melvorD:Normal_Logs:1x1; idle-safe]; 0.001h/batch; XP melvorD:Fletching 5; GP 0, output sales 0, GP cost 0; outputs melvorF:Arrow_Shafts 15, inputs melvorD:Normal_Logs 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Jadestone (melvorF:Jadestone): 1 more needed for Fletching: Jadestone Bolts.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 2408.8h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--runecrafting"></a>

#### ghostly-parrot-guide:runecrafting

**Ghostly Parrot when extra output is not the goal.** Runecrafting: Parrot if runes are surplus; expect mastery by 120.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:runecrafting 593bc0db5ad45e220953c33e5c6b4ffdd8f054900defc7b413f166ad5a23479a -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Runecrafting: time unavailable: About 1792.2h of extra gathering is needed once banked stock runs out., 84 actions; Train Air Rune (Lv 1→99); Build the pool to 95%, then spend the excess on Air Imbued Wand, Water Imbued Wand, Earth Imbued Wand, Fire Imbued Wand.; off-item 0%, token pool 330.595 XP/action. Runecrafting: Air Rune [skill:melvorD:Runecrafting:melvorF:Air_Rune; idle-safe]; 0.001h/batch; XP melvorD:Runecrafting 4; GP 0, output sales 1, GP cost 0; outputs melvorD:Air_Rune 1, inputs melvorD:Rune_Essence 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Runecrafting direct Runecrafting: Ancient Rune: 5,023.256 GP/h; Ancient Rune; Resupply: Mining: Rune Essence; Rune Essence, best Runecrafting: Ancient Rune: 5,023.256 GP/h; Ancient Rune; Resupply: Mining: Rune Essence; Rune Essence, ; 99: no current-stock step; 120: Restock Magic Wand (Elite) (melvorD:Magic_Wand_Elite): 1 more needed for Runecrafting: Fire Imbued Wand.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1792.2h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Runecrafting: time unavailable: About 1756.5h of extra gathering is needed once banked stock runs out., 84 actions; Train Air Rune (Lv 1→99); Build the pool to 95%, then spend the excess on Air Imbued Wand, Water Imbued Wand, Earth Imbued Wand, Fire Imbued Wand.; off-item 10%, token pool 363.654 XP/action. Runecrafting: Air Rune [skill:melvorD:Runecrafting:melvorF:Air_Rune; idle-safe]; 0.001h/batch; XP melvorD:Runecrafting 4; GP 0, output sales 1, GP cost 0; outputs melvorD:Air_Rune 1, inputs melvorD:Rune_Essence 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Runecrafting direct Runecrafting: Ancient Rune: 5,023.256 GP/h; Ancient Rune; Resupply: Mining: Rune Essence; Rune Essence, best Runecrafting: Ancient Rune: 5,023.256 GP/h; Ancient Rune; Resupply: Mining: Rune Essence; Rune Essence, ; 99: no current-stock step; 120: Restock Magic Wand (Elite) (melvorD:Magic_Wand_Elite): 1 more needed for Runecrafting: Fire Imbued Wand.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1756.5h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Runecrafting_Skillcape"}} [3]** ([state 97](./part-10.md#state-97); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Runecrafting_Skillcape"}}). Runecrafting: time unavailable: About 1792.2h of extra gathering is needed once banked stock runs out., 84 actions; Train Air Rune (Lv 1→99); Build the pool to 95%, then spend the excess on Air Imbued Wand, Water Imbued Wand, Earth Imbued Wand, Fire Imbued Wand.; off-item 0%, token pool 330.595 XP/action. Runecrafting: Air Rune [skill:melvorD:Runecrafting:melvorF:Air_Rune; idle-safe]; 0.001h/batch; XP melvorD:Runecrafting 4; GP 0, output sales 1.15, GP cost 0; outputs melvorD:Air_Rune 1.15, inputs melvorD:Rune_Essence 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Runecrafting direct Runecrafting: Ancient Rune: 5,776.744 GP/h; Ancient Rune; Resupply: Mining: Rune Essence; Rune Essence, best Runecrafting: Ancient Rune: 5,776.744 GP/h; Ancient Rune; Resupply: Mining: Rune Essence; Rune Essence, ; 99: no current-stock step; 120: Restock Magic Wand (Elite) (melvorD:Magic_Wand_Elite): 1 more needed for Runecrafting: Fire Imbued Wand.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 1792.2h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--herblore"></a>

#### ghostly-parrot-guide:herblore

**Ghostly Parrot when extra output is not the goal.** Herblore: Parrot unless extra potions matter.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:herblore 311d88a6c69ff436de653f7f7f43aeadfda9dcdc5142159c1304dd0ff463dfc1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Herblore: time unavailable: About 2713.0h of extra gathering is needed once banked stock runs out., 30 actions; Train Melee Accuracy Potion (Lv 1→99); Build the pool to 95%, then spend the excess on Necromancer Potion, Damage Reduction Potion, Controlled Heat Potion, Generous Harvest Potion.; off-item 0%, token pool 50.595 XP/action. Herblore: Melee Accuracy Potion [skill:melvorD:Herblore:melvorF:Melee_Accuracy_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 8; GP 0, output sales 2, GP cost 0; outputs melvorF:Melee_Accuracy_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Bones 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Herblore direct none, best none, Missing supply data; 99: no current-stock step; 120: Restock Barrentoe Herb (melvorF:Barrentoe_Herb): 2 more needed for Herblore: Damage Reduction Potion.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 2713.0h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Herblore: time unavailable: About 2693.9h of extra gathering is needed once banked stock runs out., 30 actions; Train Melee Accuracy Potion (Lv 1→99); Build the pool to 95%, then spend the excess on Necromancer Potion, Damage Reduction Potion, Controlled Heat Potion, Generous Harvest Potion.; off-item 10%, token pool 55.654 XP/action. Herblore: Melee Accuracy Potion [skill:melvorD:Herblore:melvorF:Melee_Accuracy_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 8; GP 0, output sales 2, GP cost 0; outputs melvorF:Melee_Accuracy_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Bones 1
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Herblore direct none, best none, Missing supply data; 99: no current-stock step; 120: Restock Barrentoe Herb (melvorF:Barrentoe_Herb): 2 more needed for Herblore: Damage Reduction Potion.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 2693.9h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Herblore_Skillcape"}} [3]** ([state 98](./part-10.md#state-98); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Herblore_Skillcape"}}). Herblore: time unavailable: About 2713.0h of extra gathering is needed once banked stock runs out., 30 actions; Train Melee Accuracy Potion (Lv 1→99); Build the pool to 95%, then spend the excess on Necromancer Potion, Damage Reduction Potion, Controlled Heat Potion, Generous Harvest Potion.; off-item 0%, token pool 50.595 XP/action. Herblore: Melee Accuracy Potion [skill:melvorD:Herblore:melvorF:Melee_Accuracy_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 8; GP 0, output sales 2, GP cost 0; outputs melvorF:Melee_Accuracy_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Bones 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Herblore direct none, best none, Missing supply data; 99: no current-stock step; 120: Restock Barrentoe Herb (melvorF:Barrentoe_Herb): 2 more needed for Herblore: Damage Reduction Potion.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **coverage:** About 2713.0h of extra gathering is needed once banked stock runs out.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--agility"></a>

#### ghostly-parrot-guide:agility

**Ghostly Parrot when extra output is not the goal.** Agility: Parrot with short obstacles for token rolls.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:agility f690ad728a5b7438ff569bc867164f873e887fe142f6b5ad9ac8a6bb10ed8653 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Agility: 0 active h, 0 wall h, 0 gather h, 51 actions; Agility mastery: the active built course or its mastery actions are unavailable.; Build the pool to 10%, then spend the excess.; off-item 0%, token pool 115.297 XP/action. No current action.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Agility direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Agility training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Agility: 0 active h, 0 wall h, 0 gather h, 51 actions; Agility mastery: the active built course or its mastery actions are unavailable.; Build the pool to 10%, then spend the excess.; off-item 10%, token pool 126.827 XP/action. No current action.
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Agility direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Agility training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Agility_Skillcape"}} [3]** ([state 99](./part-10.md#state-99); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Agility_Skillcape"}}). Agility: 0 active h, 0 wall h, 0 gather h, 51 actions; Agility mastery: the active built course or its mastery actions are unavailable.; Build the pool to 10%, then spend the excess.; off-item 0%, token pool 115.297 XP/action. No current action.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Agility direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Agility training method at Level 99.
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--astrology"></a>

#### ghostly-parrot-guide:astrology

**Ghostly Parrot when extra output is not the goal.** Astrology: Parrot when both dust stocks suffice; mastery may outlast leveling.

**Inputs:** Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.

**Output:** Mastery to 99, resource byproducts and token rate. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

<!-- evidence ghostly-parrot-guide:astrology 5f0262f04b3ff9c3d40602da754a833eb85e38806647f447f19c66d671ffb749 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Astrology: 378.436 active h, 0 wall h, 0 gather h, 11 actions; Train Deedree (Lv 1→99); Build the pool to 95%, then spend the excess on Qimican, Syllia, Arachi, Tellus.; off-item 0%, token pool 5.189 XP/action. Astrology: Deedree [skill:melvorD:Astrology:melvorF:Deedree; idle-safe]; 0.001h/batch; XP melvorD:Astrology 5; GP 0, output sales 20.5, GP cost 0; outputs melvorF:Stardust 0.05, melvorF:Golden_Stardust 0.02, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Astrology direct Astrology: Ameria: 24,600 GP/h; Ameria, best Astrology: Ameria: 24,600 GP/h; Ameria, ; 99: no current-stock step; 120: Astrology: Qimican
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 86](./part-10.md#state-86); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Astrology: 377.435 active h, 0 wall h, 0 gather h, 11 actions; Train Deedree (Lv 1→99); Build the pool to 95%, then spend the excess on Qimican, Arachi, Ko, Tellus.; off-item 10%, token pool 5.708 XP/action. Astrology: Deedree [skill:melvorD:Astrology:melvorF:Deedree; idle-safe]; 0.001h/batch; XP melvorD:Astrology 5; GP 0, output sales 20.5, GP cost 0; outputs melvorF:Stardust 0.05, melvorF:Golden_Stardust 0.02, inputs none
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Astrology direct Astrology: Ameria: 24,600 GP/h; Ameria, best Astrology: Ameria: 24,600 GP/h; Ameria, ; 99: no current-stock step; 120: Astrology: Qimican
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Astrology_Skillcape"}} [3]** ([state 100](./part-10.md#state-100); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Cape":"melvorF:Astrology_Skillcape"}}). Astrology: 378.436 active h, 0 wall h, 0 gather h, 11 actions; Train Deedree (Lv 1→99); Build the pool to 95%, then spend the excess on Qimican, Syllia, Arachi, Tellus.; off-item 0%, token pool 5.189 XP/action. Astrology: Deedree [skill:melvorD:Astrology:melvorF:Deedree; idle-safe]; 0.001h/batch; XP melvorD:Astrology 5; GP 0, output sales 41, GP cost 0; outputs melvorF:Stardust 0.1, melvorF:Golden_Stardust 0.04, inputs none
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Astrology direct Astrology: Ameria: 49,200 GP/h; Ameria, best Astrology: Ameria: 49,200 GP/h; Ameria, ; 99: no current-stock step; 120: Astrology: Qimican
  - Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; No verified current method for Attack; unlock or supply transition is not modeled.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--short-obstacles"></a>

#### ghostly-parrot-guide:short-obstacles

**Ghostly Parrot when extra output is not the goal.** Short courses give more token rolls with Parrot.

**Inputs:** Same five tiers, equal mastery; already built; not a rebuilding recommendation.

**Output:** Agility tokens/h and GP. **Code:** mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction

- **economy {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"]} [1]** ([state 101](./part-10.md#state-101); economy; {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"]}). Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 101.65; GP 408, output sales 0, GP cost 0; outputs none, inputs none; 5 obstacles/cycle, 76,864.865 token pool XP/h.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 132,177.914 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, best Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, ; 99: no current-stock step; 120: Agility: Built obstacle course
  - focused GP unavailable
  - **coverage:** Partial already built course; rebuilding costs excluded.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"],"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [2]** ([state 102](./part-10.md#state-102); economy; {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"],"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 101.65; GP 408, output sales 0, GP cost 0; outputs none, inputs none; 5 obstacles/cycle, 84,551.351 token pool XP/h.
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 132,177.914 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, best Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, ; 99: no current-stock step; 120: Agility: Built obstacle course
  - focused GP unavailable
  - **coverage:** Partial already built course; rebuilding costs excluded.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"]} [3]** ([state 103](./part-10.md#state-103); economy; {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"]}). Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 129.72; GP 603, output sales 0, GP cost 0; outputs none, inputs none; 5 obstacles/cycle, 73,855.92 token pool XP/h.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 166,602.943 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, best Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, ; 99: no current-stock step; 120: Agility: Built obstacle course
  - focused GP unavailable
  - **coverage:** Partial already built course; rebuilding costs excluded.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **economy {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"],"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}} [4]** ([state 104](./part-10.md#state-104); economy; {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"],"gear":{"Cape":"melvorAoD:Ghostly_Parrot"}}). Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 129.72; GP 603, output sales 0, GP cost 0; outputs none, inputs none; 5 obstacles/cycle, 81,241.512 token pool XP/h.
  - **Reconstruction loss:** Adapter does not expose equipped melvorAoD:Ghostly_Parrot in the Base Game item snapshot; inspect reconstructed modifiers. Do not use this as a reproduction.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 166,602.943 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, best Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, ; 99: no current-stock step; 120: Agility: Built obstacle course
  - focused GP unavailable
  - **coverage:** Partial already built course; rebuilding costs excluded.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Fishing: the action's area or its fish, junk and special roll chances are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ghostly-parrot-guide--archaeology"></a>

#### ghostly-parrot-guide:archaeology

**Skillcape when interval or dig chance drives mastery.** Prefer Archaeology Skillcape until dig chance exceeds 100% without it (guide expects 120), then Parrot.

**Inputs:** Atlas dig chance, not Base Game item mastery.

**Output:** Museum supply for bank advice. **Code:** bank-slot.ts:computeBankSlotAdvice

**Not modeled:** Bank advice cannot simulate dig chance, excavations or a cape switch at 120.

- **economy unchanged [1]** ([state 2](./part-10.md#state-2); economy). Bank advice {"current":{"usedSlots":1,"baseSlots":20,"shopSlotsPurchased":0,"abyssalShopSlotsPurchased":0,"tokensClaimed":0,"tokensFound":0,"modifierBankSlots":0,"isHardcore":false,"atHardcoreShopCap":false,"atAbyssalHardcoreShopCap":false,"estimatedMaxSlots":20,"estimatedFreeSlots":19,"estimatedPercentFull":5,"slotsToFreeFor80Percent":0,"note":"Estimated from baseSlots + GP/AP Extra_Bank_Slot purchases + claimed Bank_Slot_Tokens + active Agility pillar and Astrology Rosaniya bankSpace modifiers."},"nextShopSlot":{"available":true,"atHardcoreCap":false,"costGp":34,"hoursEstimate":0},"nextAbyssalShopSlot":{"available":true,"atHardcoreCap":false,"costAp":5000000},"tokenSources":[{"id":"melvorD:Extra_Bank_Slot","label":"Shop: Extra Bank Slot (34 GP)","kind":"shop","slotsGranted":1,"claimed":false,"claimableNow":true,"progressLabel":"25.0M / 34 GP (affordable now)","hoursEstimate":0,"hoursPerSlot":0},{"id":"melvorItA:Extra_Bank_Slot","label":"Shop (ItA): Extra Bank Slot (5.0M AP)","kind":"abyssalShop","slotsGranted":1,"claimed":false,"claimableNow":false,"progressLabel":"0 / 5.0M AP (0 bought)","note":"No verified AP earning rate for the remaining cost."},{"id":"melvorF:PillarofGenerosity","label":"Agility Pillar: Pillar of Generosity (+10 slots)","kind":"agilityPillar","slotsGranted":10,"claimed":false,"claimableNow":false,"progressLabel":"Lv 1/99 Agility · 25.0M/50M GP · 0/5k Gold · 0/5k Silver","note":"Requires the first 10 obstacle slots filled and replacing your current Melvor Agility pillar if another is built."},{"id":"melvorTotH:ElitePillarOfEndowment","label":"Agility Elite Pillar: Elite Pillar of Endowment (+50 slots)","kind":"agilityPillar","slotsGranted":50,"claimed":false,"claimableNow":false,"progressLabel":"Lv 1/120 Agility · 25.0M/250M GP · 0/10k Carrion Logs · 0/10k Divinite Bars","note":"Requires all 15 obstacle slots filled."},{"id":"melvorItA:SlothObelisk","label":"Agility Abyssal Pillar: Sloth Obelisk (+50 slots)","kind":"agilityPillar","slotsGranted":50,"claimed":false,"claimableNow":false,"progressLabel":"0/250M AP · 0/30k Voidia Logs · 0/30k Netherite Bars","note":"Requires all 12 Abyssal obstacle slots filled."},{"id":"melvorTotH:Rosaniya:bankSpace","label":"Astrology: Rosaniya rank 1/5 (+10 slots, 50 Golden Stardust)","kind":"astrology","slotsGranted":10,"claimed":false,"claimableNow":false,"progressLabel":"Lv 1/110 Astrology · Mastery 1/60 · 0/50 Golden Stardust (0/5 bought)"},{"id":"melvorF:Bank_Slot_Token:museum-10","label":"Archaeology Museum (10 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":10,"claimed":false,"claimableNow":false,"progressLabel":"0 / 10 donations"},{"id":"melvorF:Bank_Slot_Token:museum-20","label":"Archaeology Museum (20 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":20,"claimed":false,"claimableNow":false,"progressLabel":"0 / 20 donations"},{"id":"melvorF:Bank_Slot_Token:museum-30","label":"Archaeology Museum (30 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":30,"claimed":false,"claimableNow":false,"progressLabel":"0 / 30 donations"},{"id":"melvorF:Bank_Slot_Token:museum-40","label":"Archaeology Museum (40 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":40,"claimed":false,"claimableNow":false,"progressLabel":"0 / 40 donations"},{"id":"melvorF:Bank_Slot_Token:museum-50","label":"Archaeology Museum (50 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":50,"claimed":false,"claimableNow":false,"progressLabel":"0 / 50 donations"},{"id":"melvorF:Bank_Slot_Token:museum-60","label":"Archaeology Museum (60 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":60,"claimed":false,"claimableNow":false,"progressLabel":"0 / 60 donations"},{"id":"melvorF:Bank_Slot_Token:museum-70","label":"Archaeology Museum (70 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":70,"claimed":false,"claimableNow":false,"progressLabel":"0 / 70 donations"},{"id":"melvorF:Bank_Slot_Token:museum-80","label":"Archaeology Museum (80 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":80,"claimed":false,"claimableNow":false,"progressLabel":"0 / 80 donations"},{"id":"melvorF:Bank_Slot_Token:museum-90","label":"Archaeology Museum (90 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":90,"claimed":false,"claimableNow":false,"progressLabel":"0 / 90 donations"},{"id":"melvorF:Bank_Slot_Token:museum-100","label":"Archaeology Museum (100 donations · +8 slots)","kind":"museumMilestone","slotsGranted":8,"milestoneLevel":100,"claimed":false,"claimableNow":false,"progressLabel":"0 / 100 donations"},{"id":"melvorF:Bank_Slot_Token:museum-110","label":"Archaeology Museum (110 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":110,"claimed":false,"claimableNow":false,"progressLabel":"0 / 110 donations"},{"id":"melvorF:Bank_Slot_Token:museum-120","label":"Archaeology Museum (120 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":120,"claimed":false,"claimableNow":false,"progressLabel":"0 / 120 donations"},{"id":"melvorF:Bank_Slot_Token:museum-130","label":"Archaeology Museum (130 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":130,"claimed":false,"claimableNow":false,"progressLabel":"0 / 130 donations"},{"id":"melvorF:Bank_Slot_Token:museum-140","label":"Archaeology Museum (140 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":140,"claimed":false,"claimableNow":false,"progressLabel":"0 / 140 donations"},{"id":"melvorF:Bank_Slot_Token:museum-150","label":"Archaeology Museum (150 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":150,"claimed":false,"claimableNow":false,"progressLabel":"0 / 150 donations"},{"id":"melvorF:Bank_Slot_Token:museum-160","label":"Archaeology Museum (160 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":160,"claimed":false,"claimableNow":false,"progressLabel":"0 / 160 donations"},{"id":"melvorF:Bank_Slot_Token:museum-170","label":"Archaeology Museum (170 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":170,"claimed":false,"claimableNow":false,"progressLabel":"0 / 170 donations"},{"id":"melvorF:Bank_Slot_Token:museum-180","label":"Archaeology Museum (180 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":180,"claimed":false,"claimableNow":false,"progressLabel":"0 / 180 donations"},{"id":"melvorF:Bank_Slot_Token:museum-190","label":"Archaeology Museum (190 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":190,"claimed":false,"claimableNow":false,"progressLabel":"0 / 190 donations"},{"id":"melvorF:Bank_Slot_Token:museum-200","label":"Archaeology Museum (200 donations · +16 slots)","kind":"museumMilestone","slotsGranted":16,"milestoneLevel":200,"claimed":false,"claimableNow":false,"progressLabel":"0 / 200 donations"},{"id":"melvorF:Bank_Slot_Token:museum-210","label":"Archaeology Museum (210 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":210,"claimed":false,"claimableNow":false,"progressLabel":"0 / 210 donations"},{"id":"melvorF:Bank_Slot_Token:museum-220","label":"Archaeology Museum (220 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":220,"claimed":false,"claimableNow":false,"progressLabel":"0 / 220 donations"},{"id":"melvorF:Bank_Slot_Token:museum-230","label":"Archaeology Museum (230 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":230,"claimed":false,"claimableNow":false,"progressLabel":"0 / 230 donations"},{"id":"melvorF:Bank_Slot_Token:museum-240","label":"Archaeology Museum (240 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":240,"claimed":false,"claimableNow":false,"progressLabel":"0 / 240 donations"},{"id":"melvorF:Bank_Slot_Token:museum-250","label":"Archaeology Museum (250 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":250,"claimed":false,"claimableNow":false,"progressLabel":"0 / 250 donations"},{"id":"melvorF:Bank_Slot_Token:museum-260","label":"Archaeology Museum (260 donations · +1 slot)","kind":"museumMilestone","slotsGranted":1,"milestoneLevel":260,"claimed":false,"claimableNow":false,"progressLabel":"0 / 260 donations"},{"id":"melvorF:Bank_Slot_Token:museum-271","label":"Archaeology Museum (271 donations · +30 slots)","kind":"museumMilestone","slotsGranted":30,"milestoneLevel":271,"claimed":false,"claimableNow":false,"progressLabel":"0 / 271 donations"},{"id":"melvorF:Bank_Slot_Token:cartography-100","label":"Cartography Hex Mastery (100 hexes · +5 slots)","kind":"cartographyMastery","slotsGranted":5,"milestoneLevel":100,"claimed":false,"claimableNow":false,"progressLabel":"0 / 100 mastered hexes"},{"id":"melvorF:Bank_Slot_Token:cartography-200","label":"Cartography Hex Mastery (200 hexes · +10 slots)","kind":"cartographyMastery","slotsGranted":10,"milestoneLevel":200,"claimed":false,"claimableNow":false,"progressLabel":"0 / 200 mastered hexes"},{"id":"melvorF:Bank_Slot_Token:cartography-300","label":"Cartography Hex Mastery (300 hexes · +25 slots)","kind":"cartographyMastery","slotsGranted":25,"milestoneLevel":300,"claimed":false,"claimableNow":false,"progressLabel":"0 / 300 mastered hexes"},{"id":"melvorF:Bank_Slot_Token:cartography-500","label":"Cartography Hex Mastery (500 hexes · +15 slots)","kind":"cartographyMastery","slotsGranted":15,"milestoneLevel":500,"claimed":false,"claimableNow":false,"progressLabel":"0 / 500 mastered hexes"},{"id":"melvorF:Bank_Slot_Token:cartography-750","label":"Cartography Hex Mastery (750 hexes · +45 slots)","kind":"cartographyMastery","slotsGranted":45,"milestoneLevel":750,"claimed":false,"claimableNow":false,"progressLabel":"0 / 750 mastered hexes"},{"id":"melvorF:Bank_Slot_Token:melvorF:VeryHard0","label":"Township VeryHard0 · Trade 5 Bank Slot Tokens for 10 (+5 slots)","kind":"townshipTask","slotsGranted":5,"taskId":"melvorF:VeryHard0","claimed":false,"claimableNow":false,"progressLabel":"0 / 5 tokens"},{"id":"melvorF:Bank_Slot_Token:melvorF:Elite5","label":"Township Elite5 · 1x Max Skillcape (+8 slots)","kind":"townshipTask","slotsGranted":8,"taskId":"melvorF:Elite5","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 Max Skillcape"},{"id":"melvorF:Bank_Slot_Token:melvorF:Elite17","label":"Township Elite17 · 5x Ahrenia kills (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorF:Elite17","claimed":false,"claimableNow":false,"progressLabel":"0 / 5 kills","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorF:Elite18","label":"Township Elite18 · 1,000,000x Bird Nests (+80 slots)","kind":"townshipTask","slotsGranted":80,"taskId":"melvorF:Elite18","claimed":false,"claimableNow":false,"progressLabel":"0 / 1,000,000 Bird Nests"},{"id":"melvorF:Bank_Slot_Token:melvorF:Elite19","label":"Township Elite19 · 1x Bane, Instrument of Fear kill (+8 slots)","kind":"townshipTask","slotsGranted":8,"taskId":"melvorF:Elite19","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorF:Elite20","label":"Township Elite20 · 500x Malcs, the Leader of Dragons kills (+20 slots)","kind":"townshipTask","slotsGranted":20,"taskId":"melvorF:Elite20","claimed":false,"claimableNow":false,"progressLabel":"0 / 500 kills","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorTotH:TotH19","label":"Township TotH19 · 1x The Herald (Phase 3) kill (+169 slots)","kind":"townshipTask","slotsGranted":169,"taskId":"melvorTotH:TotH19","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorAoD:AoD11","label":"Township AoD11 · 20 Melvor Cartography POIs (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorAoD:AoD11","claimed":false,"claimableNow":false,"progressLabel":"0 / 20 POIs","note":"Surveyed POIs still require travel to discover. Hidden POIs may require gear or prerequisite unlocks."},{"id":"melvorF:Bank_Slot_Token:melvorAoD:AoD16","label":"Township AoD16 · 100x Nagaia kills (+20 slots)","kind":"townshipTask","slotsGranted":20,"taskId":"melvorAoD:AoD16","claimed":false,"claimableNow":false,"progressLabel":"0 / 100 kills","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorAoD:AoD17","label":"Township AoD17 · 75 Melvor Cartography POIs (+10 slots)","kind":"townshipTask","slotsGranted":10,"taskId":"melvorAoD:AoD17","claimed":false,"claimableNow":false,"progressLabel":"0 / 75 POIs","note":"Surveyed POIs still require travel to discover. Hidden POIs may require gear or prerequisite unlocks."},{"id":"melvorF:Bank_Slot_Token:melvorAoD:AoD18","label":"Township AoD18 · 132 Melvor Cartography POIs (+20 slots)","kind":"townshipTask","slotsGranted":20,"taskId":"melvorAoD:AoD18","claimed":false,"claimableNow":false,"progressLabel":"0 / 132 POIs","note":"Surveyed POIs still require travel to discover. Hidden POIs may require gear or prerequisite unlocks."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA8","label":"Township ItA8 · 1x Abyssara kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA8","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA17","label":"Township ItA17 · 1x Blighted Enhancement (Superior) (+10 slots)","kind":"townshipTask","slotsGranted":10,"taskId":"melvorItA:ItA17","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 enhancement"},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA19","label":"Township ItA19 · 1x Felth kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA19","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA29","label":"Township ItA29 · 1x Karn kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA29","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA39","label":"Township ItA39 · 1x Fear Enhancement (Superior) (+10 slots)","kind":"townshipTask","slotsGranted":10,"taskId":"melvorItA:ItA39","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 enhancement"},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA40","label":"Township ItA40 · 1x Vruul kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA40","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA50","label":"Township ItA50 · 1x Anketh kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA50","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA59","label":"Township ItA59 · 1x Nightmare Enhancement (Superior) (+10 slots)","kind":"townshipTask","slotsGranted":10,"taskId":"melvorItA:ItA59","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 enhancement"},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA60","label":"Township ItA60 · 1x ZaKul kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA60","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA70","label":"Township ItA70 · 1x Overlords Enhancement (Superior) (+10 slots)","kind":"townshipTask","slotsGranted":10,"taskId":"melvorItA:ItA70","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 enhancement"},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA71","label":"Township ItA71 · 1x Nhilus kill (+3 slots)","kind":"townshipTask","slotsGranted":3,"taskId":"melvorItA:ItA71","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:melvorItA:ItA72","label":"Township ItA72 · 1x Xon (Phase 3) kill (+69 slots)","kind":"townshipTask","slotsGranted":69,"taskId":"melvorItA:ItA72","claimed":false,"claimableNow":false,"progressLabel":"0 / 1 kill","note":"No verified idle-safe route and kill rate for the remaining kills."},{"id":"melvorF:Bank_Slot_Token:dungeon-chest","label":"Elemental God Dungeon chests (repeatable)","kind":"dungeonChest","slotsGranted":1,"claimed":false,"claimableNow":false,"progressLabel":"Random Bank Slot Token drop","note":"No verified idle-safe clear rate and token yield for these dungeons."}],"completedSources":[],"recommended":{"id":"melvorD:Extra_Bank_Slot","label":"Shop: Extra Bank Slot (34 GP)","reason":"Buy one bank slot now for 34 GP.","slotsGranted":1,"hoursEstimate":0}}.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; 
  - **coverage:** No Archaeology dig chance or Cape switch model.

- **Excluded: Cartography Skillcape.** No ordinary item-mastery/token goal. Hex mastery is a different objective; this note provides no hex route.

### [Save Management · revision 86139](https://wiki.melvoridle.com/index.php?title=Save_Management&oldid=86139#Save_Migration)

[save-management](../strategies/save-management.md). Version not stated.

- **Excluded: Cross-platform save and purchase migration.** Cloud sign-in, Force Save, import and entitlement matrices do not define an estimator action.

### [Money Making · revision 86666](https://wiki.melvoridle.com/index.php?title=Money_Making&oldid=86666)

[money-making](../strategies/money-making.md). Version not stated

<a id="money-making--endgame-ita"></a>

#### money-making:endgame-ita

**Combat / Endgame ItA.** 110–225 billion GP/h, not AP; all three expansions, Summoning 110 and Agility, Attack, Corruption, Hitpoints, Strength 60.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:endgame-ita f58824e6c5a5dbc5fdafc5825984dd85ed4f980d14e681eaaed6c59dc38e8c1b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No Corruption stat or ItA combat encounters; no target, loadout or GP conversion specified.

- **combat unchanged [1]** ([state 9](./part-10.md#state-9); combat). Corruption virtual absent, modeled absent; combat matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none; 
  - focused active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none
  - **coverage:** Expansion activity and stated maximum are not represented.

<a id="money-making--slayer-coins"></a>

#### money-making:slayer-coins

**Combat / Mid-High Level Slayer Coin Farming.** 148–480M GP/h, not coins/h. Atlas + Herald, Farming 25, Herblore 68, Strength 70, Prayer 80, Agility 99, Magic 100, HP/Slayer 102, Summoning 110, RC 112, Ranged OR Defence 100, Spider 4/Cyclops 6.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:slayer-coins b5595eb9938dfee40c94159195d4bc2ca31cce398ae444eda9f8a63395de0964 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No economic conversion of Slayer Coins into the guide’s GP. Spider synergy and expansion Slayer targets are not ordinary Base Game task methods.

- **combat {"levels":{"Farming":25,"Herblore":68,"Strength":70,"Prayer":80,"Agility":99,"Magic":100,"Hitpoints":102,"Slayer":102,"Summoning":110,"Runecrafting":112,"Ranged":100},"marks":{"Cyclops":61}} [1]** ([state 105](./part-10.md#state-105); combat; {"levels":{"Farming":25,"Herblore":68,"Strength":70,"Prayer":80,"Agility":99,"Magic":100,"Hitpoints":102,"Slayer":102,"Summoning":110,"Runecrafting":112,"Ranged":100},"marks":{"Cyclops":61}}). Slayer candidate methods: No eligible modeled method.; marks {"melvorF:GolbinThief":0,"melvorF:Occultist":0,"melvorF:Wolf":0,"melvorF:Ent":0,"melvorF:Mole":0,"melvorF:Octopus":0,"melvorF:Minotaur":0,"melvorF:Centaur":0,"melvorF:Witch":0,"melvorF:Pig":0,"melvorF:Crow":0,"melvorF:Leprechaun":0,"melvorF:Cyclops":61,"melvorF:Yak":0,"melvorF:Unicorn":0,"melvorF:Dragon":0,"melvorF:Monkey":0,"melvorF:Salamander":0,"melvorF:Bear":0,"melvorF:Devil":0}.
  - **Planner:** timed GP=complete, routes=complete; active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none; Slayer direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Slayer training method at Level 102.
  - focused GP unavailable
  - **coverage:** Unspecified target and expansion economics prevent reproducing the guide rate.

- **combat {"levels":{"Farming":25,"Herblore":68,"Strength":70,"Prayer":80,"Agility":99,"Magic":100,"Hitpoints":102,"Slayer":102,"Summoning":110,"Runecrafting":112,"Defence":100},"marks":{"Cyclops":61}} [2]** ([state 106](./part-10.md#state-106); combat; {"levels":{"Farming":25,"Herblore":68,"Strength":70,"Prayer":80,"Agility":99,"Magic":100,"Hitpoints":102,"Slayer":102,"Summoning":110,"Runecrafting":112,"Defence":100},"marks":{"Cyclops":61}}). Slayer candidate methods: No eligible modeled method.; marks {"melvorF:GolbinThief":0,"melvorF:Occultist":0,"melvorF:Wolf":0,"melvorF:Ent":0,"melvorF:Mole":0,"melvorF:Octopus":0,"melvorF:Minotaur":0,"melvorF:Centaur":0,"melvorF:Witch":0,"melvorF:Pig":0,"melvorF:Crow":0,"melvorF:Leprechaun":0,"melvorF:Cyclops":61,"melvorF:Yak":0,"melvorF:Unicorn":0,"melvorF:Dragon":0,"melvorF:Monkey":0,"melvorF:Salamander":0,"melvorF:Bear":0,"melvorF:Devil":0}.
  - **Planner:** timed GP=complete, routes=complete; active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none; Slayer direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Slayer training method at Level 102.
  - focused GP unavailable
  - **coverage:** Unspecified target and expansion economics prevent reproducing the guide rate.

<a id="money-making--base-combat"></a>

#### money-making:base-combat

**Combat / Base Game Combat.** 18M GP/h maximum with HP and Prayer 99 and Magic or Attack 85.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:base-combat 4e96b9a0107e1d5615d674e1c87e784d2667d455d79981e309c862cca0be2fb2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

- **combat unchanged [1]** ([state 9](./part-10.md#state-9); combat). 0 eligible owned combat variants; none replenishable. Guide maximum 18M GP/h.
  - **Planner:** timed GP=complete, routes=complete; active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none; Attack direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Attack training method at Level 99.
  - focused active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none
  - **coverage:** No target or loadout supplied; these are conditional comparisons.

- **combat {"levels":{"Attack":85,"Magic":85}} [2]** ([state 107](./part-10.md#state-107); combat; {"levels":{"Attack":85,"Magic":85}}). 0 eligible owned combat variants; none replenishable. Guide maximum 18M GP/h.
  - **Planner:** timed GP=complete, routes=complete; active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none; Attack direct none, best none, No profitable method; 99: No modeled Attack training method at Level 85.; 120: No modeled Attack training method at Level 85.
  - focused GP unavailable
  - **coverage:** No target or loadout supplied; these are conditional comparisons.

<a id="money-making--vampires"></a>

#### money-making:vampires

**Thieving / Thieving Vampires.** Herald; Thieving 115, Herblore 45, Astrology 70. 15.4–105M GP/h.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:vampires 4048140f6f99141c0b13557e3067c56b4ca1d701b85d895ecea221fef7e8fe04 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No Herald vampire target in Base Game Thieving.

- **economy {"levels":{"Thieving":114,"Herblore":45,"Astrology":70}} [1]** ([state 108](./part-10.md#state-108); economy; {"levels":{"Thieving":114,"Herblore":45,"Astrology":70}}). Thieving virtual 114, modeled 99; skill matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Thieving direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Thieving training method at Level 114.
  - focused GP unavailable
  - **coverage:** Expansion activity and stated maximum are not represented.

- **economy {"levels":{"Thieving":115,"Herblore":45,"Astrology":70}} [2]** ([state 109](./part-10.md#state-109); economy; {"levels":{"Thieving":115,"Herblore":45,"Astrology":70}}). Thieving virtual 115, modeled 99; skill matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Thieving direct none, best none, No profitable method; 99: no current-stock step; 120: No modeled Thieving training method at Level 115.
  - focused GP unavailable
  - **coverage:** Expansion activity and stated maximum are not represented.

<a id="money-making--leprechaun-monkey"></a>

#### money-making:leprechaun-monkey

**Thieving with Leprechaun + Monkey Synergy.** 4.6–72M GP/h. HP 27, Thieving 34, Summoning 55, Crafting 10, marks 4 and 3. Target unspecified.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:leprechaun-monkey ab31f38b2cf54d07d307eeb4f6e19397c4f927251616f6d64ce8c4015952d145 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

- **fresh {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":30,"Monkey":16}} [1]** ([state 110](./part-10.md#state-110); fresh; {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":30,"Monkey":16}}). Unlocked synergies []; 0 eligible. No fully replenishable route.
  - **Planner:** timed GP=complete, routes=complete; active Astrology: Deedree: 24,600 GP/h; Deedree; passive none; Thieving direct none, best none, No profitable method; 99: No modeled Thieving training method at Level 34.; 120: No modeled Thieving training method at Level 34.
  - focused GP unavailable. Tablet and food resupply included; 15× common-sale GP is not affected by item doubling.
  - **coverage:** Marks, Summoning level or target eligibility prevent this variant.

- **fresh {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":15}} [2]** ([state 111](./part-10.md#state-111); fresh; {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":15}}). Unlocked synergies []; 0 eligible. No fully replenishable route.
  - **Planner:** timed GP=complete, routes=complete; active Astrology: Deedree: 24,600 GP/h; Deedree; passive none; Thieving direct none, best none, No profitable method; 99: No modeled Thieving training method at Level 34.; 120: No modeled Thieving training method at Level 34.
  - focused GP unavailable. Tablet and food resupply included; 15× common-sale GP is not affected by item doubling.
  - **coverage:** Marks, Summoning level or target eligibility prevent this variant.

- **fresh {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":16}} [3]** ([state 112](./part-10.md#state-112); fresh; {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":16}}). Unlocked synergies ["melvorF:Leprechaun|melvorF:Monkey"]; 0 eligible. No fully replenishable route.
  - **Planner:** timed GP=complete, routes=complete; active Astrology: Deedree: 24,600 GP/h; Deedree; passive none; Thieving direct none, best none, No profitable method; 99: No modeled Thieving training method at Level 34.; 120: No modeled Thieving training method at Level 34.
  - focused GP unavailable. Tablet and food resupply included; 15× common-sale GP is not affected by item doubling.
  - **coverage:** Marks, Summoning level or target eligibility prevent this variant.

- **economy {"levels":{"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":16}} [4]** ([state 113](./part-10.md#state-113); economy; {"levels":{"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":16}}). Unlocked synergies ["melvorF:Leprechaun|melvorF:Monkey"]; 0 eligible. No fully replenishable route.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Thieving direct none, best none, No profitable method; 99: No modeled Thieving training method at Level 77.; 120: No modeled Thieving training method at Level 77.
  - focused GP unavailable. Tablet and food resupply included; 15× common-sale GP is not affected by item doubling.
  - **coverage:** Marks, Summoning level or target eligibility prevent this variant.

<a id="money-making--meteor-bolts"></a>

#### money-making:meteor-bolts

**Fletching Meteor Bolts.** Herald; Fletching 108, Smithing 110, Mining 112. 80M GP/h maximum.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:meteor-bolts 83b694d61fed5ce89fa68d710cef02a929adb275089f42b4d0b240b0c8ff39b3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No Meteor Bolt recipe or its Herald upstream chain.

- **economy {"levels":{"Fletching":107,"Smithing":110,"Mining":112}} [1]** ([state 114](./part-10.md#state-114); economy; {"levels":{"Fletching":107,"Smithing":110,"Mining":112}}). Fletching virtual 107, modeled 99; skill matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Jadestone (melvorF:Jadestone): 1 more needed for Fletching: Jadestone Bolts.
  - focused GP unavailable
  - **coverage:** Expansion activity and stated maximum are not represented.

- **economy {"levels":{"Fletching":108,"Smithing":110,"Mining":112}} [2]** ([state 115](./part-10.md#state-115); economy; {"levels":{"Fletching":108,"Smithing":110,"Mining":112}}). Fletching virtual 108, modeled 99; skill matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Jadestone (melvorF:Jadestone): 1 more needed for Fletching: Jadestone Bolts.
  - focused GP unavailable
  - **coverage:** Expansion activity and stated maximum are not represented.

<a id="money-making--dragon-javelins"></a>

#### money-making:dragon-javelins

**Fletching Dragon Javelins with Alt. Magic.** 18M GP/h maximum. RC 80, Woodcutting 90, Fletching 92, Smithing 93, Mining/Magic 95.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:dragon-javelins c0626547f9effb01ad4f9bbbd505403bdcd04ee00de254320aed207a5692b095 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** Alt. Magic spell and cycle unspecified. Do not compare sale-only revenue as combined income.

- **economy {"levels":{"Runecrafting":80,"Woodcutting":90,"Fletching":91,"Smithing":93,"Mining":95,"Magic":95}} [1]** ([state 116](./part-10.md#state-116); economy; {"levels":{"Runecrafting":80,"Woodcutting":90,"Fletching":91,"Smithing":93,"Mining":95,"Magic":95}}). Fletching 91; No eligible modeled method.. Magic No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: Restock Diamond (melvorD:Diamond): 1 more needed for Fletching: Diamond Bolts.; 120: Restock Diamond (melvorD:Diamond): 1 more needed for Fletching: Diamond Bolts.
  - focused GP unavailable
  - **coverage:** Spell and production cycle unspecified; do not sum independent routes.

- **economy {"levels":{"Runecrafting":80,"Woodcutting":90,"Fletching":92,"Smithing":93,"Mining":95,"Magic":95}} [2]** ([state 117](./part-10.md#state-117); economy; {"levels":{"Runecrafting":80,"Woodcutting":90,"Fletching":92,"Smithing":93,"Mining":95,"Magic":95}}). Fletching 92; Fletching: Dragon Javelin [skill:melvorD:Fletching:melvorF:Dragon_Javelin; idle-safe]; 0.001h/batch; XP melvorD:Fletching 240; GP 0, output sales 3,250, GP cost 0; outputs melvorF:Dragon_Javelin 5, inputs melvorD:Redwood_Logs 3, melvorD:Dragon_Javelin_Heads 5; recurring 101,760.937 GP/h over 0.067h; active 0.067h, passive 0h, starting GP 7,150; Woodcutting: Redwood Tree×3 → Shop: Mining Gloves charges×0.002 → Mining: Dragonite (Mining Gloves)×1 → Shop: Gem Gloves charges×0.002 → Mining: Runite (Gem Gloves)×4 → Shop: Gem Gloves charges×0.012 → Mining: Coal (Gem Gloves)×24 → Smithing: Dragonite Bar×2 → Smithing: Dragon Javelin Heads×1 → Fletching: Dragon Javelin×1. Magic No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: Restock Diamond (melvorD:Diamond): 1 more needed for Fletching: Diamond Bolts.; 120: Restock Diamond (melvorD:Diamond): 1 more needed for Fletching: Diamond Bolts.
  - focused GP unavailable
  - **coverage:** Spell and production cycle unspecified; do not sum independent routes.

<a id="money-making--base-agility"></a>

#### money-making:base-agility

**Base Game Agility.** Agility 99, Attack/Strength/Defence/Prayer 95, Firemaking/Woodcutting 80, Astrology 70, Herblore 62, Farming/Mining/Slayer/Thieving 60: 1.1–6.3M GP/h.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:base-agility 2b396c290867f3010627162176bcf3dde8712a0036135011eec35804619d9446 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No layout supplied. The same two built Base Game prefixes isolate course dependence; no expansion obstacle pricing.

- **economy {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"]} [1]** ([state 101](./part-10.md#state-101); economy; {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"]}). Agility 99; Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 101.65; GP 408, output sales 0, GP cost 0; outputs none, inputs none; recurring 54,400 GP/h over 0.008h; active 0.008h, passive 0h, starting GP 0; Agility: Built obstacle course×1.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 132,177.914 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, best Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, ; 99: no current-stock step; 120: Agility: Built obstacle course
  - focused GP unavailable
  - **coverage:** Only an already built partial course; guide did not supply a layout.

- **economy {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"]} [2]** ([state 103](./part-10.md#state-103); economy; {"levels":{"Agility":99,"Attack":95,"Strength":95,"Defence":95,"Prayer":95,"Firemaking":80,"Woodcutting":80,"Astrology":70,"Herblore":62,"Farming":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"]}). Agility 99; Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 129.72; GP 603, output sales 0, GP cost 0; outputs none, inputs none; recurring 77,252.669 GP/h over 0.008h; active 0.008h, passive 0h, starting GP 0; Agility: Built obstacle course×1.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 166,602.943 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, best Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, ; 99: no current-stock step; 120: Agility: Built obstacle course
  - focused GP unavailable
  - **coverage:** Only an already built partial course; guide did not supply a layout.

<a id="money-making--high-agility"></a>

#### money-making:high-agility

**High Level Agility.** Herald 120 Agility, Crafting/Fletching/Smithing 115, Prayer 100, Firemaking/Woodcutting 99 and Cooking/Mining/Slayer/Thieving 60: 16.8–63M GP/h.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:high-agility 2f946ec8a09a135f36037c3a71ee733d9d3f8b29fec18d3c1c82cefb15397084 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No layout supplied. The same two built Base Game prefixes isolate course dependence; no expansion obstacle pricing.

- **economy {"levels":{"Agility":120,"Crafting":115,"Fletching":115,"Smithing":115,"Prayer":100,"Firemaking":99,"Woodcutting":99,"Cooking":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"]} [1]** ([state 118](./part-10.md#state-118); economy; {"levels":{"Agility":120,"Crafting":115,"Fletching":115,"Smithing":115,"Prayer":100,"Firemaking":99,"Woodcutting":99,"Cooking":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["CargoNet","RopeJump","PitJump","CoalStones","RooftopRun"]}). Agility 120; Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 101.65; GP 408, output sales 0, GP cost 0; outputs none, inputs none; recurring 54,400 GP/h over 0.008h; active 0.008h, passive 0h, starting GP 0; Agility: Built obstacle course×1.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 132,177.914 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Agility direct Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, best Agility: Built obstacle course: 54,400 GP/h; Cargo Net; Rope Jump; Pit Jump; Coal Stones; Rooftop Run, ; 99: no current-stock step; 120: no current-stock step
  - focused GP unavailable
  - **coverage:** Herald obstacles are not in the Base catalog. Only an already built partial course; guide did not supply a layout.

- **economy {"levels":{"Agility":120,"Crafting":115,"Fletching":115,"Smithing":115,"Prayer":100,"Firemaking":99,"Woodcutting":99,"Cooking":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"]} [2]** ([state 119](./part-10.md#state-119); economy; {"levels":{"Agility":120,"Crafting":115,"Fletching":115,"Smithing":115,"Prayer":100,"Firemaking":99,"Woodcutting":99,"Cooking":60,"Mining":60,"Slayer":60,"Thieving":60},"course":["RopeClimb","BalanceBeam","PipeBalance","CaveClimb","MountainClimb"]}). Agility 120; Agility: Built obstacle course [skill:melvorD:Agility:built-course; idle-safe]; 0.008h/batch; XP melvorD:Agility 129.72; GP 603, output sales 0, GP cost 0; outputs none, inputs none; recurring 77,252.669 GP/h over 0.008h; active 0.008h, passive 0h, starting GP 0; Agility: Built obstacle course×1.
  - **Planner:** timed GP=complete, routes=complete; active Fletching: Diamond Bolts: 166,921.557 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Mithril (Gem Gloves); Mithril; passive none; Agility direct Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, best Agility: Built obstacle course: 77,252.669 GP/h; Rope Climb; Balance Beam; Pipe Balance; Cave Climb; Mountain Climb, ; 99: no current-stock step; 120: no current-stock step
  - focused GP unavailable
  - **coverage:** Herald obstacles are not in the Base catalog. Only an already built partial course; guide did not supply a layout.

<a id="money-making--pure-crystal"></a>

#### money-making:pure-crystal

**Gathering / Mining Pure Crystal.** Atlas and Herald; Mining 85, Herblore 53. 4–39.5M GP/h.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:pure-crystal 185a65d45c29000ad8a36894ea06e8af58f16767de2f9f50b01d1b98eb057fc9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

**Not modeled:** No Pure Crystal vein in the captured Base Game rocks.

- **economy {"levels":{"Mining":84,"Herblore":53}} [1]** ([state 120](./part-10.md#state-120); economy; {"levels":{"Mining":84,"Herblore":53}}). Mining virtual 84, modeled 84; skill matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: Mining: Mithril; 120: Mining: Mithril
  - focused GP unavailable
  - **coverage:** Expansion activity and stated maximum are not represented.

- **economy {"levels":{"Mining":85,"Herblore":53}} [2]** ([state 121](./part-10.md#state-121); economy; {"levels":{"Mining":85,"Herblore":53}}). Mining virtual 85, modeled 85; skill matches: No eligible modeled method..
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: Mining: Mithril; 120: Mining: Mithril
  - focused GP unavailable
  - **coverage:** Expansion activity and stated maximum are not represented.

<a id="money-making--whales"></a>

#### money-making:whales

**Gathering / Fishing Whales.** Fishing 95; 310,000–3M GP/h.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:whales c0aa188c29297ad03fce82b093134293f72bf01333b5953fc912e0532a17a51d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

- **economy {"levels":{"Fishing":94}} [1]** ([state 122](./part-10.md#state-122); economy; {"levels":{"Fishing":94}}). Fishing 94; No eligible modeled method.. Guide 310,000–3M GP/h.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Fishing direct Fishing: Raw Manta Ray: 95,356.376 GP/h; Raw Manta Ray, best Fishing: Raw Manta Ray: 95,356.376 GP/h; Raw Manta Ray, ; 99: Fishing: Raw Manta Ray; 120: Fishing: Raw Manta Ray
  - focused GP unavailable
  - **coverage:** Whales require level 95 and area access.

- **economy {"levels":{"Fishing":95}} [2]** ([state 123](./part-10.md#state-123); economy; {"levels":{"Fishing":95}}). Fishing 95; Fishing: Raw Whale [skill:melvorD:Fishing:melvorD:Raw_Whale; idle-safe]; 0.005h/batch; XP melvorD:Fishing 517.6; GP 0, output sales 677.7, GP cost 0; outputs melvorD:Raw_Whale 0.904, inputs none; recurring 139,412.571 GP/h over 0.005h; active 0.005h, passive 0h, starting GP 0; Fishing: Raw Whale×1. Guide 310,000–3M GP/h.
  - **Planner:** timed GP=complete, routes=complete; active Fishing: Raw Whale: 139,412.571 GP/h; Raw Whale; passive none; Fishing direct Fishing: Raw Whale: 139,412.571 GP/h; Raw Whale, best Fishing: Raw Whale: 139,412.571 GP/h; Raw Whale, ; 99: Fishing: Raw Whale; 120: Fishing: Raw Whale
  - focused GP unavailable

<a id="money-making--gem-gloves"></a>

#### money-making:gem-gloves

**Gathering / Mining with Gem Gloves.** Mining 50; 306,000–2M GP/h, no ore specified.

**Inputs:** Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.

**Output:** Current-save GP (idle and manual), before any bank liquidation. **Code:** current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve

<!-- evidence money-making:gem-gloves 3709c902bb5515e73357dc59ca3ad5a662a9251e3a11c36d09baef826705becf -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** gp-modifiers.md

- **economy {"levels":{"Mining":49}} [1]** ([state 124](./part-10.md#state-124); economy; {"levels":{"Mining":49}}). Mining 49; Mining: Copper (Gem Gloves) [skill:melvorD:Mining:melvorD:Copper_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 7; GP 0, output sales 383.25, GP cost 0; outputs melvorD:Copper_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 125,139.13 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Copper (Gem Gloves)×1 | Mining: Tin (Gem Gloves) [skill:melvorD:Mining:melvorD:Tin_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 7; GP 0, output sales 383.25, GP cost 0; outputs melvorD:Tin_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 125,139.13 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Tin (Gem Gloves)×1 | Mining: Coal (Gem Gloves) [skill:melvorD:Mining:melvorD:Coal_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 18; GP 0, output sales 394.25, GP cost 0; outputs melvorD:Coal_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 111,278.571 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Coal (Gem Gloves)×1 | Mining: Gold (Gem Gloves) [skill:melvorD:Mining:melvorD:Gold_Ore:gem-gloves; idle-safe]; 0.002h/batch; XP melvorD:Mining 28; GP 0, output sales 411.25, GP cost 0; outputs melvorD:Gold_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 105,545.455 GP/h over 0.002h; active 0.002h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Gold (Gem Gloves)×1 | Mining: Iron (Gem Gloves) [skill:melvorD:Mining:melvorD:Iron_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 14; GP 0, output sales 386.25, GP cost 0; outputs melvorD:Iron_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 105,107.143 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Iron (Gem Gloves)×1. Replacement is purchased in 2,000-charge packs for 500,000 GP; charge inputs and starting GP are included in the resolved supply route.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: Mining: Gold; 120: Mining: Gold
  - focused GP unavailable
  - **coverage:** The guide does not name an ore. Charged Gem Gloves add to the normal gem chance rather than adding another roll.

- **economy {"levels":{"Mining":50}} [2]** ([state 125](./part-10.md#state-125); economy; {"levels":{"Mining":50}}). Mining 50; Mining: Copper (Gem Gloves) [skill:melvorD:Mining:melvorD:Copper_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 7; GP 0, output sales 383.25, GP cost 0; outputs melvorD:Copper_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 125,139.13 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Copper (Gem Gloves)×1 | Mining: Tin (Gem Gloves) [skill:melvorD:Mining:melvorD:Tin_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 7; GP 0, output sales 383.25, GP cost 0; outputs melvorD:Tin_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 125,139.13 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Tin (Gem Gloves)×1 | Mining: Mithril (Gem Gloves) [skill:melvorD:Mining:melvorD:Mithril_Ore:gem-gloves; idle-safe]; 0.002h/batch; XP melvorD:Mining 65; GP 0, output sales 446.25, GP cost 0; outputs melvorD:Mithril_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 111,552.632 GP/h over 0.002h; active 0.002h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Mithril (Gem Gloves)×1 | Mining: Coal (Gem Gloves) [skill:melvorD:Mining:melvorD:Coal_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 18; GP 0, output sales 394.25, GP cost 0; outputs melvorD:Coal_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 111,278.571 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Coal (Gem Gloves)×1 | Mining: Gold (Gem Gloves) [skill:melvorD:Mining:melvorD:Gold_Ore:gem-gloves; idle-safe]; 0.002h/batch; XP melvorD:Mining 28; GP 0, output sales 411.25, GP cost 0; outputs melvorD:Gold_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 105,545.455 GP/h over 0.002h; active 0.002h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Gold (Gem Gloves)×1. Replacement is purchased in 2,000-charge packs for 500,000 GP; charge inputs and starting GP are included in the resolved supply route.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: Mining: Mithril; 120: Mining: Mithril
  - focused GP unavailable
  - **coverage:** The guide does not name an ore. Charged Gem Gloves add to the normal gem chance rather than adding another roll.

- **economy unchanged [3]** ([state 2](./part-10.md#state-2); economy). Mining 60; Mining: Copper (Gem Gloves) [skill:melvorD:Mining:melvorD:Copper_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 7; GP 0, output sales 383.25, GP cost 0; outputs melvorD:Copper_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 125,139.13 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Copper (Gem Gloves)×1 | Mining: Tin (Gem Gloves) [skill:melvorD:Mining:melvorD:Tin_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 7; GP 0, output sales 383.25, GP cost 0; outputs melvorD:Tin_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 125,139.13 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Tin (Gem Gloves)×1 | Mining: Mithril (Gem Gloves) [skill:melvorD:Mining:melvorD:Mithril_Ore:gem-gloves; idle-safe]; 0.002h/batch; XP melvorD:Mining 65; GP 0, output sales 446.25, GP cost 0; outputs melvorD:Mithril_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 111,552.632 GP/h over 0.002h; active 0.002h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Mithril (Gem Gloves)×1 | Mining: Coal (Gem Gloves) [skill:melvorD:Mining:melvorD:Coal_Ore:gem-gloves; idle-safe]; 0.001h/batch; XP melvorD:Mining 18; GP 0, output sales 394.25, GP cost 0; outputs melvorD:Coal_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 111,278.571 GP/h over 0.001h; active 0.001h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Coal (Gem Gloves)×1 | Mining: Gold (Gem Gloves) [skill:melvorD:Mining:melvorD:Gold_Ore:gem-gloves; idle-safe]; 0.002h/batch; XP melvorD:Mining 28; GP 0, output sales 411.25, GP cost 0; outputs melvorD:Gold_Ore 1, melvorD:Topaz 0.5, melvorD:Sapphire 0.175, melvorD:Ruby 0.175, melvorD:Emerald 0.1, melvorD:Diamond 0.05, inputs charge:melvorD:Gem_Gloves 1; recurring 105,545.455 GP/h over 0.002h; active 0.002h, passive 0h, starting GP 250; Shop: Gem Gloves charges×0.001 → Mining: Gold (Gem Gloves)×1. Replacement is purchased in 2,000-charge packs for 500,000 GP; charge inputs and starting GP are included in the resolved supply route.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Mining direct Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges, best Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges), ; 99: Mining: Mithril; 120: Mining: Mithril
  - focused active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none
  - **coverage:** The guide does not name an ore. Charged Gem Gloves add to the normal gem chance rather than adding another roll.

- **Excluded: Endgame ItA Abyssal Pieces.** The ≈943M/h maximum is AP, not GP. Neither current GP nor bank-slot prices accept AP income.

### [Preservation Chance · revision 86044](https://wiki.melvoridle.com/index.php?title=Preservation_Chance&oldid=86044)

[preservation-chance](../strategies/preservation-chance.md). Wiki marks this page up to date for v1.3.1.

<a id="preservation-chance--daggers"></a>

#### preservation-chance:daggers

**Compare input use and output yield.** Expected actions a/(1−r): 120 bars, one per dagger, 80% preservation and no doubling → 600 daggers. Doubling changes output, not actions.

**Inputs:** Constant probability and recipe; compare an ordinary action with independent cap and doubling sensitivities, not a guaranteed batch count.

**Output:** Smithing material budget, output and XP. **Code:** rates.ts:effectivePreservationRatio, effectiveDoublingMultiplier; current-skill-methods.ts:ordinaryActionBatch

<!-- evidence preservation-chance:daggers 14c94beceaa899e1489b5a0b0fcee07e57b45bd50062fd9343c113103e40f06d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

- **fresh {"stock":{"melvorD:Bronze_Bar":120}} [1]** ([state 126](./part-10.md#state-126); fresh; {"stock":{"melvorD:Bronze_Bar":120}}). 120 bars: 120 expected actions at 0%, 600 at 80%; with 100% doubling, 1,200 outputs but still 600 actions. Current method Smithing: Bronze Dagger [skill:melvorD:Smithing:melvorD:Bronze_Dagger; idle-safe]; 0.001h/batch; XP melvorD:Smithing 10; GP 0, output sales 1, GP cost 0; outputs melvorD:Bronze_Dagger 1, inputs melvorD:Bronze_Bar 1.
  - **Planner:** timed GP=complete, routes=complete; active Astrology: Deedree: 24,600 GP/h; Deedree; passive none; Smithing direct Smithing: Bronze Arrowtips: 6,981.429 GP/h; Bronze Arrowtips; Resupply: Mining: Copper; Copper; Resupply: Mining: Tin; Tin; Resupply: Smithing: Bronze Bar; Bronze Bar, best Smithing: Bronze Arrowtips: 6,981.429 GP/h; Bronze Arrowtips; Resupply: Mining: Copper; Copper; Resupply: Mining: Tin; Tin; Resupply: Smithing: Bronze Bar; Bronze Bar, ; 99: Smithing: Bronze Arrowtips; 120: Smithing: Bronze Arrowtips
  - Finite saved stock uses whole-production constraints; expectation is not a guarantee.

<a id="preservation-chance--separate-pools"></a>

#### preservation-chance:separate-pools

**Compare input use and output yield / Sources.** Do not preserve potion charges, equipped tablets, Prayer, Soul Points, Magic runes, ammo or Archaeology excavations as generic crafting inputs.

**Inputs:** Compare supply vectors at zero and +80 percentage points of artisan preservation, holding dedicated consumption modifiers fixed.

**Output:** Upkeep versus crafting cost. **Code:** current-skill-methods.ts:currentSkillMethods; current-methods.ts:producing, solve; current-gp-activities.ts:summoningSynergyUse

**Not modeled:** No Soul Point or excavation upkeep in Base Game methods; missing consumption is not proof of immunity.

- **fresh {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":16}} [1]** ([state 112](./part-10.md#state-112); fresh; {"levels":{"Hitpoints":27,"Thieving":34,"Summoning":55,"Crafting":10},"marks":{"Leprechaun":31,"Monkey":16}}). Dedicated-use methods: Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 5; GP 0, output sales 1, GP cost 0; outputs melvorF:Bird_Nest_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Potato_Seed 2. Generic artisan preservation does not apply to tablet charges, potion charges, prayers, ammunition or combat runes.
  - **Planner:** timed GP=complete, routes=complete; active Astrology: Deedree: 24,600 GP/h; Deedree; passive none; Herblore direct none, best none, Missing supply data; 99: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.; 120: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.
  - **coverage:** No Soul Point or excavation upkeep model; absent inputs are not proof of immunity.

- **combat unchanged [2]** ([state 9](./part-10.md#state-9); combat). Dedicated-use methods: Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 5; GP 0, output sales 1, GP cost 0; outputs melvorF:Bird_Nest_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Potato_Seed 2. Generic artisan preservation does not apply to tablet charges, potion charges, prayers, ammunition or combat runes.
  - **Planner:** timed GP=complete, routes=complete; active Mining: Copper (Gem Gloves): 125,139.13 GP/h; Copper; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Shop: Gem Gloves charges; passive none; Herblore direct none, best none, Missing supply data; 99: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.; 120: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.
  - **coverage:** No Soul Point or excavation upkeep model; absent inputs are not proof of immunity.

- **economy {"potions":{"Thieving":"melvorF:Gentle_Hands_Potion_I"}} [3]** ([state 127](./part-10.md#state-127); economy; {"potions":{"Thieving":"melvorF:Gentle_Hands_Potion_I"}}). Dedicated-use methods: Herblore: Bird Nest Potion [skill:melvorD:Herblore:melvorF:Bird_Nest_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 5; GP 0, output sales 1, GP cost 0; outputs melvorF:Bird_Nest_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Potato_Seed 2. Generic artisan preservation does not apply to tablet charges, potion charges, prayers, ammunition or combat runes.
  - **Planner:** timed GP=complete, routes=complete; active Smithing: Gold Bar: 131,160 GP/h; Gold Bar; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Gold (Gem Gloves); Gold; Equip Gem Gloves (500,000 GP per 2,000 charges); passive none; Herblore direct none, best none, Missing supply data; 99: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.; 120: Restock Garum Herb (melvorD:Garum_Herb): 1 more needed for Herblore: Bird Nest Potion.
  - **coverage:** No Soul Point or excavation upkeep model; absent inputs are not proof of immunity.

<a id="preservation-chance--fletching"></a>

#### preservation-chance:fletching

**Raise the preservation cap.** Bear + Beaver: 80% → 85% ceiling.

**Inputs:** Compare the current chance with an over-cap input; extra headroom alone grants no chance.

**Output:** Crafting inputs and replenishment. **Code:** rates.ts:effectivePreservationRatio, effectiveDoublingMultiplier; current-skill-methods.ts:ordinaryActionBatch

<!-- evidence preservation-chance:fletching be98c53db76ecf78f14acfe8295d474fd04f64bf2645bdb18086fb9788494ee6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** Bear + Beaver/Fox are absent from the captured synergy effects. Isolate cap arithmetic, not an inferred unlock.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Current 0% chance, 80% cap. 80% cap: current chance 0%, hypothetical 100% chance 80%; 85% cap: current chance 0%, hypothetical 100% chance 85%; 90% cap: current chance 0%, hypothetical 100% chance 90%. Fletching: Arrow Shafts (Normal Logs) [skill:melvorD:Fletching:melvorF:Arrow_Shafts:melvorD:Normal_Logs:1x1; idle-safe]; 0.001h/batch; XP melvorD:Fletching 5; GP 0, output sales 0, GP cost 0; outputs melvorF:Arrow_Shafts 15, inputs melvorD:Normal_Logs 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Fletching direct Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, best Fletching: Diamond Bolts: 126,395.75 GP/h; Diamond Bolts; Resupply: Shop: Gem Gloves charges; Resupply: Mining: Iron (Gem Gloves); Iron; Equip Gem Gloves (500,000 GP per 2,000 charges); Resupply: Smithing: Iron Bar; Iron Bar; Resupply: Smithing: Headless Bolts; Headless Bolts; Resupply: Mining: Copper (Gem Gloves); Copper, ; 99: no current-stock step; 120: Restock Jadestone (melvorF:Jadestone): 1 more needed for Fletching: Jadestone Bolts.
  - **coverage:** Cap probes are hypothetical arithmetic, not a synergy unlock.

<a id="preservation-chance--herblore"></a>

#### preservation-chance:herblore

**Raise the preservation cap.** Bear + Fox and Township Herblore Preservation Scroll: +5 points each, 90% together.

**Inputs:** Compare the current chance with an over-cap input; extra headroom alone grants no chance.

**Output:** Crafting inputs and replenishment. **Code:** rates.ts:effectivePreservationRatio, effectiveDoublingMultiplier; current-skill-methods.ts:ordinaryActionBatch

<!-- evidence preservation-chance:herblore 8b52e549eaeb0b6a4c71321137f06a23dc84903dc1c8f03d1391b989b91039b1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** Bear + Beaver/Fox are absent from the captured synergy effects. Isolate cap arithmetic, not an inferred unlock.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}} [1]** ([state 85](./part-10.md#state-85); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99}}). Current 0% chance, 80% cap. 80% cap: current chance 0%, hypothetical 100% chance 80%; 85% cap: current chance 0%, hypothetical 100% chance 85%; 90% cap: current chance 0%, hypothetical 100% chance 90%. Herblore: Melee Accuracy Potion [skill:melvorD:Herblore:melvorF:Melee_Accuracy_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 8; GP 0, output sales 2, GP cost 0; outputs melvorF:Melee_Accuracy_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Bones 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Herblore direct none, best none, Missing supply data; 99: no current-stock step; 120: Restock Barrentoe Herb (melvorF:Barrentoe_Herb): 2 more needed for Herblore: Damage Reduction Potion.
  - **coverage:** Cap probes are hypothetical arithmetic, not a synergy unlock.

- **economy {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Consumable":"melvorF:Herblore_Preservation_Scroll"}} [2]** ([state 128](./part-10.md#state-128); economy; {"levels":{"Woodcutting":99,"Fishing":99,"Firemaking":99,"Cooking":99,"Mining":99,"Smithing":99,"Thieving":99,"Farming":99,"Fletching":99,"Crafting":99,"Runecrafting":99,"Herblore":99,"Agility":99,"Summoning":99,"Astrology":99,"Township":99},"gear":{"Consumable":"melvorF:Herblore_Preservation_Scroll"}}). Current 0% chance, 85% cap. 80% cap: current chance 0%, hypothetical 100% chance 80%; 85% cap: current chance 0%, hypothetical 100% chance 85%; 90% cap: current chance 0%, hypothetical 100% chance 90%. Herblore: Melee Accuracy Potion [skill:melvorD:Herblore:melvorF:Melee_Accuracy_Potion; idle-safe]; 0.001h/batch; XP melvorD:Herblore 8; GP 0, output sales 2, GP cost 0; outputs melvorF:Melee_Accuracy_Potion_I 1, inputs melvorD:Garum_Herb 1, melvorD:Bones 1
  - **Planner:** timed GP=complete, routes=complete; active Cooking: Whale: 171,409.781 GP/h; Whale; Resupply: Fishing: Raw Whale; Raw Whale; passive none; Herblore direct none, best none, Missing supply data; 99: no current-stock step; 120: Restock Barrentoe Herb (melvorF:Barrentoe_Herb): 2 more needed for Herblore: Damage Reduction Potion.
  - **coverage:** Cap probes are hypothetical arithmetic, not a synergy unlock.

### [Spreadsheets and Theorycrafting · revision 86971](https://wiki.melvoridle.com/index.php?title=Spreadsheets_and_Theorycrafting&oldid=86971)

[spreadsheets-and-theorycrafting](../strategies/spreadsheets-and-theorycrafting.md). Version not stated

<a id="spreadsheets-and-theorycrafting--bank-calculator"></a>

#### spreadsheets-and-theorycrafting:bank-calculator

**Choose a calculator.** The bank-cost sheet estimates cost from current to target slots.

**Inputs:** Basic advice does not specify a complete build; compare the checkpoint’s legal methods, not an optimized leveling order.

**Output:** Current checkpoint and visible timed/focused advice; separately measured fixed-state component alternatives and explicit setup limitations.. **Code:** computeBankSlotAdvice

**Not modeled:** External sheet was not opened. Local advice gives the next slot, not a validated multi-slot calculator.

- **fresh unchanged #1** ([state 1](./part-10.md#state-1); fresh). Bank 0/20, start 20, GP purchases 0, AP purchases 0, claimed tokens 0, modifier slots 0; Hardcore GP cap none, at cap false. Next GP slot available, 34 GP, 0.001 h; AP slot available, 5000000 AP. Shop: Extra Bank Slot (34 GP) (1 slots, 0.001 h); Shop (ItA): Extra Bank Slot (5.0M AP) (1 slots, unavailable h); Agility Pillar: Pillar of Generosity (+10 slots) (10 slots, unavailable h); Agility Elite Pillar: Elite Pillar of Endowment (+50 slots) (50 slots, unavailable h); Agility Abyssal Pillar: Sloth Obelisk (+50 slots) (50 slots, unavailable h).
  - **Planner:** Timed GP phase complete: Astrology: Deedree, 24600 GP/h; bank: Shop: Extra Bank Slot (34 GP). 
  - **coverage:** External sheet was not opened. Local advice gives the next slot, not a validated multi-slot calculator.

- **fresh {"purchases":{"Extra_Bank_Slot":117},"base":"fresh","mode":"Standard"} #2** ([state 52](./part-10.md#state-52); fresh; {"purchases":{"Extra_Bank_Slot":117},"base":"fresh","mode":"Standard"}). Bank 0/137, start 20, GP purchases 117, AP purchases 0, claimed tokens 0, modifier slots 0; Hardcore GP cap none, at cap false. Next GP slot available, 4837000 GP, 196.626 h; AP slot available, 5000000 AP. Shop: Extra Bank Slot (4.8M GP) (1 slots, 196.626 h); Shop (ItA): Extra Bank Slot (5.0M AP) (1 slots, unavailable h); Agility Pillar: Pillar of Generosity (+10 slots) (10 slots, unavailable h); Agility Elite Pillar: Elite Pillar of Endowment (+50 slots) (50 slots, unavailable h); Agility Abyssal Pillar: Sloth Obelisk (+50 slots) (50 slots, unavailable h).
  - **Planner:** Timed GP phase complete: Astrology: Deedree, 24600 GP/h; bank: Shop: Extra Bank Slot (4.8M GP). 
  - **coverage:** External sheet was not opened. Local advice gives the next slot, not a validated multi-slot calculator.

- **fresh {"purchases":{"Extra_Bank_Slot":118},"base":"fresh","mode":"Standard"} #3** ([state 53](./part-10.md#state-53); fresh; {"purchases":{"Extra_Bank_Slot":118},"base":"fresh","mode":"Standard"}). Bank 0/138, start 20, GP purchases 118, AP purchases 0, claimed tokens 0, modifier slots 0; Hardcore GP cap none, at cap false. Next GP slot available, 5000000 GP, 203.252 h; AP slot available, 5000000 AP. Shop: Extra Bank Slot (5.0M GP) (1 slots, 203.252 h); Shop (ItA): Extra Bank Slot (5.0M AP) (1 slots, unavailable h); Agility Pillar: Pillar of Generosity (+10 slots) (10 slots, unavailable h); Agility Elite Pillar: Elite Pillar of Endowment (+50 slots) (50 slots, unavailable h); Agility Abyssal Pillar: Sloth Obelisk (+50 slots) (50 slots, unavailable h).
  - **Planner:** Timed GP phase complete: Astrology: Deedree, 24600 GP/h; bank: Shop: Extra Bank Slot (5.0M GP). 
  - **coverage:** External sheet was not opened. Local advice gives the next slot, not a validated multi-slot calculator.

- **fresh {"hardcore":true,"purchases":{"Extra_Bank_Slot":87,"melvorItA:Extra_Bank_Slot":87},"base":"fresh","mode":"Hardcore"} #4** ([state 54](./part-10.md#state-54); fresh; {"hardcore":true,"purchases":{"Extra_Bank_Slot":87,"melvorItA:Extra_Bank_Slot":87},"base":"fresh","mode":"Hardcore"}). Bank 0/194, start 20, GP purchases 87, AP purchases 87, claimed tokens 0, modifier slots 0; Hardcore GP cap 88, at cap false. Next GP slot available, 1132469 GP, 46.035 h; AP slot available, 5000000 AP. Shop: Extra Bank Slot (1.1M GP) (1 slots, 46.035 h); Shop (ItA): Extra Bank Slot (5.0M AP) (1 slots, unavailable h); Agility Pillar: Pillar of Generosity (+10 slots) (10 slots, unavailable h); Agility Elite Pillar: Elite Pillar of Endowment (+50 slots) (50 slots, unavailable h); Agility Abyssal Pillar: Sloth Obelisk (+50 slots) (50 slots, unavailable h).
  - **Reconstruction loss:** melvorItA:Extra_Bank_Slot purchase count 87 not reconstructed Do not use this as a reproduction.
  - **Planner:** Timed GP phase complete: Astrology: Deedree, 24600 GP/h; bank: Shop: Extra Bank Slot (1.1M GP). 
  - **coverage:** Prepared state lost fields: melvorItA:Extra_Bank_Slot purchase count 87 not reconstructed.

- **fresh {"hardcore":true,"purchases":{"Extra_Bank_Slot":88,"melvorItA:Extra_Bank_Slot":88},"base":"fresh","mode":"Hardcore"} #5** ([state 55](./part-10.md#state-55); fresh; {"hardcore":true,"purchases":{"Extra_Bank_Slot":88,"melvorItA:Extra_Bank_Slot":88},"base":"fresh","mode":"Hardcore"}). Bank 0/196, start 20, GP purchases 88, AP purchases 88, claimed tokens 0, modifier slots 0; Hardcore GP cap 88, at cap true. Next GP slot unavailable, unavailable GP, unavailable h; AP slot unavailable, unavailable AP. Agility Pillar: Pillar of Generosity (+10 slots) (10 slots, unavailable h); Agility Elite Pillar: Elite Pillar of Endowment (+50 slots) (50 slots, unavailable h); Agility Abyssal Pillar: Sloth Obelisk (+50 slots) (50 slots, unavailable h); Astrology: Rosaniya rank 1/5 (+10 slots, 50 Golden Stardust) (10 slots, unavailable h); Archaeology Museum (10 donations · +1 slot) (1 slots, unavailable h).
  - **Reconstruction loss:** melvorItA:Extra_Bank_Slot purchase count 88 not reconstructed Do not use this as a reproduction.
  - **Planner:** Timed GP phase complete: Astrology: Deedree, 24600 GP/h; bank: No comparable bank-slot sources. 
  - **coverage:** Prepared state lost fields: melvorItA:Extra_Bank_Slot purchase count 88 not reconstructed.

- **fresh {"hardcore":true,"purchases":{"Extra_Bank_Slot":88,"melvorItA:Extra_Bank_Slot":88},"bank":{"Bank_Slot_Token":1},"base":"fresh","mode":"Hardcore"} #6** ([state 56](./part-10.md#state-56); fresh; {"hardcore":true,"purchases":{"Extra_Bank_Slot":88,"melvorItA:Extra_Bank_Slot":88},"bank":{"Bank_Slot_Token":1},"base":"fresh","mode":"Hardcore"}). Bank 1/196, start 20, GP purchases 88, AP purchases 88, claimed tokens 0, modifier slots 0; Hardcore GP cap 88, at cap true. Next GP slot unavailable, unavailable GP, unavailable h; AP slot unavailable, unavailable AP. Claim Bank Slot Tokens in bank (1x) (1 slots, 0 h); Agility Pillar: Pillar of Generosity (+10 slots) (10 slots, unavailable h); Agility Elite Pillar: Elite Pillar of Endowment (+50 slots) (50 slots, unavailable h); Agility Abyssal Pillar: Sloth Obelisk (+50 slots) (50 slots, unavailable h); Astrology: Rosaniya rank 1/5 (+10 slots, 50 Golden Stardust) (10 slots, unavailable h).
  - **Reconstruction loss:** melvorItA:Extra_Bank_Slot purchase count 88 not reconstructed Do not use this as a reproduction.
  - **Planner:** Timed GP phase complete: Astrology: Deedree, 24600 GP/h; bank: Claim Bank Slot Tokens in bank (1x). 
  - **coverage:** Prepared state lost fields: melvorItA:Extra_Bank_Slot purchase count 88 not reconstructed.

- **Excluded: Choose a calculator.** Other external sheets are unvalidated pointers, not published numeric or method claims; Chaos Mode is outside Standard/Hardcore.
- **Excluded: Use a sheet.** Copying and filling a Google Sheet are interface procedures.

### [Ancient Claw/Guide · revision 86214](https://wiki.melvoridle.com/index.php?title=Ancient_Claw/Guide&oldid=86214)

[ancient-claw-guide](../strategies/ancient-claw-guide.md). Version not stated

<a id="ancient-claw-guide--pegasus-route"></a>

#### ancient-claw-guide:pegasus-route

**Pegasus farm and one-off fragments.** 100 fragments for Ancient Claw, ~3,333 Pegasus kills at 3% without doubling; Hard Township Task exchanges 20 Ancient + 20 Dragon for 40 Ancient and Atlas High Lands grants 10 of each. Compare pre-Volcanic vs post-unlock; Hardcore Auto Eat III and Magical Ring.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence ancient-claw-guide:pegasus-route 80bb509cfb3b9c9eab0cb0b27af8f36b81b78f79f190d5d5cefbbb0defa71590 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Township task feasibility, single-use stock and Atlas discovery cannot be credited as repeatable Pegasus drops; full route order is not expressible.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: Selector omitted Magic Wand (Powerful), Miolite Shield, Fire Expert Wizard Bottoms, Fire Expert Wizard Boots, Slayer Wizard Hat (Strong), Slayer Wizard Robes (Strong) (requirements/slot conflicts); actual Paladin Gloves, Enchanted Cape, Amulet of Magic
  Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: Selector omitted Magic Wand (Powerful), Miolite Shield, Fire Expert Wizard Bottoms, Fire Expert Wizard Boots (requirements/slot conflicts); actual Paladin Gloves, Enchanted Cape, Amulet of Magic
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 60, equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply.  The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: eligibility unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-farm rate unavailable
  Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: eligibility unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-farm rate unavailable
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply.  The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="ancient-claw-guide--fire-wave"></a>

#### ancient-claw-guide:fire-wave

**Fire Wave Magic.** At ~60, 20% DR, Fire Wave with Strong Slayer takes ~30 h for 100 vs ~33 h without; Academia Arcanum.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence ancient-claw-guide:fire-wave 80bb509cfb3b9c9eab0cb0b27af8f36b81b78f79f190d5d5cefbbb0defa71590 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: Selector omitted Magic Wand (Powerful), Miolite Shield, Fire Expert Wizard Bottoms, Fire Expert Wizard Boots, Slayer Wizard Hat (Strong), Slayer Wizard Robes (Strong) (requirements/slot conflicts); actual Paladin Gloves, Enchanted Cape, Amulet of Magic
  Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: Selector omitted Magic Wand (Powerful), Miolite Shield, Fire Expert Wizard Bottoms, Fire Expert Wizard Boots (requirements/slot conflicts); actual Paladin Gloves, Enchanted Cape, Amulet of Magic
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 60, equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply.  The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: eligibility unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-farm rate unavailable
  Magic Wand (Powerful)+Miolite Shield+Fire Expert Wizard Bottoms [saved level/HP; guide level 60, HP level 60]: eligibility unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-farm rate unavailable
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply.  The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="ancient-claw-guide--rapier"></a>

#### ancient-claw-guide:rapier

**Sunset Rapier Melee.** At ~70, 28% DR, Strong Slayer ~24 h vs ~26 h without, Promotion or Glory, Dark Waters POI.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence ancient-claw-guide:rapier f34955f1dc898b1dacc01cb93e93d6eff1833b5f8146dc10d3ac986d41c1e550 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: Uncaptured/ambiguous gear: Amulet of Promotion
  Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: Uncaptured/ambiguous gear: Amulet of Promotion
  Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: Selector omitted Sunset Rapier, (G) Dragon Platelegs, (G) Dragon Boots, (G) Dragon Shield, Slayer Helmet (Strong), Slayer Platebody (Strong) (requirements/slot conflicts); actual Paladin Gloves, Fire Cape, Amulet of Glory
  Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: Selector omitted Sunset Rapier, (G) Dragon Platelegs, (G) Dragon Boots, (G) Dragon Shield (requirements/slot conflicts); actual Paladin Gloves, Fire Cape, Amulet of Glory
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 60, equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply.  The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: DarkWaters.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: Uncaptured/ambiguous gear: Amulet of Promotion
  Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: Uncaptured/ambiguous gear: Amulet of Promotion
  Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: eligibility unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-farm rate unavailable
  Sunset Rapier+(G) Dragon Platelegs+(G) Dragon Boots [saved level/HP; guide level 70, HP level 70]: eligibility unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-farm rate unavailable
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply.  The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: DarkWaters.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="ancient-claw-guide--slicing-winds"></a>

#### ancient-claw-guide:slicing-winds

**Slicing Winds Magic.** Magic 72 minimum per guide; ~75, 17% DR. Magic 93 or boosts to reach 20,000 accuracy. Staff 5.8/7.1 and wand 6.5/8 fragments/h without/with Dragon. Staff saves runes at a food cost; Book of Eli saves little time for more runes.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence ancient-claw-guide:slicing-winds c8b2d02f0a296eced72def22766380deb49373083b725728be2412ee70c5d796 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Mystic Air Staff+Elder Crown+Air Expert Wizard Robes [saved level/HP; guide level 72, HP level 72]: Selector omitted Mystic Air Staff, Air Expert Wizard Robes, Air Expert Wizard Bottoms, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Elementalist Gloves, Skull Cape, Elite Amulet of Magic, Monster Hunter Scroll
  Magic Wand (Powerful)+Miolite Shield+Elder Crown [saved level/HP; guide level 72, HP level 72]: Selector omitted Magic Wand (Powerful), Miolite Shield, Air Expert Wizard Robes, Air Expert Wizard Bottoms, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Elementalist Gloves, Skull Cape, Elite Amulet of Magic, Monster Hunter Scroll
  Magic Wand (Powerful)+Book of Eli+Elder Crown [saved level/HP; guide level 72, HP level 72]: Selector omitted Magic Wand (Powerful), Book of Eli, Air Expert Wizard Robes, Air Expert Wizard Bottoms, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Elementalist Gloves, Skull Cape, Elite Amulet of Magic, Monster Hunter Scroll
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 60, equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Mystic Air Staff+Elder Crown+Air Expert Wizard Robes [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Miolite Shield+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Book of Eli+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Magic 71 at combat checkpoint** ([state 129](./part-10.md#state-129); combat; Set Magic XP one point above the level 71 threshold; all other combat-checkpoint state is unchanged.). Mystic Air Staff+Elder Crown+Air Expert Wizard Robes [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Miolite Shield+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Book of Eli+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Magic 72 at combat checkpoint** ([state 130](./part-10.md#state-130); combat; Set Magic XP one point above the level 72 threshold; all other combat-checkpoint state is unchanged.). Mystic Air Staff+Elder Crown+Air Expert Wizard Robes [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Miolite Shield+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Book of Eli+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Magic 92 at combat checkpoint** ([state 131](./part-10.md#state-131); combat; Set Magic XP one point above the level 92 threshold; all other combat-checkpoint state is unchanged.). Mystic Air Staff+Elder Crown+Air Expert Wizard Robes [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Miolite Shield+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Book of Eli+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Magic 93 at combat checkpoint** ([state 132](./part-10.md#state-132); combat; Set Magic XP one point above the level 93 threshold; all other combat-checkpoint state is unchanged.). Mystic Air Staff+Elder Crown+Air Expert Wizard Robes [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Miolite Shield+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Magic Wand (Powerful)+Book of Eli+Elder Crown [saved level/HP; guide level 72, HP level 72]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

<a id="ancient-claw-guide--glacia"></a>

#### ancient-claw-guide:glacia

**Glacia Magic.** After Air via Rapier, ~85, 46% DR: Cloudburst/Glacia ~5.5 h. Dragon + Witch reported +1 kill/h and −20 min; unclear baseline.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence ancient-claw-guide:glacia 21ee6b7662eac1a154f1c871e8b53dcb1e2ea50465183e512daa574c365ee17f -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No paired Dragon + Witch in the supplied selector; isolate Witch alone. No prescribed Rapier-first dungeon-to-gear transition.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 85, HP level 85]: Selector omitted Cloudburst Staff, Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves (requirements/slot conflicts); actual Infernal Cape, Elite Amulet of Magic, Magic Hinder Scroll
  Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 85, HP level 85, Witch only]: Selector omitted Cloudburst Staff, Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves (requirements/slot conflicts); actual Infernal Cape, Elite Amulet of Magic, Magic Hinder Scroll
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual captured access: Slayer 60, equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No paired Dragon + Witch in the supplied selector; isolate Witch alone. No prescribed Rapier-first dungeon-to-gear transition. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 85, HP level 85]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  Cloudburst Staff+Glacia God Helmet+Glacia God Platebody [saved level/HP; guide level 85, HP level 85, Witch only]: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.
  - **Planner:** Ancient Claw Fragment: monster:melvorF:Pegasus, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual captured access: equip melvorF:Magical_Ring or Slayer bypass. Rates do not establish ownership or supply. No paired Dragon + Witch in the supplied selector; isolate Witch alone. No prescribed Rapier-first dungeon-to-gear transition. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Named POIs not applied: AcademiaArcanum.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.

### [Fury of the Elemental Zodiacs/Guide · revision 86021](https://wiki.melvoridle.com/index.php?title=Fury_of_the_Elemental_Zodiacs/Guide&oldid=86021)

[fury-of-the-elemental-zodiacs-guide](../strategies/fury-of-the-elemental-zodiacs-guide.md). Version not stated

<a id="fury-of-the-elemental-zodiacs-guide--farm-selection"></a>

#### fury-of-the-elemental-zodiacs-guide:farm-selection

**Comparing farms and using Cartography one-offs.** Compare drops/h and consumables, not only chance or HP. Atlas Cavern of Riches awards one each elite Strength/Ranged/Magic; Shimmering Oasis 20 each Glory/Accuracy. Dungeon and Barrier access/safety are separate.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:farm-selection 659eaba5e2097568111f5171c7b06c5cd3cbd79576d76c34d034322daa184664 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Atlas exploration rewards are one-off, not captured Base Game routes; source does not give a combat setup.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Mummy: guide 2121 kills at 9.43%; captured 9.4340% × 1; no current-save combat candidate
  MoistMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  - **Planner:** Amulet of Strength: monster:melvorD:MoistMonster, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. 122 Small Lockboxes at 29.85%, ~493 Castle Ruins excavations  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Mummy: guide 2121 kills at 9.43%; captured 9.4340% × 1; no current-save combat candidate
  MoistMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  - **Planner:** Amulet of Strength: monster:melvorD:MoistMonster, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. 122 Small Lockboxes at 29.85%, ~493 Castle Ruins excavations  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--strength"></a>

#### fury-of-the-elemental-zodiacs-guide:strength

**Amulet of Strength farming.** For 200 amulets: Mummy ~2121 at 9.43%; MoistMonster ~17544 at 1.14%. 

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:strength 659eaba5e2097568111f5171c7b06c5cd3cbd79576d76c34d034322daa184664 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. 122 Small Lockboxes at 29.85%, ~493 Castle Ruins excavations

- **Economy control** ([state 2](./part-10.md#state-2); economy). Mummy: guide 2121 kills at 9.43%; captured 9.4340% × 1; no current-save combat candidate
  MoistMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  - **Planner:** Amulet of Strength: monster:melvorD:MoistMonster, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. 122 Small Lockboxes at 29.85%, ~493 Castle Ruins excavations  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Mummy: guide 2121 kills at 9.43%; captured 9.4340% × 1; no current-save combat candidate
  MoistMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  - **Planner:** Amulet of Strength: monster:melvorD:MoistMonster, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. 122 Small Lockboxes at 29.85%, ~493 Castle Ruins excavations  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--ranged"></a>

#### fury-of-the-elemental-zodiacs-guide:ranged

**Amulet of Ranged farming.** For 200 amulets: Bandit ~13158 at 1.52%; Spider_Forest ~21978 at 0.91%. 

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:ranged 9216bdb56dc9bd981c53da63f41800baf37e8919ec8a3a4988ef49355b9e6899 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. Poison Bloater ~340 at 29.41% (3,500 HP + 1,750 Barrier), or 488 boxes at 7.463% / 1,971 excavations

- **Economy control** ([state 2](./part-10.md#state-2); economy). Bandit: guide 13158 kills at 1.52%; captured 1.5152% × 1; no current-save combat candidate
  Spider_Forest: guide 21978 clears at 0.91%; captured 0.9091% × 1; no current-save combat candidate
  - **Planner:** Amulet of Ranged: monster:melvorD:Bandit, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. Poison Bloater ~340 at 29.41% (3,500 HP + 1,750 Barrier), or 488 boxes at 7.463% / 1,971 excavations  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Bandit: guide 13158 kills at 1.52%; captured 1.5152% × 1; no current-save combat candidate
  Spider_Forest: guide 21978 clears at 0.91%; captured 0.9091% × 1; no current-save combat candidate
  - **Planner:** Amulet of Ranged: monster:melvorD:Bandit, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. Poison Bloater ~340 at 29.41% (3,500 HP + 1,750 Barrier), or 488 boxes at 7.463% / 1,971 excavations  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--magic"></a>

#### fury-of-the-elemental-zodiacs-guide:magic

**Amulet of Magic farming.** For 200 amulets: MasterWizard ~6006 at 3.33%. 

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:magic 6ae1e99671f7c68cc3d9e43b730ffda13742d605e2fecfb8bbe307de9803aaaa -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. Cult Member / Illusive Roots: 19.23% each, ~520 / 347 kills (3.04M / 2.98M damage vs 3.60M); unexplained quantity difference

- **Economy control** ([state 2](./part-10.md#state-2); economy). MasterWizard: guide 6006 kills at 3.33%; captured 3.3333% × 1; no current-save combat candidate
  - **Planner:** Amulet of Magic: monster:melvorD:MasterWizard, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. Cult Member / Illusive Roots: 19.23% each, ~520 / 347 kills (3.04M / 2.98M damage vs 3.60M); unexplained quantity difference  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). MasterWizard: guide 6006 kills at 3.33%; captured 3.3333% × 1; no current-save combat candidate
  - **Planner:** Amulet of Magic: monster:melvorD:MasterWizard, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. Cult Member / Illusive Roots: 19.23% each, ~520 / 347 kills (3.04M / 2.98M damage vs 3.60M); unexplained quantity difference  Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--accuracy"></a>

#### fury-of-the-elemental-zodiacs-guide:accuracy

**Amulet of Accuracy farming.** For 200 amulets: BountyHunter ~461 at 43.38%; SweatyMonster ~17544 at 1.14%. 3.15M vs 4.91M guide damage.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:accuracy 52201c162d52c8a75d7ad16aa511b35a2593dd2366a60178afad8500892b5c77 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. 82 boxes at 44.78% / 329 excavations

- **Economy control** ([state 2](./part-10.md#state-2); economy). BountyHunter: guide 461 kills at 43.38%; captured 43.3839% × 1; no current-save combat candidate
  SweatyMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  - **Planner:** Amulet of Accuracy: monster:melvorD:SweatyMonster, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. 82 boxes at 44.78% / 329 excavations 3.15M vs 4.91M guide damage. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). BountyHunter: guide 461 kills at 43.38%; captured 43.3839% × 1; no current-save combat candidate
  SweatyMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  - **Planner:** Amulet of Accuracy: monster:melvorD:SweatyMonster, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. 82 boxes at 44.78% / 329 excavations 3.15M vs 4.91M guide damage. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--defence"></a>

#### fury-of-the-elemental-zodiacs-guide:defence

**Amulet of Defence farming.** For 200 amulets: BountyHunter ~461 at 43.38%; PurpleGooMonster ~5797 at 3.45%; WetMonster ~17544 at 1.14%; Undead_Graveyard ~1053 at 0.19%. 3.15M / 3.13M / 5.26M / 6.52M damage; graveyard odds and clears do not reconcile for singles.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:defence c8695f7107894dc663bcc5831a4bcc94ee6ff72bf0dc9c3be5984c5d7f285e91 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. 244 boxes at 14.93% / 986 excavations

- **Economy control** ([state 2](./part-10.md#state-2); economy). BountyHunter: guide 461 kills at 43.38%; captured 43.3839% × 1; no current-save combat candidate
  PurpleGooMonster: guide 5797 kills at 3.45%; captured 3.4483% × 1; no current-save combat candidate
  WetMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  Undead_Graveyard: guide 1053 clears at 0.19%; captured no matching source; no current-save combat candidate
  - **Planner:** Amulet of Defence: monster:melvorD:WetMonster, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. 244 boxes at 14.93% / 986 excavations 3.15M / 3.13M / 5.26M / 6.52M damage; graveyard odds and clears do not reconcile for singles. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). BountyHunter: guide 461 kills at 43.38%; captured 43.3839% × 1; no current-save combat candidate
  PurpleGooMonster: guide 5797 kills at 3.45%; captured 3.4483% × 1; no current-save combat candidate
  WetMonster: guide 17544 kills at 1.14%; captured 1.1364% × 1; no current-save combat candidate
  Undead_Graveyard: guide 1053 clears at 0.19%; captured no matching source; no current-save combat candidate
  - **Planner:** Amulet of Defence: monster:melvorD:WetMonster, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. 244 boxes at 14.93% / 986 excavations 3.15M / 3.13M / 5.26M / 6.52M damage; graveyard odds and clears do not reconcile for singles. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--glory"></a>

#### fury-of-the-elemental-zodiacs-guide:glory

**Amulet of Glory farming.** For 200 amulets: ScatteredGooMonster ~10000 at 2%; BountyHunter ~1843 at 10.85%; RuneKnight ~32258 at 0.62%. Guide damage favors Goo, 7.60M vs 12.58M / 27.16M.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:glory 46eff845c25ad84d52993ccf1fc335d2aa13bb0e2b2103eb2d33bad109c72440 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. 2,437 boxes at 1.493% / 9,853 excavations

- **Economy control** ([state 2](./part-10.md#state-2); economy). ScatteredGooMonster: guide 10000 kills at 2%; captured 2.0000% × 1; no current-save combat candidate
  BountyHunter: guide 1843 kills at 10.85%; captured 10.8460% × 1; no current-save combat candidate
  RuneKnight: guide 32258 kills at 0.62%; captured 0.6250% × 1; no current-save combat candidate
  - **Planner:** Amulet of Glory: monster:melvorD:RuneKnight, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve. 2,437 boxes at 1.493% / 9,853 excavations Guide damage favors Goo, 7.60M vs 12.58M / 27.16M. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). ScatteredGooMonster: guide 10000 kills at 2%; captured 2.0000% × 1; no current-save combat candidate
  BountyHunter: guide 1843 kills at 10.85%; captured 10.8460% × 1; no current-save combat candidate
  RuneKnight: guide 32258 kills at 0.62%; captured 0.6250% × 1; no current-save combat candidate
  - **Planner:** Amulet of Glory: monster:melvorD:RuneKnight, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve. 2,437 boxes at 1.493% / 9,853 excavations Guide damage favors Goo, 7.60M vs 12.58M / 27.16M. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--fury"></a>

#### fury-of-the-elemental-zodiacs-guide:fury

**Amulet of Fury farming.** For 10 amulets: Volcanic_Cave ~901 at 1.11%; SeethingHornedElite ~6250 at 0.16%; Leech ~319160 at 0.0031%. 11.86M vs 13.16M vs 63.83M damage.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:fury 5fb0de042604eec6f9c61ccf9db78d7ea6db2da39d55006fccb58770c3168a66 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. 

- **Economy control** ([state 2](./part-10.md#state-2); economy). Volcanic_Cave: guide 901 clears at 1.11%; captured 1.1065% × 1; no current-save combat candidate
  SeethingHornedElite: guide 6250 kills at 0.16%; captured 0.1576% × 1; no current-save combat candidate
  Leech: guide 319160 kills at 0.0031%; captured 0.3165% × 1; no current-save combat candidate
  - **Planner:** Amulet of Fury: monster:melvorF:SeethingHornedElite, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve.  11.86M vs 13.16M vs 63.83M damage. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Volcanic_Cave: guide 901 clears at 1.11%; captured 1.1065% × 1; no current-save combat candidate
  SeethingHornedElite: guide 6250 kills at 0.16%; captured 0.1576% × 1; no current-save combat candidate
  Leech: guide 319160 kills at 0.0031%; captured 0.3165% × 1; no current-save combat candidate
  - **Planner:** Amulet of Fury: monster:melvorF:SeethingHornedElite, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve.  11.86M vs 13.16M vs 63.83M damage. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

<a id="fury-of-the-elemental-zodiacs-guide--torture"></a>

#### fury-of-the-elemental-zodiacs-guide:torture

**Amulet of Torture farming.** For 10 amulets: FierceDevil ~10000 at 0.1%; Deep_Sea_Ship ~2564 at 0.39%. 8.63M vs 22.82M damage: fewer clears need not save time.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve

<!-- evidence fury-of-the-elemental-zodiacs-guide:torture 68a2c491e56beb37a7987c111dbcc6f488bf872d095a8136d7d70e69f435cf8f -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Atlas excavation/Barrier methods. 

- **Economy control** ([state 2](./part-10.md#state-2); economy). FierceDevil: guide 10000 kills at 0.1%; captured 0.0999% × 1; no current-save combat candidate
  Deep_Sea_Ship: guide 2564 clears at 0.39%; captured 0.3900% × 1; no current-save combat candidate
  - **Planner:** Amulet of Torture: monster:melvorF:FierceDevil, 0.02 h average; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - No direct method to resolve.  8.63M vs 22.82M damage: fewer clears need not save time. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

- **Combat control** ([state 9](./part-10.md#state-9); combat). FierceDevil: guide 10000 kills at 0.1%; captured 0.0999% × 1; no current-save combat candidate
  Deep_Sea_Ship: guide 2564 clears at 0.39%; captured 0.3900% × 1; no current-save combat candidate
  - **Planner:** Amulet of Torture: monster:melvorF:FierceDevil, 0.02 h average; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - No direct method to resolve.  8.63M vs 22.82M damage: fewer clears need not save time. Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.
  - **coverage:** Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.

### [EXalted Ornament of Destruction, Illusion, Umbra & Sorcery/Guide · revision 86396](https://wiki.melvoridle.com/index.php?title=EXalted_Ornament_of_Destruction,_Illusion,_Umbra_%26_Sorcery/Guide&oldid=86396)

[exalted-ornament-of-destruction-illusion-umbra-sorcery-guide](../strategies/exalted-ornament-of-destruction-illusion-umbra-sorcery-guide.md). Version not stated

<a id="exalted-ornament-of-destruction-illusion-umbra-sorcery-guide--farm-selection"></a>

#### exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:farm-selection

**Comparing Abyssal component farms.** Compare amulets/h and upkeep; claimed 3 s → 0.8 s respawn with unspecified unlocks, not a safety or time guarantee.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:farm-selection e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The Into the Abyss enemies, amulets, respawn gear and correlated doubling are absent from the Base Game combat catalog.

<a id="exalted-ornament-of-destruction-illusion-umbra-sorcery-guide--power"></a>

#### exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:power

**Amulet of Power ×1,000.** Tangled Thorns 200k at 0.50%, 4.95B damage, 8.5/h only with one-hit knives and 0.8s respawn; Mantis ~102k/15.75B and Boneguard ~51k/97.53B.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:power e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Abyssal monster, combat loadout, loot and resistance are not captured; total damage is not an elapsed-time estimate.

<a id="exalted-ornament-of-destruction-illusion-umbra-sorcery-guide--distance"></a>

#### exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:distance

**Amulet of Distance ×1,000.** Bonearcher ~9k / 14.97B, Tangled Serpent ~200k / 6.20B, Sprayer ~102k / 20.66B.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:distance e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Abyssal monster, combat loadout, loot and resistance are not captured; total damage is not an elapsed-time estimate.

<a id="exalted-ornament-of-destruction-illusion-umbra-sorcery-guide--enchantment"></a>

#### exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:enchantment

**Amulet of Enchantment ×1,000.** Bonemage ~11k / 19.96B, Thornbeast ~200k / 7.70B, Moth ~102k / 18.09B.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:enchantment e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Abyssal monster, combat loadout, loot and resistance are not captured; total damage is not an elapsed-time estimate.

<a id="exalted-ornament-of-destruction-illusion-umbra-sorcery-guide--precision"></a>

#### exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:precision

**Amulet of Precision ×1,000.** Fractured Manticore ~30k / 32.87B, Wailing Shade ~101k / 63.71B, Shadow Trickster ~200k / 72.51B.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:precision e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Abyssal monster, combat loadout, loot and resistance are not captured; total damage is not an elapsed-time estimate.

<a id="exalted-ornament-of-destruction-illusion-umbra-sorcery-guide--corruption"></a>

#### exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:corruption

**Amulet of Corruption ×1,000.** Catacomb Terror ~5k / 10.81B, Tangled Weaver ~200k / 10.35B, Petrifying Basilisk ~102k / 86.08B.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence exalted-ornament-of-destruction-illusion-umbra-sorcery-guide:corruption e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Abyssal monster, combat loadout, loot and resistance are not captured; total damage is not an elapsed-time estimate.

### [Golden Golbin · revision 85595](https://wiki.melvoridle.com/index.php?title=Golden_Golbin&oldid=85595)

[golden-golbin](../strategies/golden-golbin.md). Marked up to date for v1.3.1

<a id="golden-golbin--kill-unlock"></a>

#### golden-golbin:kill-unlock

**Kill-count unlock — Village and Raid.** 42,069 ordinary Golbins; Raid kills count, but reaching threshold in Raid requires one more Village kill. Ranged Golbins do not count.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; pets-sim.ts: simulateCombatPets / createPetFarmJob

<!-- evidence golden-golbin:kill-unlock 2bbcdbf2a872c0f9c0aecdd48e4ce0c12f4f6d873b9335debe6ef60feb18bb60 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** Raid attribution and the post-Raid Village trigger are not represented by the ordinary monster counter.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Catalog threshold 42069, saved Village kill counter 0, remaining 42069. No current-save Village method.
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average; Golden Golbin baseline unavailable: Raid kill progress and the post-Raid Village trigger are not captured..
  - Guide projects 1,000 kills/h and 42 h 4 min 8 s; this is not a universal rate. Raid Golbin credits and the additional Village kill after a Raid threshold are not reconstructed by the ordinary monster kill counter; do not infer completion from that counter alone. Modifiers listed for Full, TotH, AoD and ItA conflict in slots and may reduce DR/Auto Eat; no simultaneous build was specified.
  - **evidence:** Resolve Raid kills and the trigger using an authoritative raid-progress representation; retain the deterministic threshold separately from stochastic pet rolls.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Catalog threshold 42069, saved Village kill counter 0, remaining 42069. No current-save Village method.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average; Golden Golbin baseline unavailable: Raid kill progress and the post-Raid Village trigger are not captured..
  - Guide projects 1,000 kills/h and 42 h 4 min 8 s; this is not a universal rate. Raid Golbin credits and the additional Village kill after a Raid threshold are not reconstructed by the ordinary monster kill counter; do not infer completion from that counter alone. Modifiers listed for Full, TotH, AoD and ItA conflict in slots and may reduce DR/Auto Eat; no simultaneous build was specified.
  - **evidence:** Resolve Raid kills and the trigger using an authoritative raid-progress representation; retain the deterministic threshold separately from stochastic pet rolls.

<a id="golden-golbin--fast-village"></a>

#### golden-golbin:fast-village

**Fast Village kills — attack interval and respawn stacking.** Ancient Throwing Knives, Rapid, Throwing Power Gloves, Hunter Scroll; stack available attack interval and respawn modifiers. Source example 1,000 kills/h → 1 d 18 h 4 min 8 s; modifiers include mutually exclusive slots and modes.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; pets-sim.ts: simulateCombatPets / createPetFarmJob

<!-- evidence golden-golbin:fast-village 2bbcdbf2a872c0f9c0aecdd48e4ce0c12f4f6d873b9335debe6ef60feb18bb60 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** No single complete legal modifier combination, expansion gear or level was specified.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Catalog threshold 42069, saved Village kill counter 0, remaining 42069. No current-save Village method.
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average; Golden Golbin baseline unavailable: Raid kill progress and the post-Raid Village trigger are not captured..
  - Guide projects 1,000 kills/h and 42 h 4 min 8 s; this is not a universal rate. Raid Golbin credits and the additional Village kill after a Raid threshold are not reconstructed by the ordinary monster kill counter; do not infer completion from that counter alone. Modifiers listed for Full, TotH, AoD and ItA conflict in slots and may reduce DR/Auto Eat; no simultaneous build was specified.
  - **evidence:** Resolve Raid kills and the trigger using an authoritative raid-progress representation; retain the deterministic threshold separately from stochastic pet rolls.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Catalog threshold 42069, saved Village kill counter 0, remaining 42069. No current-save Village method.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average; Golden Golbin baseline unavailable: Raid kill progress and the post-Raid Village trigger are not captured..
  - Guide projects 1,000 kills/h and 42 h 4 min 8 s; this is not a universal rate. Raid Golbin credits and the additional Village kill after a Raid threshold are not reconstructed by the ordinary monster kill counter; do not infer completion from that counter alone. Modifiers listed for Full, TotH, AoD and ItA conflict in slots and may reduce DR/Auto Eat; no simultaneous build was specified.
  - **evidence:** Resolve Raid kills and the trigger using an authoritative raid-progress representation; retain the deterministic threshold separately from stochastic pet rolls.

### [Pets/Guide · revision 85779](https://wiki.melvoridle.com/index.php?title=Pets/Guide&oldid=85779)

[pets-guide](../strategies/pets-guide.md). Version not stated; marked for Throne of the Herald and Atlas of Discovery

<a id="pets-guide--melee"></a>

#### pets-guide:melee

**Melee — Legaran Wurm.** Keep the Wurm alive (zero kills); favor accuracy over damage with Water Sceptre, Pure Crystal Defender, Torment, Divine Precision + Chivalry, Melee Accuracy IV, Occultist + Minotaur, Dark Waters.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; pets-sim.ts: simulateCombatPets / createPetFarmJob

<!-- evidence pets-guide:melee 46371ac8b9ed55b428522f1f1e9470b02780b59a3310d7b28ebbb5d73bff8eda -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** Guide setup uses expansion gear/prayers, a pair of familiars, exact Agility and an endless combat objective missing from the current Base Game method graph.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Water Sceptre+Pure Crystal Defender+Vorloran Protector Helmet [saved level/HP; guide level unstated, HP level unstated, Attack]: Uncaptured/ambiguous gear: Water Sceptre, Pure Crystal Defender, Vorloran Protector Helmet, Slayer Platebody (Mythical), Perfect Sight Legs, Heavy Boots, Bulky Gloves, Superior Attack Skillcape, Accuracy Gem
  Water Sceptre+Pure Crystal Defender+Vorloran Protector Helmet [saved level/HP; guide level unstated, HP level unstated, Strength]: Uncaptured/ambiguous gear: Water Sceptre, Pure Crystal Defender, Vorloran Protector Helmet, Slayer Platebody (Mythical), Perfect Sight Legs, Heavy Boots, Bulky Gloves, Superior Attack Skillcape, Accuracy Gem
  Water Sceptre+Pure Crystal Defender+Vorloran Protector Helmet [saved level/HP; guide level unstated, HP level unstated, Defence]: Uncaptured/ambiguous gear: Water Sceptre, Pure Crystal Defender, Vorloran Protector Helmet, Slayer Platebody (Mythical), Perfect Sight Legs, Heavy Boots, Bulky Gloves, Superior Attack Skillcape, Accuracy Gem
  Attack: Bruce not unlocked; no current method with eligible rolls
  Strength: Lil Ron not unlocked; no current method with eligible rolls
  Defence: Leonardo not unlocked; no current method with eligible rolls
  Hitpoints: Finn, the Cat not unlocked; no current method with eligible rolls
  Prayer: Monk-ey not unlocked; no current method with eligible rolls
  Slayer: Asura not unlocked; no current method with eligible rolls
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety. Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Water Sceptre+Pure Crystal Defender+Vorloran Protector Helmet [saved level/HP; guide level unstated, HP level unstated, Attack]: Uncaptured/ambiguous gear: Water Sceptre, Pure Crystal Defender, Vorloran Protector Helmet, Slayer Platebody (Mythical), Perfect Sight Legs, Heavy Boots, Bulky Gloves, Superior Attack Skillcape, Accuracy Gem
  Water Sceptre+Pure Crystal Defender+Vorloran Protector Helmet [saved level/HP; guide level unstated, HP level unstated, Strength]: Uncaptured/ambiguous gear: Water Sceptre, Pure Crystal Defender, Vorloran Protector Helmet, Slayer Platebody (Mythical), Perfect Sight Legs, Heavy Boots, Bulky Gloves, Superior Attack Skillcape, Accuracy Gem
  Water Sceptre+Pure Crystal Defender+Vorloran Protector Helmet [saved level/HP; guide level unstated, HP level unstated, Defence]: Uncaptured/ambiguous gear: Water Sceptre, Pure Crystal Defender, Vorloran Protector Helmet, Slayer Platebody (Mythical), Perfect Sight Legs, Heavy Boots, Bulky Gloves, Superior Attack Skillcape, Accuracy Gem
  Attack: Bruce not unlocked; no current method with eligible rolls
  Strength: Lil Ron not unlocked; no current method with eligible rolls
  Defence: Leonardo not unlocked; no current method with eligible rolls
  Hitpoints: Finn, the Cat not unlocked; no current method with eligible rolls
  Prayer: Monk-ey not unlocked; no current method with eligible rolls
  Slayer: Asura not unlocked; no current method with eligible rolls
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety. Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.

<a id="pets-guide--ranged"></a>

#### pets-guide:ranged

**Ranged — Cursed Lich.** Longrange with Torrential Blast/Topaz, Divine Precision + Grace, Assistance IV, Occultist + Centaur, Dark Waters: ~1.3 kills/h.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; pets-sim.ts: simulateCombatPets / createPetFarmJob

<!-- evidence pets-guide:ranged 201fc0a5698e986ca7342b973d2d0d7414bee60f8443f7286f9f7d1b808be696 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** Guide setup uses expansion gear/prayers, a pair of familiars, exact Agility and an endless combat objective missing from the current Base Game method graph.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Torrential Blast Crossbow+Topaz Bolts+Leviathan Shield [saved level/HP; guide level unstated, HP level unstated]: Uncaptured/ambiguous gear: Torrential Blast Crossbow, Leviathan Shield, Bundled Protection Body, Perfect Sight Legs, Heavy Boots, Bulky Gloves, Accuracy Gem
  Ranged: Marahute not unlocked; no current method with eligible rolls
  Hitpoints: Finn, the Cat not unlocked; no current method with eligible rolls
  Prayer: Monk-ey not unlocked; no current method with eligible rolls
  Slayer: Asura not unlocked; no current method with eligible rolls
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety. Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Torrential Blast Crossbow+Topaz Bolts+Leviathan Shield [saved level/HP; guide level unstated, HP level unstated]: Uncaptured/ambiguous gear: Torrential Blast Crossbow, Leviathan Shield, Bundled Protection Body, Perfect Sight Legs, Heavy Boots, Bulky Gloves, Accuracy Gem
  Ranged: Marahute not unlocked; no current method with eligible rolls
  Hitpoints: Finn, the Cat not unlocked; no current method with eligible rolls
  Prayer: Monk-ey not unlocked; no current method with eligible rolls
  Slayer: Asura not unlocked; no current method with eligible rolls
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety. Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.

<a id="pets-guide--magic"></a>

#### pets-guide:magic

**Magic — Spiked Red Claw.** Defensive Wind Strike, no POI, zero kills. DR IV trades charges for 80 → 10 Static Jellyfish/h.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; pets-sim.ts: simulateCombatPets / createPetFarmJob

<!-- evidence pets-guide:magic 3e94b5b59082b0c59f01542051891d4a339a693c793d9c546dfccf04aef7192b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** skill-and-mastery-formulas.md

**Not modeled:** Guide setup uses expansion gear/prayers, a pair of familiars, exact Agility and an endless combat objective missing from the current Base Game method graph.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Water Pulse Staff+Vorloran Protector Helmet+Vorloran Protector Platebody [saved level/HP; guide level unstated, HP level unstated]: Uncaptured/ambiguous gear: Water Pulse Staff, Vorloran Protector Helmet, Vorloran Protector Platebody, Vorloran Protector Platelegs, Heavy Boots, Bulky Gloves, Palladium Runestone Ring
  Water Pulse Staff+Vorloran Protector Helmet+Vorloran Protector Platebody [saved level/HP; guide level unstated, HP level unstated, DR]: Uncaptured/ambiguous gear: Water Pulse Staff, Vorloran Protector Helmet, Vorloran Protector Platebody, Vorloran Protector Platelegs, Heavy Boots, Bulky Gloves, Palladium Runestone Ring
  Magic: Salem not unlocked; no current method with eligible rolls
  Defence: Leonardo not unlocked; no current method with eligible rolls
  Hitpoints: Finn, the Cat not unlocked; no current method with eligible rolls
  Prayer: Monk-ey not unlocked; no current method with eligible rolls
  Slayer: Asura not unlocked; no current method with eligible rolls
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety. Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Water Pulse Staff+Vorloran Protector Helmet+Vorloran Protector Platebody [saved level/HP; guide level unstated, HP level unstated]: Uncaptured/ambiguous gear: Water Pulse Staff, Vorloran Protector Helmet, Vorloran Protector Platebody, Vorloran Protector Platelegs, Heavy Boots, Bulky Gloves, Palladium Runestone Ring
  Water Pulse Staff+Vorloran Protector Helmet+Vorloran Protector Platebody [saved level/HP; guide level unstated, HP level unstated, DR]: Uncaptured/ambiguous gear: Water Pulse Staff, Vorloran Protector Helmet, Vorloran Protector Platebody, Vorloran Protector Platelegs, Heavy Boots, Bulky Gloves, Palladium Runestone Ring
  Magic: Salem not unlocked; no current method with eligible rolls
  Defence: Leonardo not unlocked; no current method with eligible rolls
  Hitpoints: Finn, the Cat not unlocked; no current method with eligible rolls
  Prayer: Monk-ey not unlocked; no current method with eligible rolls
  Slayer: Asura not unlocked; no current method with eligible rolls
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.
  - **coverage:** Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety. Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.

<a id="pets-guide--shared-agility"></a>

#### pets-guide:shared-agility

**Shared Agility choices by setup.** Cargo Net, Monkey Bars, Tree Hop, Runic Trail, Cave Maze, Lava Waterfall Dodge; Melee/Ranged add Frozen Maze, Cave Waters, Pillar of Generosity, Elite Pillar of Expertise. Accuracy and low damage can matter more than kills.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence pets-guide:shared-agility e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Complete shared course includes expansion obstacles and unspecified source state; the guide leaves familiar-slot placement unresolved. Individual choices cannot be asserted as one equipable state without a verified save reconstruction.

### [Attack/Training · revision 87223](https://wiki.melvoridle.com/index.php?title=Attack/Training&oldid=87223)

[attack-training](../strategies/attack-training.md). Version not stated

<a id="attack-training--1-5"></a>

#### attack-training:1-5

**Leveling: Attack 1-5.** Attack 1-5: AE 1/2/3 Cow 5300 XP/h in 4.5m; 4240/3260/2580 food HP/h. 

**Inputs:** HP level 10; paired combat levels 1; Bronze_Helmet, Bronze_Platebody, Bronze_Platelegs, Bronze_Boots, Bronze_Shield, Bronze_Gloves, Bronze_Dagger; no prayer. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:1-5 e33afffa65c3edcab8054c8000f9dccb3e82a89fdfa23cf74d075bbf1400d683 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 5300 XP/h; ETA 4.5m; food 4240/3260/2580 HP/h; Cow: 5687 Attack XP/h, 5596 food HP/h, 0 PP/h, 0 runes/h, 177.7 kills/h; peak 18.0 HP vs auto-eat 20.0 HP, eligibility=idle; 2200ms, Bronze Dagger, Bronze Shield, Bronze Helmet, Bronze Platebody, Bronze Platelegs, Bronze Boots, Bronze Gloves, spell none, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 5300 XP/h; ETA 4.5m; food 4240/3260/2580 HP/h; Cow: 5687 Attack XP/h, 4197 food HP/h, 0 PP/h, 0 runes/h, 177.7 kills/h; peak 18.0 HP vs auto-eat 30.0 HP, eligibility=idle; 2200ms, Bronze Dagger, Bronze Shield, Bronze Helmet, Bronze Platebody, Bronze Platelegs, Bronze Boots, Bronze Gloves, spell none, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 5300 XP/h; ETA 4.5m; food 4240/3260/2580 HP/h; Cow: 5687 Attack XP/h, 3357 food HP/h, 0 PP/h, 0 runes/h, 177.7 kills/h; peak 18.0 HP vs auto-eat 40.0 HP, eligibility=idle; 2200ms, Bronze Dagger, Bronze Shield, Bronze Helmet, Bronze Platebody, Bronze Platelegs, Bronze Boots, Bronze Gloves, spell none, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--5-20"></a>

#### attack-training:5-20

**Leveling: Attack 5-20.** Attack 5-20: AE 1 Cow 6750 XP/h in 36m; AE 2/3 Skeleton 6950 XP/h in 35m; 7700/6150 food HP/h. 

**Inputs:** HP level 12; paired combat levels 5; Steel_Helmet, Steel_Platebody, Steel_Platelegs, Steel_Boots, Steel_Shield, Steel_Gloves, Steel_Dagger; Burst_of_Strength. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:5-20 c47a4db61758e9805432465b082c78273bd495a52198dc32534e74b04cd3a582 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 6750 XP/h; ETA 36m; food not given HP/h; Cow: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 6950 XP/h; ETA 35m; food 7700/6150 HP/h; Skeleton: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 6950 XP/h; ETA 35m; food 7700/6150 HP/h; Skeleton: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--20-30"></a>

#### attack-training:20-30

**Leveling: Attack 20-30.** Attack 20-30: AE 1 Cow 18700 XP/h in 28m; AE 2 Skeleton 18700 XP/h in 28m; AE 3 Tentacle 18700 XP/h in 28m. 

**Inputs:** HP level 16; paired combat levels 20; Mithril_Helmet_T_G, Mithril_Platebody_T_G, Mithril_Platelegs_T_G, Mithril_Boots_T_G, Mithril_Shield_T_G, Mithril_Gloves, Mithril_Dagger, Silver_Diamond_Ring; optional Silver_Ruby_Necklace; Improved_Reflexes + Superhuman_Strength. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:20-30 49254310ebb93ac5a5d1fc94108bea41ac2ce14527884d87bbfe2e3911da9c28 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 18700 XP/h; ETA 28m; food not given HP/h; Cow: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 18700 XP/h; ETA 28m; food not given HP/h; Skeleton: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 18700 XP/h; ETA 28m; food not given HP/h; Tentacle: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--30-40"></a>

#### attack-training:30-40

**Leveling: Attack 30-40.** Attack 30-40: AE 1 Tentacle 23500 XP/h in 61m; AE 2/3 FrozenArcher 26500 XP/h in 54m; 22000/18000 food HP/h. 

**Inputs:** HP level 22; paired combat levels 30; Adamant_Helmet_T_G, Adamant_Platebody_T_G, Adamant_Platelegs_T_G, Adamant_Boots_T_G, Adamant_Shield_T_G, Adamant_Gloves, Adamant_Dagger, Silver_Diamond_Ring; optional Elite_Amulet_of_Strength; Improved_Reflexes + Superhuman_Strength. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:30-40 f0c777e711052a45ca9b6aed1ca29b90fd0746de6719383d0a2f7e0db740048e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 23500 XP/h; ETA 61m; food not given HP/h; Tentacle: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 26500 XP/h; ETA 54m; food 22000/18000 HP/h; FrozenArcher: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 26500 XP/h; ETA 54m; food 22000/18000 HP/h; FrozenArcher: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--40-60"></a>

#### attack-training:40-60

**Leveling: Attack 40-60.** Attack 40-60: AE 2/3 Bandit 36000 XP/h in 6h30m; 10000/7620 food HP/h. 

**Inputs:** HP level 35; paired combat levels 40; Rune_Helmet_T_G, Rune_Platebody_T_G, Rune_Platelegs_T_G, Rune_Boots_T_G, Rune_Shield_T_G, Rune_Gloves, Rune_Dagger, Silver_Diamond_Ring; optional Obsidian_Cape, Elite_Amulet_of_Strength; Ultimate_Strength + Improved_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:40-60 56d8b66d9af911019dfcfb293e6230a70d0d089efbea18c1f5b04b2430bc68a6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 36000 XP/h; ETA 6h30m; food 10000/7620 HP/h; Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 36000 XP/h; ETA 6h30m; food 10000/7620 HP/h; Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--40-60-slayer"></a>

#### attack-training:40-60-slayer

**Attack 40-60: random Slayer alternatives.** Auto Eat III: Easy 27500 Attack XP/h, 4450 HP food/h; Normal 26750 Attack XP/h, 33000 HP food/h; Hard 16250 Attack XP/h, 87500 HP food/h. Idle HP 34/38/50 for Easy/Normal/Hard.

**Inputs:** HP level 35; paired combat levels 40; Rune_Helmet_T_G, Rune_Platebody_T_G, Rune_Platelegs_T_G, Rune_Boots_T_G, Rune_Shield_T_G, Rune_Gloves, Rune_Dagger, Silver_Diamond_Ring; optional Obsidian_Cape, Elite_Amulet_of_Strength; Ultimate_Strength + Improved_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence attack-training:40-60-slayer 23d1485152d34d485a519079733fa9a023a540adf4c8a22813f720d7eafea09b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 27500 XP/h, 4450 food HP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Normal guide 26750 XP/h, 33000 food HP/h; source pool 18, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 16250 XP/h, 87500 food HP/h; source pool 8, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--60-70"></a>

#### attack-training:60-70

**Leveling: Attack 60-70.** Attack 60-70: AE 2/3 Vampire ElerineArcher Bandit GiantCrab 45000 XP/h in 10h18m; 4000/4000 food HP/h. 

**Inputs:** HP level 50; paired combat levels 60; Dragon_Helmet_T_G, Dragon_Platebody_T_G, Dragon_Platelegs_T_G, Dragon_Boots_T_G, Dragon_Shield_T_G, Dragon_Gloves, Dragon_Sword, Silver_Diamond_Ring; optional Obsidian_Cape, Elite_Amulet_of_Strength; Ultimate_Strength + Incredible_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:60-70 d686fa0db42f458e6e209fc75fdee08724d47389a8b1228ede63c58d3e92646a -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 45000 XP/h; ETA 10h18m; food 4000/4000 HP/h; Vampire: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected | ElerineArcher: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected | Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected | GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 45000 XP/h; ETA 10h18m; food 4000/4000 HP/h; Vampire: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected | ElerineArcher: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected | Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected | GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--60-70-slayer"></a>

#### attack-training:60-70-slayer

**Attack 60-70: random Slayer alternatives.** Auto Eat III: Easy 33000 Attack XP/h; Normal 37000 Attack XP/h; Hard 24500 Attack XP/h.

**Inputs:** HP level 50; paired combat levels 60; Dragon_Helmet_T_G, Dragon_Platebody_T_G, Dragon_Platelegs_T_G, Dragon_Boots_T_G, Dragon_Shield_T_G, Dragon_Gloves, Dragon_Sword, Silver_Diamond_Ring; optional Obsidian_Cape, Elite_Amulet_of_Strength; Ultimate_Strength + Incredible_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence attack-training:60-70-slayer 93d1091e43e2158ad8c30d222a4d232aa57f94132d3d0f89487b802be6762799 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 33000 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Normal guide 37000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 24500 XP/h; source pool 13, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--70-75"></a>

#### attack-training:70-75

**Leveling: Attack 70-75.** Attack 70-75: AE 2/3 HolyArcher 71500 XP/h in 6h36m; 8200/6700 food HP/h. 

**Inputs:** HP level 60; paired combat levels 70; Dragon_Boots_T_G, Dragon_Gloves, Ancient_Helmet_T_G, Ancient_Platebody_T_G, Ancient_Platelegs_T_G, Ancient_Shield_T_G, Dragon_Claw; Ultimate_Strength + Incredible_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:70-75 2fee0a38d7f6a5046576cbbbeaf64f965b9beacd913451f0e9050400f50cd82d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 71500 XP/h; ETA 6h36m; food 8200/6700 HP/h; HolyArcher: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 71500 XP/h; ETA 6h36m; food 8200/6700 HP/h; HolyArcher: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--70-75-slayer"></a>

#### attack-training:70-75-slayer

**Attack 70-75: random Slayer alternatives.** Auto Eat III: Easy 42000 Attack XP/h; Normal 59000 Attack XP/h; Hard 48500 Attack XP/h.

**Inputs:** HP level 60; paired combat levels 70; Dragon_Boots_T_G, Dragon_Gloves, Ancient_Helmet_T_G, Ancient_Platebody_T_G, Ancient_Platelegs_T_G, Ancient_Shield_T_G, Dragon_Claw; Ultimate_Strength + Incredible_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence attack-training:70-75-slayer 43b6e0fd9ff8be2e0757ec122d4758a4e1febe20a73c4637b462a4d0948d966c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 42000 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Normal guide 59000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 48500 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--75-85"></a>

#### attack-training:75-85

**Leveling: Attack 75-85.** Attack 75-85: AE 3 HolyArcher 88500 XP/h in 23h08m; 17110 food HP/h. 

**Inputs:** HP level 65; paired combat levels 75; Dragon_Boots_T_G, Dragon_Gloves, Ancient_Helmet_T_G, Ancient_Platebody_T_G, Ancient_Platelegs_T_G, Ancient_Shield_T_G, Ancient_Claw; Chivalry + Incredible_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:75-85 780033ed9c98e29080b3297bea37c5d0e76b8beac672c2d6c4f3f15010488a0d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 88500 XP/h; ETA 23h08m; food 17110 HP/h; HolyArcher: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--75-85-slayer"></a>

#### attack-training:75-85-slayer

**Attack 75-85: random Slayer alternatives.** Auto Eat III: Easy 46500 Attack XP/h; Normal 70000 Attack XP/h; Hard 66500 Attack XP/h.

**Inputs:** HP level 65; paired combat levels 75; Dragon_Boots_T_G, Dragon_Gloves, Ancient_Helmet_T_G, Ancient_Platebody_T_G, Ancient_Platelegs_T_G, Ancient_Shield_T_G, Ancient_Claw; Chivalry + Incredible_Reflexes. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence attack-training:75-85-slayer ab2308bf334f882b007644539cb86eb479baade3d3042ea338b4254a7bb65c81 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 46500 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Normal guide 70000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 66500 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--85-99"></a>

#### attack-training:85-99

**Leveling: Attack 85-99.** Attack 85-99: AE 3 FuriousHornedElite 190000 XP/h in 51h30m; 71000 food HP/h. 

**Inputs:** HP level 75; paired combat levels 85; Ragnar_God_Helmet, Ragnar_God_Platebody, Ragnar_God_Platelegs, Ragnar_God_Boots, Ragnar_God_Gloves, Ragnar_Godsword, Fire_Cape; optional Elite_Amulet_of_Strength, Fighter_Ring; Chivalry + Piety. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:85-99 965f5902212540532bde70e1f137e6f2fa379b56811a27a27a8783fce17ea82a -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 190000 XP/h; ETA 51h30m; food 71000 HP/h; FuriousHornedElite: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--85-99-slayer"></a>

#### attack-training:85-99-slayer

**Attack 85-99: random Slayer alternatives.** Auto Eat III: Normal 94000 Attack XP/h; Hard 112500 Attack XP/h; Elite 162000 Attack XP/h.

**Inputs:** HP level 75; paired combat levels 85; Ragnar_God_Helmet, Ragnar_God_Platebody, Ragnar_God_Platelegs, Ragnar_God_Boots, Ragnar_God_Gloves, Ragnar_Godsword, Fire_Cape; optional Elite_Amulet_of_Strength, Fighter_Ring; Chivalry + Piety. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence attack-training:85-99-slayer d09cfd3ce08c8b5496d4ac001f5b90e8587341779a557d3a4df0808847cf987d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Normal guide 94000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 112500 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Elite guide 162000 XP/h; source pool 5, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--gold-topaz"></a>

#### attack-training:gold-topaz

**Important Notes.** Wear Gold Topaz Ring until Signet Ring Half (b).

**Inputs:** Compare a normal damage kill with and without the ring. Expected kills, not a guarantee; no dungeon-drop inference.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:gold-topaz 58ed3d813891274b87cb202b31bb6e10d506d73e310381f63c9cb434775f4280 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Midgame normal encounters** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Bandit combat level 44, Signet Half (b) probability per eligible normal kill 0.000088; without ring eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; with ring eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; expected first half unavailable. Missing: none.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - The chance uses the separately documented combat rare-drop rule; expected first occurrence is not a guarantee and assumes a constant kill rate and qualifying kills.
  - **evidence:** The component does not itself model the ring-half drop or first-arrival distribution.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--style-bonuses"></a>

#### attack-training:style-bonuses

**Shared assumptions and gear acquisition.** Stab trains Attack, Slash Strength, Block Defence; compare the actual pure-style combat stats, including Magic.

**Inputs:** Unmodified combat checkpoint. Owned loadout, empty modifiers and empty ownedSupplies; no manually altered level, prayer or equipment.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:style-bonuses a7e66c7b57cecdafbd24b8d8355ccb1fee138400349650dd5d275b168e6063df -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Before correction (separate measurement):** Combat checkpoint, empty simulated modifiers and no extra supplies. Accuracy / max hit / melee, ranged and magic evasion: Stab 15,096 / 235 / 6,912, 6,912, 6,912; Slash 12,852 / 241 / 6,912, 6,912, 6,912; Block 13,932 / 235 / 7,104, 7,104, 6,912; Magic 9,331 / 187 / 7,236, 6,912, 7,992. [Combat evidence](../combat-and-drops-mechanics.md).

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Owned style control** ([state 9](./part-10.md#state-9); combat). Stab: accuracy 15504, max hit 235, evasion melee 6912, ranged 6912, magic 6912; Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern | Slash: accuracy 12852, max hit 247, evasion melee 6912, ranged 6912, magic 6912; Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern | Block: accuracy 13932, max hit 235, evasion melee 7296, ranged 7296, magic 6976; Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern | Magic: accuracy 9849, max hit 187, evasion melee 7236, ranged 6912, magic 8288; Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no completed 99 route available; focused=no finished route; owned loadouts melee:Sunset Rapier, ranged:Unarmed, magic:Staff of Air. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Independent owned-loadout component on the unmodified checkpoint, not a forced planner choice. Different styles may select different equipment.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--styles"></a>

#### attack-training:styles

**Shared assumptions and gear acquisition.** Stab Attack, Slash Strength, Block Defence; scimitars vs daggers through 60; Defensive Magic for Defence. Gild from Mithril, except no Bronze/Iron DR gain.

**Inputs:** Same target, selected style and level; no XP conversion for an unsupported stance.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:styles aca81ff69b1548ad7dde5c5a8645ffc59c99c2f7809a14a5648ff3317bf9aeda -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Weapon, armour and style** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Stab dagger: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | Slash dagger: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | Slash scimitar: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | Block dagger: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Defence: no steps; blocked: No modeled Defence training method at Level 60.; focused=No modeled Defence training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Defence complete.
  - The component does not expose Defensive Magic; compare XP split only if modeled, not by relabeling pure Magic.
  - **coverage:** No selectable Defensive Magic in virtual-loadout API.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--smith-or-knights"></a>

#### attack-training:smith-or-knights

**Shared assumptions and gear acquisition.** Smith through Dragon at Mining 95/Smithing 99 or farm Castle of Kings knights, preferably Magic; usually skip Black Knight.

**Inputs:** Compare supply and kill choices, not identical drop tables.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:smith-or-knights 06f359121ea854c20b0c035ca7c9a784dcd2750ff6cdbd9baad29cc11e3020b4 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Knights 1** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Mithril Dagger: stock 100000, 10 producers; Smithing: Mithril Dagger p=1, Monster: Green Goo Monster p=0.05263157894736842 | Adamant Dagger: stock 100000, 2 producers; Smithing: Adamant Dagger p=1, Monster: Purple Goo Monster p=0.13793103448275862 | Rune Dagger: stock 100000, 4 producers; Smithing: Rune Dagger p=1, Monster: Valkyrie p=0.010000000000000002 | Dragon Dagger: stock 0, 0 producers; Smithing: Dragon Dagger p=1, Thieving: Knight p=0.039224952741020794 | SteelKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | MithrilKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | AdamantKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | RuneKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | BlackKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; combat: no completed 99 route available; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Individual drops are not full-kit completion; component may report an unowned kit or non-accessible fight separately.
  - **coverage:** Direct inventory and source lists do not price multi-item or expansion acquisition.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Knights 2** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Mithril Dagger: stock 100000, 20 producers; Smithing: Mithril Dagger p=1, Monster: Green Goo Monster p=0.05263157894736842 | Adamant Dagger: stock 100000, 4 producers; Smithing: Adamant Dagger p=1, Monster: Purple Goo Monster p=0.13793103448275862 | Rune Dagger: stock 100000, 4 producers; Smithing: Rune Dagger p=1, Monster: Valkyrie p=0.010000000000000002 | Dragon Dagger: stock 0, 0 producers; Smithing: Dragon Dagger p=1, Thieving: Knight p=0.039224952741020794 | SteelKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | MithrilKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | AdamantKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | RuneKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | BlackKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Individual drops are not full-kit completion; component may report an unowned kit or non-accessible fight separately.
  - **coverage:** Direct inventory and source lists do not price multi-item or expansion acquisition.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--optional-unlocks"></a>

#### attack-training:optional-unlocks

**20–70: optional unlocks.** Mummy HP 15/II and 100 Strength amulets; Adamant Knight HP 44/I or 29/II. Riders HP 28/II at Slayer 50. Paladin Gloves + Elite Defence, HP 46 and Slayer 50 for Sand Beast (8–10 h); HP 52/III alternative; Griffin HP 49/II at Slayer 60.

**Inputs:** Check the listed HP and one level below; Sand Beast estimate is time to a first ring, not a guarantee.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:optional-unlocks d6dad084acbb7b7c7a9c23ac2f8cf15528fe6b93406d1d0474568c53dcda645f -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Mummy HP14: Requested setup unavailable: melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible; melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible | Mummy HP15: Requested setup unavailable: melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible; melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible | AdamantKnight HP43: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; kit selected | AdamantKnight HP44: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; kit selected | TurkulRiders HP27: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | TurkulRiders HP28: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP45: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP46: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP51: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP52: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | Griffin HP48: Requested setup unavailable: area requires melvorF:Magical_Ring; area requires melvorF:Magical_Ring | Griffin HP49: Requested setup unavailable: area requires melvorF:Magical_Ring; area requires melvorF:Magical_Ring
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Source gives selected HP thresholds for particular builds; this is a conditional Rune kit, not a reproduction of unspecified gear. Sandstorm Ring p=0.005298 per kill; no 8–10h universal guarantee.
  - **evidence:** Missing gear and gear-slot conflicts prevent attributing these thresholds to the guide.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Mummy HP14: Requested setup unavailable: melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible; melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible | Mummy HP15: Requested setup unavailable: melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible; melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible | AdamantKnight HP28: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; kit selected | AdamantKnight HP29: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; kit selected | TurkulRiders HP27: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | TurkulRiders HP28: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP45: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP46: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP51: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP52: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | Griffin HP48: Requested setup unavailable: area requires melvorF:Magical_Ring; area requires melvorF:Magical_Ring | Griffin HP49: Requested setup unavailable: area requires melvorF:Magical_Ring; area requires melvorF:Magical_Ring
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Source gives selected HP thresholds for particular builds; this is a conditional Rune kit, not a reproduction of unspecified gear. Sandstorm Ring p=0.005298 per kill; no 8–10h universal guarantee.
  - **evidence:** Missing gear and gear-slot conflicts prevent attributing these thresholds to the guide.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Mummy HP14: Requested setup unavailable: melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible; melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible | Mummy HP15: Requested setup unavailable: melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible; melvorD:Rune_Helmet_T_G not selected/eligible, melvorD:Rune_Platebody_T_G not selected/eligible, melvorD:Rune_Platelegs_T_G not selected/eligible, melvorD:Rune_Boots_T_G not selected/eligible, melvorD:Rune_Shield_T_G not selected/eligible, melvorD:Rune_Gloves not selected/eligible, melvorD:Rune_Dagger not selected/eligible, Ultimate_Strength prayer not selected/eligible | AdamantKnight HP28: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; kit selected | AdamantKnight HP29: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; kit selected | TurkulRiders HP27: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | TurkulRiders HP28: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP45: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP46: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP51: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | SandBeast HP52: Requested setup unavailable: melvorD:Rune_Gloves not selected/eligible; melvorD:Rune_Gloves not selected/eligible | Griffin HP48: Requested setup unavailable: area requires melvorF:Magical_Ring; area requires melvorF:Magical_Ring | Griffin HP49: Requested setup unavailable: area requires melvorF:Magical_Ring; area requires melvorF:Magical_Ring
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - Source gives selected HP thresholds for particular builds; this is a conditional Rune kit, not a reproduction of unspecified gear. Sandstorm Ring p=0.005298 per kill; no 8–10h universal guarantee.
  - **evidence:** Missing gear and gear-slot conflicts prevent attributing these thresholds to the guide.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--weapon-upgrades"></a>

#### attack-training:weapon-upgrades

**60–99 alternatives.** Deep Sea Ship Dragon Sword until Sunset Rapier, otherwise Rune. War Axe 65/Slayer 70 ~50% better. Dragon Scimitar: Desert Hat, Giant at HP 50/III vs Adept Magic ~2× kills/h. Dragon/Ancient Claw, Rapier and Warberd similar; Ancient 2H Slash ~30% stronger from Dark Horned Elite or Hard Task 3. Ultima at Attack and Strength 90.

**Inputs:** Compare weapons at matched levels and target; no universal best-in-slot inference.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:weapon-upgrades fd12363fba982de86d7d269f7ca7cdc58bdb036613100f4a48353f283fe48a3e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Unlock thresholds** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Rune_Sword: Requested setup unavailable: Rune_Sword, melvorD:Ancient_Shield_T_G not selected/eligible; Rune_Sword, melvorD:Ancient_Shield_T_G not selected/eligible | Dragon_Sword: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | Dragon_Claw: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable;  | Ancient_Claw: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable;  | Sunset_Rapier: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | War_Axe: Requested setup unavailable: melvorD:Ancient_Helmet_T_G not selected/eligible, melvorD:Ancient_Platebody_T_G not selected/eligible, melvorD:Ancient_Platelegs_T_G not selected/eligible, melvorD:Ancient_Shield_T_G not selected/eligible; melvorD:Ancient_Helmet_T_G not selected/eligible, melvorD:Ancient_Platebody_T_G not selected/eligible, melvorD:Ancient_Platelegs_T_G not selected/eligible, melvorD:Ancient_Shield_T_G not selected/eligible | Warberd: Requested setup unavailable: melvorD:Ancient_Shield_T_G not selected/eligible; melvorD:Ancient_Shield_T_G not selected/eligible | Ancient_2H_Sword: Requested setup unavailable: melvorD:Ancient_Shield_T_G not selected/eligible; melvorD:Ancient_Shield_T_G not selected/eligible | Ultima_Godsword: Requested setup unavailable: melvorD:Ancient_Shield_T_G not selected/eligible; melvorD:Ancient_Shield_T_G not selected/eligible
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - 2H replaces shield, so printed kit conflicts are material. Kill rates do not include weapon acquisition. War Axe and Ultima use their own minimum levels.
  - **evidence:** No setup should be treated as exact if a conflicting shield or unavailable weapon is reported.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--atlas"></a>

#### attack-training:atlas

**40–70 alternatives.** Rune Claw or Pure Crystal 2H Axe (Cartography 80, Crafting 85, Archaeology 90, Mining 95, Smithing 99).

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence attack-training:atlas a1e21157f4e1b1ce3316883b7ec5358af5ebdd949ef82d00cb02f2b4b2b51399 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The web adapter can collect expansion stats from active equipment but the Base Game virtual selector does not enumerate these weapons. No time to unlock or XP advantage follows from a captured stat.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Rune_Claw: no captured static modifiers; melvorAoD:Rune_Claw equipment stats attackSpeed=2200,stabAttackBonus=48,slashAttackBonus=48,blockAttackBonus=48,meleeStrengthBonus=48,meleeDefenceBonus=20; base selector none | Pure_Crystal_2H_Axe: no captured static modifiers; melvorAoD:Pure_Crystal_2H_Axe equipment stats attackSpeed=3600,stabAttackBonus=-20,slashAttackBonus=128,blockAttackBonus=80,meleeStrengthBonus=181,resistance=5; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="attack-training--prayer-swaps"></a>

#### attack-training:prayer-swaps

**85–99.** Replace Chivalry with Battleheart at 95, keeping Piety.

**Inputs:** Same endgame monster and gear at each prayer boundary; supplied PP, no XP beyond the stated target.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence attack-training:prayer-swaps 720a51c4b5cf9bf7bdb1a2d70b4df9ebfdabc673828baf5a13d367de92addde3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Pre/post unlock melee** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). level 94, Chivalry+Piety: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable;  | level 95, Battleheart+Piety: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 85.; focused=No modeled Attack training method at Level 85.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - All combat skills vary with the override, not only Prayer; these are adjacent threshold observations, not an isolated prayer causal estimate.
  - **evidence:** Level-specific skill stats also change; selected spell and equipment eligibility are reported.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Later total-XP labels.** Source labels conflict with level rows; use the explicit brackets, not a corrected attribution.

### [Ranged/Training · revision 86929](https://wiki.melvoridle.com/index.php?title=Ranged/Training&oldid=86929)

[ranged-training](../strategies/ranged-training.md). Version not stated

<a id="ranged-training--1-5"></a>

#### ranged-training:1-5

**Leveling: Ranged 1-5.** Ranged 1-5: AE 1/2/3 Cow 4800 XP/h in 5m; 5570/4200/3250 food HP/h. 

**Inputs:** HP level 10; paired combat levels 1; Leather_Cowl, Leather_Body, Leather_Chaps, Leather_Boots, Leather_Vambraces, Normal_Longbow, Iron_Arrows; optional Silver_Emerald_Ring; no prayer. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:1-5 bdb55d26f865ebcaa098f68d8a53257ebf5e6d362c3a6f3aa362c3660cb32bc2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 4800 XP/h; ETA 5m; food 5570/4200/3250 HP/h; Cow: 4870 Ranged XP/h, 7162 food HP/h, 0 PP/h, 0 runes/h, 152.2 kills/h; peak 18.0 HP vs auto-eat 20.0 HP, eligibility=idle; 2600ms, Normal Longbow, Iron Arrows, Leather Cowl, Leather Body, Leather Chaps, Leather Boots, Leather Vambraces, spell none, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 4800 XP/h; ETA 5m; food 5570/4200/3250 HP/h; Cow: 4870 Ranged XP/h, 5371 food HP/h, 0 PP/h, 0 runes/h, 152.2 kills/h; peak 18.0 HP vs auto-eat 30.0 HP, eligibility=idle; 2600ms, Normal Longbow, Iron Arrows, Leather Cowl, Leather Body, Leather Chaps, Leather Boots, Leather Vambraces, spell none, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 4800 XP/h; ETA 5m; food 5570/4200/3250 HP/h; Cow: 4870 Ranged XP/h, 4297 food HP/h, 0 PP/h, 0 runes/h, 152.2 kills/h; peak 18.0 HP vs auto-eat 40.0 HP, eligibility=idle; 2600ms, Normal Longbow, Iron Arrows, Leather Cowl, Leather Body, Leather Chaps, Leather Boots, Leather Vambraces, spell none, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--5-20"></a>

#### ranged-training:5-20

**Leveling: Ranged 5-20.** Ranged 5-20: AE 1 Cow 6100 XP/h in 40m; AE 2/3 Skeleton 8100 XP/h in 30m; 13000/10250 food HP/h. 

**Inputs:** HP level 12; paired combat levels 5; Leather_Cowl, Leather_Body, Leather_Chaps, Leather_Boots, Leather_Vambraces, Oak_Longbow, Steel_Arrows; no prayer. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:5-20 86b914de33a95d7a3bf18be64368289d53c7aac6169db35fcdb63c96e0e9f77e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 6100 XP/h; ETA 40m; food not given HP/h; Cow: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 8100 XP/h; ETA 30m; food 13000/10250 HP/h; Skeleton: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 8100 XP/h; ETA 30m; food 13000/10250 HP/h; Skeleton: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--20-30"></a>

#### ranged-training:20-30

**Leveling: Ranged 20-30.** Ranged 20-30: AE 1 Tentacle 12500 XP/h in 43m; AE 2/3 BanditTrainee 13000 XP/h in 41m. 

**Inputs:** HP level 17; paired combat levels 20; Hard_Leather_Cowl, Hard_Leather_Body, Hard_Leather_Chaps, Hard_Leather_Boots, Hard_Leather_Vambraces, Willow_Shortbow, Mithril_Arrows; no prayer. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:20-30 13e015ad5a0b68db4a6fc583879272fd667498324e3897bdb8950528039df771 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 12500 XP/h; ETA 43m; food not given HP/h; Tentacle: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 13000 XP/h; ETA 41m; food not given HP/h; BanditTrainee: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 13000 XP/h; ETA 41m; food not given HP/h; BanditTrainee: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--30-40"></a>

#### ranged-training:30-40

**Leveling: Ranged 30-40.** Ranged 30-40: AE 1 BanditTrainee 20000 XP/h in 1h11m; AE 2 FrozenArcher 24250 XP/h in 59m; AE 3 Bandit 25000 XP/h in 41m (inconsistent in source). 

**Inputs:** HP level 25; paired combat levels 30; Hard_Leather_Cowl, Hard_Leather_Body, Hard_Leather_Chaps, Hard_Leather_Boots, Hard_Leather_Vambraces, Maple_Shortbow, Adamant_Arrows; Hawk_Eye + Sharp_Eye. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:30-40 d12596d22754116a479d550e20407e8d35155b0b6a65b63bbfebea797838c963 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 20000 XP/h; ETA 1h11m; food not given HP/h; BanditTrainee: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 24250 XP/h; ETA 59m; food not given HP/h; FrozenArcher: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 25000 XP/h; ETA 41m (inconsistent in source); food not given HP/h; Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--40-50"></a>

#### ranged-training:40-50

**Leveling: Ranged 40-50.** Ranged 40-50: AE 1 BanditTrainee 29500 XP/h; AE 2/3 Wizard 37750 XP/h in 1h42m; 21500/16750 food HP/h. 

**Inputs:** HP level 33; paired combat levels 40; Ice_Helmet, Ice_Boots, Green_Dhide_Body_U, Green_Dhide_Chaps_U, Green_Dhide_Vambraces_U, Ice_Shortbow, Rune_Arrows; optional Amulet_of_Ranged, Silver_Emerald_Ring; Hawk_Eye + Sharp_Eye. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:40-50 0fd6311f87fc61edd01bb25f22a65b93e47d9c8a867d2bf36e0b5b080a1275fe -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 29500 XP/h; ETA not given; food not given HP/h; BanditTrainee: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37750 XP/h; ETA 1h42m; food 21500/16750 HP/h; Wizard: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37750 XP/h; ETA 1h42m; food 21500/16750 HP/h; Wizard: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--50-60"></a>

#### ranged-training:50-60

**Leveling: Ranged 50-60.** Ranged 50-60: AE 1 Bandit 43500 XP/h; AE 2 ElerineArcher 44000 XP/h; AE 3 MasterWizard 52500 XP/h. 

**Inputs:** HP level 42; paired combat levels 50; Ice_Helmet, Ice_Boots, Blue_Dhide_Body_U, Blue_Dhide_Chaps_U, Blue_Dhide_Vambraces_U, Ice_Shortbow, Rune_Arrows; Hawk_Eye + Sharp_Eye. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:50-60 e7c780625fc2676a07459c57aecd3abbeda2ecb8975d1922807304c1faa7ca22 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 43500 XP/h; ETA not given; food not given HP/h; Bandit: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 44000 XP/h; ETA not given; food not given HP/h; ElerineArcher: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 52500 XP/h; ETA not given; food not given HP/h; MasterWizard: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--50-60-slayer"></a>

#### ranged-training:50-60-slayer

**Ranged 50-60: random Slayer alternatives.** Auto Eat III: Easy 30500 Ranged XP/h; Normal 38000 Ranged XP/h.

**Inputs:** HP level 42; paired combat levels 50; Ice_Helmet, Ice_Boots, Blue_Dhide_Body_U, Blue_Dhide_Chaps_U, Blue_Dhide_Vambraces_U, Ice_Shortbow, Rune_Arrows; Hawk_Eye + Sharp_Eye. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence ranged-training:50-60-slayer a483b6797bfd2fe7b3b74053ab425e0c3f8ae6408dbe9fd34397e9e27f3ae624 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 30500 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 8 (Easy Slayer Task (Ranged, baseline; random target), 46186 XP/h) | Normal guide 38000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--60-70"></a>

#### ranged-training:60-70

**Leveling: Ranged 60-70.** Ranged 60-70: AE 2/3 DarkWizard 71000 XP/h in 6h30m; 56000/45000 food HP/h. 

**Inputs:** HP level 52; paired combat levels 60; Ice_Helmet, Ice_Boots, Red_Dhide_Body_U, Red_Dhide_Chaps_U, Red_Dhide_Vambraces_U, Red_Dhide_Shield, Dragon_Crossbow, Emerald_Bolts, Elite_Amulet_of_Ranged; optional Silver_Emerald_Ring; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:60-70 c553c18cdfb7ae6e6c665972bc9e38d349669ff6f8b7006df1ad6d5bde0e50fd -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 71000 XP/h; ETA 6h30m; food 56000/45000 HP/h; DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; NOT exact setup: Sharp_Vision prayer not selected/eligible. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 71000 XP/h; ETA 6h30m; food 56000/45000 HP/h; DarkWizard: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; NOT exact setup: Sharp_Vision prayer not selected/eligible. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--60-70-slayer"></a>

#### ranged-training:60-70-slayer

**Ranged 60-70: random Slayer alternatives.** Auto Eat III: Easy 38000 Ranged XP/h; Normal 56000 Ranged XP/h.

**Inputs:** HP level 52; paired combat levels 60; Ice_Helmet, Ice_Boots, Red_Dhide_Body_U, Red_Dhide_Chaps_U, Red_Dhide_Vambraces_U, Red_Dhide_Shield, Dragon_Crossbow, Emerald_Bolts, Elite_Amulet_of_Ranged; optional Silver_Emerald_Ring; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence ranged-training:60-70-slayer c0c5c331f063e3df63c9e934b56625813fb083f816e07e469b90f15e78e0c0d1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 38000 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 8 (Easy Slayer Task (Ranged, baseline; random target), 70682 XP/h) | Normal guide 56000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--70-85"></a>

#### ranged-training:70-85

**Leveling: Ranged 70-85.** Ranged 70-85: AE 2/3 SeethingHornedElite 113000 XP/h in 22h18m; 42000/33500 food HP/h. 

**Inputs:** HP level 64; paired combat levels 70; Ice_Helmet, Ice_Boots, Black_Dhide_Body_U, Black_Dhide_Chaps_U, Black_Dhide_Vambraces_U, Black_Dhide_Shield_U, Ancient_Crossbow, Emerald_Bolts, Elite_Amulet_of_Ranged; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:70-85 00320b7490155c183d217f92df35dad22a95b3b8d1a39a775ff0cbbf64612361 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 113000 XP/h; ETA 22h18m; food 42000/33500 HP/h; SeethingHornedElite: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; NOT exact setup: Sharp_Vision prayer not selected/eligible. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 113000 XP/h; ETA 22h18m; food 42000/33500 HP/h; SeethingHornedElite: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; NOT exact setup: Sharp_Vision prayer not selected/eligible. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--70-85-slayer"></a>

#### ranged-training:70-85-slayer

**Ranged 70-85: random Slayer alternatives.** Auto Eat III: Easy 44000 Ranged XP/h; Normal 72500 Ranged XP/h; Hard 85000 Ranged XP/h.

**Inputs:** HP level 64; paired combat levels 70; Ice_Helmet, Ice_Boots, Black_Dhide_Body_U, Black_Dhide_Chaps_U, Black_Dhide_Vambraces_U, Black_Dhide_Shield_U, Ancient_Crossbow, Emerald_Bolts, Elite_Amulet_of_Ranged; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence ranged-training:70-85-slayer c5e59d25675a2235dce9bbbecea6b45299731710c8ab0e6204dc5c5ef466bcb2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 44000 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 8 (Easy Slayer Task (Ranged, baseline; random target), 70682 XP/h) | Normal guide 72500 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 85000 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--85-99-crossbow"></a>

#### ranged-training:85-99-crossbow

**Leveling: Ranged 85-99-crossbow.** Ranged 85-99-crossbow: AE 2/3 SeethingHornedElite 155500 XP/h in 62h52m; 12500/10300 food HP/h. 

**Inputs:** HP level 75; paired combat levels 85; Aeris_God_Helmet, Aeris_God_Platebody, Aeris_God_Platelegs, Aeris_God_Boots, Aeris_God_Gloves, Elite_Amulet_of_Ranged, Ancient_Crossbow, Scaled_Shield, Diamond_Bolts; optional Deadeye_Ring; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:85-99-crossbow 19a127eeba863418678afabdafdecaa101f3999bd1cc34a5bfc9f9c97412ee6b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 155500 XP/h; ETA 62h52m; food 12500/10300 HP/h; SeethingHornedElite: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 155500 XP/h; ETA 62h52m; food 12500/10300 HP/h; SeethingHornedElite: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--85-99-crossbow-slayer"></a>

#### ranged-training:85-99-crossbow-slayer

**Ranged 85-99-crossbow: random Slayer alternatives.** Auto Eat III: Normal 92500 Ranged XP/h; Hard 115000 Ranged XP/h; Elite 125000 Ranged XP/h.

**Inputs:** HP level 75; paired combat levels 85; Aeris_God_Helmet, Aeris_God_Platebody, Aeris_God_Platelegs, Aeris_God_Boots, Aeris_God_Gloves, Elite_Amulet_of_Ranged, Ancient_Crossbow, Scaled_Shield, Diamond_Bolts; optional Deadeye_Ring; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence ranged-training:85-99-crossbow-slayer 83afcff53f697d24d62713f5b9c866319890718cc016ea824d3c083aea84d4c4 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Normal guide 92500 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 115000 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Elite guide 125000 XP/h; source pool 5, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--85-99-stormsnap"></a>

#### ranged-training:85-99-stormsnap

**Leveling: Ranged 85-99-stormsnap.** Ranged 85-99-stormsnap: AE 2/3 SeethingHornedElite 181500 XP/h in 53h52m; 20700/17100 food HP/h. 

**Inputs:** HP level 75; paired combat levels 85; Aeris_God_Helmet, Aeris_God_Platebody, Aeris_God_Platelegs, Aeris_God_Boots, Aeris_God_Gloves, Elite_Amulet_of_Ranged, Stormsnap, Ancient_Arrow; optional Deadeye_Ring; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:85-99-stormsnap 1f951135c83562a084c5fd51cf9f348177663d67f76994f7fd995279969ef88b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 181500 XP/h; ETA 53h52m; food 20700/17100 HP/h; SeethingHornedElite: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 181500 XP/h; ETA 53h52m; food 20700/17100 HP/h; SeethingHornedElite: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--85-99-stormsnap-slayer"></a>

#### ranged-training:85-99-stormsnap-slayer

**Ranged 85-99-stormsnap: random Slayer alternatives.** Auto Eat III: Normal 100500 Ranged XP/h; Hard 132500 Ranged XP/h; Elite 150000 Ranged XP/h.

**Inputs:** HP level 75; paired combat levels 85; Aeris_God_Helmet, Aeris_God_Platebody, Aeris_God_Platelegs, Aeris_God_Boots, Aeris_God_Gloves, Elite_Amulet_of_Ranged, Stormsnap, Ancient_Arrow; optional Deadeye_Ring; Eagle_Eye + Sharp_Vision. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence ranged-training:85-99-stormsnap-slayer f3a9432cedce64b293be66fda22d028fc87d8a2d70c69d4237f92294422d4b4c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Normal guide 100500 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Hard guide 132500 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0 | Elite guide 150000 XP/h; source pool 5, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--gold-topaz"></a>

#### ranged-training:gold-topaz

**Important Notes.** Wear Gold Topaz Ring until Signet Ring Half (b).

**Inputs:** Compare a normal damage kill with and without the ring. Expected kills, not a guarantee; no dungeon-drop inference.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:gold-topaz 58ed3d813891274b87cb202b31bb6e10d506d73e310381f63c9cb434775f4280 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Midgame normal encounters** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Bandit combat level 44, Signet Half (b) probability per eligible normal kill 0.000088; without ring eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; with ring eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; expected first half unavailable. Missing: none.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - The chance uses the separately documented combat rare-drop rule; expected first occurrence is not a guarantee and assumes a constant kill rate and qualifying kills.
  - **evidence:** The component does not itself model the ring-half drop or first-arrival distribution.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--styles"></a>

#### ranged-training:styles

**Assumptions, equipment and ammunition.** Accurate vs Rapid (−0.4 s) around 40, though rows switch at 20. Longrange splits Defence.

**Inputs:** Compare captured style modifiers with the actual ranged stance; no unsupported XP split.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:styles 0b6d9ca228ca9497b8db13039d1ac29e967c66b0b8383902e07ed75d852333e9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Ranged thresholds** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Captured styles Accurate: melvorD:flatHiddenSkillLevel=6 | Rapid: melvorD:flatAttackInterval=-400 | Longrange: melvorD:flatHiddenSkillLevel=3, melvorD:flatHiddenSkillLevel=3; component result eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - The component always applies Rapid −400 ms. It does not select Accurate or Longrange and cannot reproduce the cutoff or split XP.
  - **coverage:** No stance selector in the current component.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--ammo"></a>

#### ranged-training:ammo

**Assumptions, equipment and ammunition; 40–85.** Fletch and craft or use Spider Forest/Frozen Cove; upgrade D-hide. Ice Arrows from Frozen Archer vs Rune/lower arrows; bows until Dragon Crossbow. Knives/javelins with Throwing Power Gloves vs bows; value javelin sales. Slayer’s Crossbow vs Dragon on/off task.

**Inputs:** Compare matched kits and ammo inputs; opportunity cost is a unit sale price, not GP/h.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:ammo bbd62a4bf4d42ee6ccd1e8b4fe5fcef06478e71eddf6b8fd871837ce0acec9ae -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Ammunition 1** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Dragon Crossbow + Emerald, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Dragon Crossbow + Emerald, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Slayer Crossbow + Emerald, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Slayer Crossbow + Emerald, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Ice bow + Ice arrows, task=false: Requested setup unavailable: Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible; Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible | Ice bow + Ice arrows, task=true: Requested setup unavailable: Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible; Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible | Ice bow + Rune arrows, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Ice bow + Rune arrows, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Dragon knives + gloves, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Dragon knives + gloves, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Component reports aggregate ammunition through current methods; recurring replenishment, javelin sale opportunity and Slayer assignment are separate.
  - **evidence:** Not every optional ammunition alternative is stocked or exact; print missing kit rather than infer it.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Ammunition 2** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Dragon Crossbow + Emerald, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Dragon Crossbow + Emerald, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Slayer Crossbow + Emerald, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Slayer Crossbow + Emerald, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Ice bow + Ice arrows, task=false: Requested setup unavailable: Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible; Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible | Ice bow + Ice arrows, task=true: Requested setup unavailable: Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible; Ice_Arrows, melvorD:Ice_Shortbow not selected/eligible, Sharp_Vision prayer not selected/eligible | Ice bow + Rune arrows, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Ice bow + Rune arrows, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Dragon knives + gloves, task=false: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible | Dragon knives + gloves, task=true: Requested setup unavailable: Sharp_Vision prayer not selected/eligible; Sharp_Vision prayer not selected/eligible
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - Component reports aggregate ammunition through current methods; recurring replenishment, javelin sale opportunity and Slayer assignment are separate.
  - **evidence:** Not every optional ammunition alternative is stocked or exact; print missing kit rather than infer it.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--stormsnap"></a>

#### ranged-training:stormsnap

**85–99 with and without Stormsnap.** Stormsnap faster than Ancient Crossbow but higher food demand at the same target.

**Inputs:** Compare both alternatives at level 85 with identical optional slots and prayer.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:stormsnap 8fceb7c07e3283fe75c194f1321c3b80c875d572e1eac38c32010afea7e9c7cd -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Tier 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). crossbow: guide 155500 XP/h; eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all selected | stormsnap: guide 181500 XP/h; eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all selected
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - The same target, levels and optional gear absent. Direct stock supply is not acquisition; inspect actual safety and food before selecting.
  - **evidence:** Accuracy, max hit and special attack simulation remain model estimates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Tier 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). crossbow: guide 155500 XP/h; eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all selected | stormsnap: guide 181500 XP/h; eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all selected
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - The same target, levels and optional gear absent. Direct stock supply is not acquisition; inspect actual safety and food before selecting.
  - **evidence:** Accuracy, max hit and special attack simulation remain model estimates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--atlas"></a>

#### ranged-training:atlas

**Assumptions; 60–70 and 85–99.** Lesser Summoning Amulet; Pure Crystal Crossbow (Cartography 80, Crafting 85, Archaeology 90, Mining 95, Fletching 85, Woodcutting 90, Smithing 98); Vortex Longbow at 90 through 120.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence ranged-training:atlas 6ff1e2dd5d5eef586a6f36cae4b87f44a7622d12470cdf3c670d1f74f3bf02c6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The web adapter can collect expansion stats from active equipment but the Base Game virtual selector does not enumerate these weapons. No time to unlock or XP advantage follows from a captured stat.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Lesser_Summoning_Amulet: no captured static modifiers; base selector none | Pure_Crystal_Crossbow: no captured static modifiers; melvorAoD:Pure_Crystal_Crossbow equipment stats attackSpeed=3200,rangedAttackBonus=65,rangedStrengthBonus=102; base selector none | Engulfing_Vortex_Longbow: no captured static modifiers; melvorAoD:Engulfing_Vortex_Longbow equipment stats attackSpeed=3000,resistance=8,rangedAttackBonus=90,rangedStrengthBonus=90; base selector none
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ranged-training--prayer-swaps"></a>

#### ranged-training:prayer-swaps

**85–99.** Eagle Eye → Rigour at 87, Sharp Vision → Battleheart at 95.

**Inputs:** Same endgame monster and gear at each prayer boundary; supplied PP, no XP beyond the stated target.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence ranged-training:prayer-swaps 5ea95eb69cd5d3c7924d73c2d2e5d16ea539ee948498ee5dc8f47873456d3479 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Pre/post unlock ranged** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). level 86, Sharp_Vision+Eagle_Eye: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | level 87, Sharp_Vision+Rigour: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | level 94, Sharp_Vision+Rigour: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | level 95, Battleheart+Rigour: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Ranged: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Ranged complete.
  - All combat skills vary with the override, not only Prayer; these are adjacent threshold observations, not an isolated prayer causal estimate.
  - **evidence:** Level-specific skill stats also change; selected spell and equipment eligibility are reported.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

### [Magic/Training · revision 87128](https://wiki.melvoridle.com/index.php?title=Magic/Training&oldid=87128)

[magic-training](../strategies/magic-training.md). Version not stated

<a id="magic-training--1-5"></a>

#### magic-training:1-5

**Leveling: Magic 1-5.** Magic 1-5: AE 1/2 Cow 6200 XP/h in 3.5m; 1000 Air, 1000 Mind runes/h; AE 3 Tentacle 7450 XP/h in 3m. 

**Inputs:** HP level 10; paired combat levels 1; RC 11 for source gear (stocked here); Air_Acolyte_Wizard_Hat, Air_Acolyte_Wizard_Robes, Air_Acolyte_Wizard_Bottoms, Air_Acolyte_Wizard_Boots, Staff_of_Air; WindStrike. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:1-5 f2fd9e001d5d93a0433d8929e80b5e6569678ba4c2f63b471d79ac255e770186 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 6200 XP/h; ETA 3.5m; food not given HP/h; Cow: 6881 Magic XP/h, 8221 food HP/h, 0 PP/h, 985 runes/h, 215.0 kills/h; peak 18.0 HP vs auto-eat 20.0 HP, eligibility=idle; 3000ms, Staff of Air, Air Acolyte Wizard Hat, Air Acolyte Wizard Robes, Air Acolyte Wizard Bottoms, Air Acolyte Wizard Boots, spell Wind Strike, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 6200 XP/h; ETA 3.5m; food not given HP/h; Cow: 6881 Magic XP/h, 6165 food HP/h, 0 PP/h, 985 runes/h, 215.0 kills/h; peak 18.0 HP vs auto-eat 30.0 HP, eligibility=idle; 3000ms, Staff of Air, Air Acolyte Wizard Hat, Air Acolyte Wizard Robes, Air Acolyte Wizard Bottoms, Air Acolyte Wizard Boots, spell Wind Strike, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 7450 XP/h; ETA 3m; food not given HP/h; Tentacle: 7599 Magic XP/h, 17422 food HP/h, 0 PP/h, 1124 runes/h, 76.0 kills/h; peak 34.0 HP vs auto-eat 40.0 HP, eligibility=idle; 3000ms, Staff of Air, Air Acolyte Wizard Hat, Air Acolyte Wizard Robes, Air Acolyte Wizard Bottoms, Air Acolyte Wizard Boots, spell Wind Strike, prayers none; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--5-9"></a>

#### magic-training:5-9

**Leveling: Magic 5-9.** Magic 5-9: AE 1 Cow 9200 XP/h; AE 2 Tentacle 12120 XP/h. Tier II duplicated; no tier III claim.

**Inputs:** HP level 12; paired combat levels 5; RC 17 for source gear (stocked here); Water_Acolyte_Wizard_Hat, Water_Acolyte_Wizard_Robes, Water_Acolyte_Wizard_Bottoms, Water_Acolyte_Wizard_Boots, Staff_of_Water; WaterStrike. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:5-9 e5588965bdbb0ce376b0d338dd22a8b54795a9d953c7d17845b3aaad5fc1c2fc -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 9200 XP/h; ETA not given; food not given HP/h; Cow: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 12120 XP/h; ETA not given; food not given HP/h; Tentacle: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--9-14"></a>

#### magic-training:9-14

**Leveling: Magic 9-14.** Magic 9-14: AE 1 JuniorFarmer 11220 XP/h; AE 2/3 Tentacle 16440 XP/h in 4m; 1035 Mind, 1035 Air, 1035 Earth runes/h. 

**Inputs:** HP level 14; paired combat levels 9; RC 21 for source gear (stocked here); Earth_Acolyte_Wizard_Hat, Earth_Acolyte_Wizard_Robes, Earth_Acolyte_Wizard_Bottoms, Earth_Acolyte_Wizard_Boots, Staff_of_Earth; EarthStrike. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:9-14 f127fc8c8d0074184568cf7f56d282809cb8957749ba62ecc67fa006ee48e291 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 11220 XP/h; ETA not given; food not given HP/h; JuniorFarmer: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 16440 XP/h; ETA 4m; food not given HP/h; Tentacle: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 16440 XP/h; ETA 4m; food not given HP/h; Tentacle: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--14-30"></a>

#### magic-training:14-30

**Leveling: Magic 14-30.** Magic 14-30: AE 1 SteelKnight 17370 XP/h; AE 2/3 GiantCrab 22880 XP/h in 29.5m; 29760/29760 food HP/h; 1105 Mind, 1105 Air, 1105 Fire runes/h. 

**Inputs:** HP level 16; paired combat levels 14; RC 26 for source gear (stocked here); Fire_Acolyte_Wizard_Hat, Fire_Acolyte_Wizard_Robes, Fire_Acolyte_Wizard_Bottoms, Fire_Acolyte_Wizard_Boots, Staff_of_Fire; FireStrike + Mystic_Will. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:14-30 9187a851e437c67cfd8fe30aba9ebac1d5b2311de5467e5973fbe422853ff7db -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 76](./part-10.md#state-76); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 17370 XP/h; ETA not given; food not given HP/h; SteelKnight: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 133](./part-10.md#state-133); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 22880 XP/h; ETA 29.5m; food 29760/29760 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 134](./part-10.md#state-134); fresh; Neutral supplied fresh control: all eight combat skills 30 (HP 35), Prayer 95, Slayer 30, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 22880 XP/h; ETA 29.5m; food 29760/29760 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Adamant Scimitar, ranged:Oak Longbow, magic:Air Battlestaff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--30-35"></a>

#### magic-training:30-35

**Leveling: Magic 30-35.** Magic 30-35: AE 1/2/3 GiantCrab 37000 XP/h in 14.5m; 34200/25600/20400 food HP/h. Water Blast combination rune counts conflict between rows.

**Inputs:** HP level 25; paired combat levels 30; RC 65 for source gear (stocked here); Water_Acolyte_Wizard_Hat, Water_Acolyte_Wizard_Robes, Water_Acolyte_Wizard_Bottoms, Water_Acolyte_Wizard_Boots, Water_Battlestaff, Silver_Diamond_Ring; WaterBlast + Mystic_Will. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:30-35 05e97d505940d649513f00e2fa9d9a4a86b10b492eaf3a639f6a047068928c38 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37000 XP/h; ETA 14.5m; food 34200/25600/20400 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37000 XP/h; ETA 14.5m; food 34200/25600/20400 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37000 XP/h; ETA 14.5m; food 34200/25600/20400 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Forced kit is a component experiment, not a planner recommendation.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--35-39"></a>

#### magic-training:35-39

**Leveling: Magic 35-39.** Magic 35-39: AE 1/2 GiantCrab 44000 XP/h in 14.5m; 1020 Death, 1020 Air runes/h; AE 3 GiantCrab 37000 XP/h in 14.5m; 1020 Death, 1020 Air runes/h. 

**Inputs:** HP level 30; paired combat levels 35; RC 65 for source gear (stocked here); Air_Adept_Wizard_Hat, Air_Adept_Wizard_Robes, Air_Adept_Wizard_Bottoms, Air_Adept_Wizard_Boots, Air_Battlestaff; WindBlast + Mystic_Will + Mystic_Lore. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:35-39 5096e4d65745527509715128802932cd7202c48988b3899a15cfbcd4cefcad20 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 44000 XP/h; ETA 14.5m; food not given HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 44000 XP/h; ETA 14.5m; food not given HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37000 XP/h; ETA 14.5m; food not given HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 37000 XP/h; ETA 14.5m; food not given HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--39-43"></a>

#### magic-training:39-43

**Leveling: Magic 39-43.** Magic 39-43: AE 1/2/3 GiantCrab 47500 XP/h in 21m; 10600/8250/6550 food HP/h. 

**Inputs:** HP level 34; paired combat levels 39; RC 65 for source gear (stocked here); Water_Adept_Wizard_Hat, Water_Adept_Wizard_Robes, Water_Adept_Wizard_Bottoms, Water_Adept_Wizard_Boots, Water_Battlestaff; WaterBlast + Mystic_Will + Mystic_Lore. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:39-43 d416d8ed92d9342fc56c6ded2edff4656a6301499b611859d647df6b3c50fa16 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 47500 XP/h; ETA 21m; food 10600/8250/6550 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 47500 XP/h; ETA 21m; food 10600/8250/6550 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 47500 XP/h; ETA 21m; food 10600/8250/6550 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 47500 XP/h; ETA 21m; food 10600/8250/6550 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--43-52"></a>

#### magic-training:43-52

**Leveling: Magic 43-52.** Magic 43-52: AE 1/2/3 GiantCrab 55000 XP/h in 1h20m; 9950/7150/5900 food HP/h; 970 Blood, 2905 Air runes/h. 

**Inputs:** HP level 37; paired combat levels 43; RC 75 for source gear (stocked here); Air_Adept_Wizard_Hat, Air_Adept_Wizard_Robes, Air_Adept_Wizard_Bottoms, Air_Adept_Wizard_Boots, Mystic_Air_Staff; WindWave + Mystic_Will + Mystic_Lore. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:43-52 ee55ab2ca494bc2e4518c2890077ccd7158e44edfbe05e89fd5b6e55f534271d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 1** ([state 135](./part-10.md#state-135); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–1; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 55000 XP/h; ETA 1h20m; food 9950/7150/5900 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 55000 XP/h; ETA 1h20m; food 9950/7150/5900 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 55000 XP/h; ETA 1h20m; food 9950/7150/5900 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 55000 XP/h; ETA 1h20m; food 9950/7150/5900 HP/h; GiantCrab: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--43-52-slayer"></a>

#### magic-training:43-52-slayer

**Magic 43-52: random Slayer alternatives.** Auto Eat III: Easy 36500 Magic XP/h. Powerful wand and gilded Adamant shield, Defence 30.

**Inputs:** HP level 37; paired combat levels 43; RC 75 for source gear (stocked here); Air_Adept_Wizard_Hat, Air_Adept_Wizard_Robes, Air_Adept_Wizard_Bottoms, Air_Adept_Wizard_Boots, Mystic_Air_Staff; WindWave + Mystic_Will + Mystic_Lore. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence magic-training:43-52-slayer a2665b0cdd40d0292ef36fe8c035c0685b4b00f3b0975414ecf766fd4b42caf4 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Easy guide 36500 XP/h; source pool 33, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--52-65"></a>

#### magic-training:52-65

**Leveling: Magic 52-65.** Magic 52-65: AE 2/3 FierceDevil 67000 XP/h in ~4h18m; 49400/38300 food HP/h. 

**Inputs:** HP level 45; paired combat levels 52; RC 84 for source gear (stocked here); Fire_Adept_Wizard_Hat, Fire_Adept_Wizard_Robes, Fire_Adept_Wizard_Bottoms, Fire_Adept_Wizard_Boots, Mystic_Fire_Staff, Paladin_Gloves, Enchanted_Cape; optional Amulet_of_Magic, Shaman_Ring; FireWave + Mystic_Will + Mystic_Lore. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:52-65 6b36b16df6282de1e443b585194e32fc36884590419d175ec7f678d0541e32f8 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 67000 XP/h; ETA ~4h18m; food 49400/38300 HP/h; FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 67000 XP/h; ETA ~4h18m; food 49400/38300 HP/h; FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 67000 XP/h; ETA ~4h18m; food 49400/38300 HP/h; FierceDevil: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--52-65-slayer"></a>

#### magic-training:52-65-slayer

**Magic 52-65: random Slayer alternatives.** Auto Eat III: Normal 52000 Magic XP/h.

**Inputs:** HP level 45; paired combat levels 52; RC 84 for source gear (stocked here); Fire_Adept_Wizard_Hat, Fire_Adept_Wizard_Robes, Fire_Adept_Wizard_Bottoms, Fire_Adept_Wizard_Boots, Mystic_Fire_Staff, Paladin_Gloves, Enchanted_Cape; optional Amulet_of_Magic, Shaman_Ring; FireWave + Mystic_Will + Mystic_Lore. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence magic-training:52-65-slayer 22040c314e8fe88d406926f828fca233399467b2a445de99638359597f8e8234 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Normal guide 52000 XP/h; source pool 24, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--65-70"></a>

#### magic-training:65-70

**Leveling: Magic 65-70.** Magic 65-70: AE 2 FierceDevil 96000 XP/h; AE 3 VenomousSnake 120000 XP/h; 132400 food HP/h; 1242 Ancient, 12420 Air runes/h. 

**Inputs:** HP level 55; paired combat levels 65; RC 85 for source gear (stocked here); Air_Expert_Wizard_Hat, Air_Expert_Wizard_Robes, Air_Expert_Wizard_Bottoms, Air_Expert_Wizard_Boots, Paladin_Gloves, Skull_Cape, Magic_Wand_Elite; optional Book_of_Eli, Amulet_of_Magic, Shaman_Ring; WindSurge + Mystic_Lore + Mystic_Might. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:65-70 723d38c2830a88a3c462f1ff761b1b774711d2adba4cb403dd06c077fbb6d056 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 96000 XP/h; ETA not given; food not given HP/h; FierceDevil: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 120000 XP/h; ETA not given; food 132400 HP/h; VenomousSnake: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 120000 XP/h; ETA not given; food 132400 HP/h; VenomousSnake: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--65-70-slayer"></a>

#### magic-training:65-70-slayer

**Magic 65-70: random Slayer alternatives.** Auto Eat III: Hard 82000 Magic XP/h.

**Inputs:** HP level 55; paired combat levels 65; RC 85 for source gear (stocked here); Air_Expert_Wizard_Hat, Air_Expert_Wizard_Robes, Air_Expert_Wizard_Bottoms, Air_Expert_Wizard_Boots, Paladin_Gloves, Skull_Cape, Magic_Wand_Elite; optional Book_of_Eli, Amulet_of_Magic, Shaman_Ring; WindSurge + Mystic_Lore + Mystic_Might. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence magic-training:65-70-slayer 369d65ee83b5a29a6b7d3996da5e75d97c22f26ff23434db6420d2703bff008f -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Hard guide 82000 XP/h; source pool 13, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--70-74"></a>

#### magic-training:70-74

**Leveling: Magic 70-74.** Magic 70-74: AE 2/3 VenomousSnake 168000 XP/h in 2h08m; 145000/116000 food HP/h; 4285 Ancient, 11142 Air runes/h. 

**Inputs:** HP level 64; paired combat levels 70; RC 85 for source gear (stocked here); Air_Expert_Wizard_Hat, Air_Expert_Wizard_Robes, Air_Expert_Wizard_Bottoms, Air_Expert_Wizard_Boots, Paladin_Gloves, Skull_Cape, Elite_Amulet_of_Magic, Shaman_Ring, Mystic_Air_Staff; SlicingWinds + Mystic_Lore + Mystic_Might. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:70-74 c6662ce6fe12a26b79aa7c15965e6ce15c8fc553d83cf81ad28a5eab5d650bf1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 168000 XP/h; ETA 2h08m; food 145000/116000 HP/h; VenomousSnake: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 168000 XP/h; ETA 2h08m; food 145000/116000 HP/h; VenomousSnake: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 168000 XP/h; ETA 2h08m; food 145000/116000 HP/h; VenomousSnake: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--70-74-slayer"></a>

#### magic-training:70-74-slayer

**Magic 70-74: random Slayer alternatives.** Auto Eat III: Hard 131000 Magic XP/h.

**Inputs:** HP level 64; paired combat levels 70; RC 85 for source gear (stocked here); Air_Expert_Wizard_Hat, Air_Expert_Wizard_Robes, Air_Expert_Wizard_Bottoms, Air_Expert_Wizard_Boots, Paladin_Gloves, Skull_Cape, Elite_Amulet_of_Magic, Shaman_Ring, Mystic_Air_Staff; SlicingWinds + Mystic_Lore + Mystic_Might. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence magic-training:70-74-slayer a15b38fda7c2a335ab24a3815cd11869b35bf500ffcccc34cbdb20eb2e9cb66c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Hard guide 131000 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--74-85"></a>

#### magic-training:74-85

**Leveling: Magic 74-85.** Magic 74-85: AE 2/3 VenomousSnake 211500 XP/h in 10h13m; 111400/89370 food HP/h; 4010 Ancient, 10425 Water runes/h. 

**Inputs:** HP level 67; paired combat levels 74; RC 85 for source gear (stocked here); Air_Expert_Wizard_Hat, Air_Expert_Wizard_Robes, Air_Expert_Wizard_Bottoms, Air_Expert_Wizard_Boots, Paladin_Gloves, Skull_Cape, Elite_Amulet_of_Magic, Shaman_Ring, Mystic_Water_Staff; IcicleVolley + Mystic_Lore + Mystic_Might. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:74-85 7b9b8cf5d0592f130e3675b2d66add6b84393baa1b1d296b94bb8b789321e9e8 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 2** ([state 137](./part-10.md#state-137); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 211500 XP/h; ETA 10h13m; food 111400/89370 HP/h; VenomousSnake: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 211500 XP/h; ETA 10h13m; food 111400/89370 HP/h; VenomousSnake: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 211500 XP/h; ETA 10h13m; food 111400/89370 HP/h; VenomousSnake: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--74-85-slayer"></a>

#### magic-training:74-85-slayer

**Magic 74-85: random Slayer alternatives.** Auto Eat III: Hard 143000 Magic XP/h.

**Inputs:** HP level 67; paired combat levels 74; RC 85 for source gear (stocked here); Air_Expert_Wizard_Hat, Air_Expert_Wizard_Robes, Air_Expert_Wizard_Bottoms, Air_Expert_Wizard_Boots, Paladin_Gloves, Skull_Cape, Elite_Amulet_of_Magic, Shaman_Ring, Mystic_Water_Staff; IcicleVolley + Mystic_Lore + Mystic_Might. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence magic-training:74-85-slayer e80ded7095087e1c122199769a56fe21a8b2f6461abbfcc0633ee05d08cd87b0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Hard guide 143000 XP/h; source pool 15, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--85-99"></a>

#### magic-training:85-99

**Leveling: Magic 85-99.** Magic 85-99: AE 3 VenomousSnake 352500 XP/h in 27h44m; 59440 food HP/h; 2280 Ancient, 15961 Air, 6840 Water runes/h. 

**Inputs:** HP level 80; paired combat levels 85; RC 85 for source gear (stocked here); Glacia_God_Helmet, Glacia_God_Platebody, Glacia_God_Platelegs, Glacia_God_Boots, Glacia_God_Gloves, Cloudburst_Staff, Skull_Cape, Elite_Amulet_of_Magic, Warlock_Ring; WaterSurge + Mystic_Might + Mystic_Mastery. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:85-99 fd60f8c9a375cd7023d357540bf7d5d7e499d55a0b8308942ea2e287eb3e4a86 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.

- **Auto Eat 3** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 352500 XP/h; ETA 27h44m; food 59440 HP/h; VenomousSnake: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Academia Arcanum occupied, AE III** ([state 84](./part-10.md#state-84); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; occupied POI AcademiaArcanum. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Guide 352500 XP/h; ETA 27h44m; food 59440 HP/h; VenomousSnake: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; all supplied slots selected. Component rate includes respawn, excludes upkeep production and XP modifiers.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Guide includes Academia from level 35; compare occupied POI state separately.
  - **evidence:** Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--85-99-slayer"></a>

#### magic-training:85-99-slayer

**Magic 85-99: random Slayer alternatives.** Auto Eat III: Elite 315000 Magic XP/h, 101000 HP food/h. HP 82 to idle Elite; 31h02m.

**Inputs:** HP level 80; paired combat levels 85; RC 85 for source gear (stocked here); Glacia_God_Helmet, Glacia_God_Platebody, Glacia_God_Platelegs, Glacia_God_Boots, Glacia_God_Gloves, Cloudburst_Staff, Skull_Cape, Elite_Amulet_of_Magic, Warlock_Ring; WaterSurge + Mystic_Might + Mystic_Mastery. Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.

**Output:** Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData; current-combat-methods.ts: buildSlayerTaskMethods

<!-- evidence magic-training:85-99-slayer a030545863ade5f192ac52689477167c151e2fafddeab562cc6acada4a9c57c7 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.

- **Direct uniform-pool fights vs actual random-task methods** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Elite guide 315000 XP/h, 101000 food HP/h; source pool 5, fully captured 0, no verified idle fixed-kit fights; actual-state method count 0
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.
  - **inconclusive:** Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--gold-topaz"></a>

#### magic-training:gold-topaz

**Important Notes.** Wear Gold Topaz Ring until Signet Ring Half (b).

**Inputs:** Compare a normal damage kill with and without the ring. Expected kills, not a guarantee; no dungeon-drop inference.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:gold-topaz 58ed3d813891274b87cb202b31bb6e10d506d73e310381f63c9cb434775f4280 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Midgame normal encounters** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Bandit combat level 44, Signet Half (b) probability per eligible normal kill 0.000088; without ring eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; with ring eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; expected first half unavailable. Missing: none.
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Attack: no steps; blocked: No modeled Attack training method at Level 60.; focused=No modeled Attack training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Attack complete.
  - The chance uses the separately documented combat rare-drop rule; expected first occurrence is not a guarantee and assumes a constant kill rate and qualifying kills.
  - **evidence:** The component does not itself model the ring-half drop or first-arrival distribution.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--rune-tradeoff"></a>

#### magic-training:rune-tradeoff

**Combat Magic: assumptions and rune tradeoffs.** Runecraft matching robes for DR. Defensive halves Magic XP. Highest wand + Book of Eli vs staff with combination runes; 1,035 Mind + Dust or 1,105 Mind + Smoke/h. Optional Surge Aurora/Anguish Curse cost extra runes.

**Inputs:** Measure ordinary runes per cast and per hour and captured optional effects. No substitution when a combination recipe is missing.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:rune-tradeoff 3cc37b24b6f16d4abc8ba797c3c8e264458b15a2d646c4cd874391e7d7b11ef9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Runes and spell support 1** ([state 78](./part-10.md#state-78); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). staff + standard runes: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable, per cast [{"itemId":"melvorD:Air_Rune","quantity":5},{"itemId":"melvorD:Blood_Rune","quantity":1}];  | wand + Book of Eli: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable, per cast [{"itemId":"melvorD:Air_Rune","quantity":5},{"itemId":"melvorD:Blood_Rune","quantity":1},{"itemId":"melvorD:Fire_Rune","quantity":7}];  | Ancient Magick fixed hit: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable, per cast [{"itemId":"melvorD:Air_Rune","quantity":13},{"itemId":"melvorD:Ancient_Rune","quantity":5}];  | no indexed current method
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; Magic: no steps; blocked: No modeled Magic training method at Level 60.; focused=No modeled Magic training method at Level 60.; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - The selected spell recipe may use standard rather than combination runes. Equal-rate aggregate runes are not interchangeable.
  - **coverage:** No explicit Defensive Magic, selected curse or alternative rune recipe is selectable here.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Runes and spell support 2** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). staff + standard runes: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable, per cast [{"itemId":"melvorD:Air_Rune","quantity":5},{"itemId":"melvorD:Blood_Rune","quantity":1}];  | wand + Book of Eli: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable, per cast [{"itemId":"melvorD:Air_Rune","quantity":5},{"itemId":"melvorD:Blood_Rune","quantity":1},{"itemId":"melvorD:Fire_Rune","quantity":7}];  | Ancient Magick fixed hit: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable, per cast [{"itemId":"melvorD:Air_Rune","quantity":13},{"itemId":"melvorD:Ancient_Rune","quantity":5}];  | Fierce Devil (Magic, baseline): 180717 XP/h, 0.0018 h/batch, safe=true, inputs {"melvorD:Water_Rune":17.1343375297667,"melvorD:Ancient_Rune":4.283584382441675}, setup Magic combat style; Amulet: Fury of the Elemental Zodiacs; Boots: Glacia God Boots; Cape: Skull Cape; Gloves: Glacia God Gloves; Helmet: Glacia God Helmet; Passive: Sand Treaders; Platebody: Glacia God Platebody; Platelegs: Glacia God Platelegs; Ring: Silver Diamond Ring; Shield: Scaled Shield; Weapon: Magic Wand (Elite); Spell: Icicle Volley; Food: Shrimp | Fierce Devil (Magic, basic prayer): 180717 XP/h, 0.0018 h/batch, safe=true, inputs {"melvorD:Big_Bones":1.5889708962384637,"melvorD:Water_Rune":17.1343375297667,"melvorD:Ancient_Rune":4.283584382441675}, setup Magic combat style; Amulet: Fury of the Elemental Zodiacs; Boots: Glacia God Boots; Cape: Skull Cape; Gloves: Glacia God Gloves; Helmet: Glacia God Helmet; Passive: Sand Treaders; Platebody: Glacia God Platebody; Platelegs: Glacia God Platelegs; Ring: Silver Diamond Ring; Shield: Scaled Shield; Weapon: Magic Wand (Elite); Spell: Icicle Volley; Prayers: Stone Skin, Safeguard; Food: Shrimp
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - The selected spell recipe may use standard rather than combination runes. Equal-rate aggregate runes are not interchangeable.
  - **coverage:** No explicit Defensive Magic, selected curse or alternative rune recipe is selectable here.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--upgrades"></a>

#### magic-training:upgrades

**35–52 optional upgrades.** Riders HP 30/II Slayer 50; Shaman Ring at Slayer 45 + 10,000 Nature Runes; Thief gloves, Master Wizard cape and 100 Magic amulets vs Cartography (9,13).

**Inputs:** Test adjacent thresholds and direct suppliers; no assumed Atlas discovery.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:upgrades 1218423fa9e66a7cdf88079cd2bc7589cd69c1042f1fa821719f53b6cabac7ea -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Gear sources** ([state 136](./part-10.md#state-136); fresh; Neutral supplied economy control: all eight combat skills 60 (HP 55), Prayer 95, Slayer 60, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–2; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Sand Treaders: stock 100000, 0 producers; Monster: Turkul Riders p=0.007142857142857143 | Shaman Ring: stock 100000, 0 producers; Monster: Shaman p=0.004975124378109453 | Nature's Blessing Ring: stock 0, 1 producers; Upgrade from Shaman Ring p=1 | Nature Rune: stock 100000, 1 producers; Thieving: Wizard p=0.07170731707317074, Runecrafting: Nature Rune p=1, Monster: Druid p=0.28426395939086296, Monster: Cursed Maiden p=0.5518763796909493 | Gloves of Silence: stock 0, 4 producers; Monster: Thief p=0.003436426116838488 | Enchanted Cape: stock 100000, 0 producers; Monster: Master Wizard p=0.011111111111111112 | Amulet of Magic: stock 100000, 0 producers; Monster: Master Wizard p=0.03333333333333333 | Elite Amulet of Magic: stock 100000, 1 producers; Upgrade from Amulet of Magic p=1 | Turkul Riders HP30: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=complete, routes=complete; combat: no completed 99 route available; owned loadouts melee:Dragon Claw, ranged:Dragon Crossbow, magic:Magic Wand (Elite). Focused results are separate.
  - Cartography (9,13) source not in Base Game item routing. Slayer 50 and Desert Hat are explicit.
  - **coverage:** Direct inventory and source lists do not price multi-item or expansion acquisition.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--crystal-gloves"></a>

#### magic-training:crystal-gloves

**43–52.** Pure Crystal Gloves (Cartography 80, Crafting 85, Archaeology 90, Mining 95, Smithing 89) vs Paladin Gloves.

**Inputs:** Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods

<!-- evidence magic-training:crystal-gloves 72628d39f07ca671578a02a5dee7858694278f95c52cddd91bdb3470647813f6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

**Not modeled:** The web adapter can collect expansion stats from active equipment but the Base Game virtual selector does not enumerate these weapons. No time to unlock or XP advantage follows from a captured stat.

- **Base selection vs captured modifiers** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Pure_Crystal_Gloves: melvorAoD:Pure_Crystal_Gloves:melvorD:effectIgnoreChance=10; melvorAoD:Pure_Crystal_Gloves:melvorD:effectIgnoreChance=5; melvorAoD:Pure_Crystal_Gloves equipment stats stabAttackBonus=8,slashAttackBonus=8,blockAttackBonus=8,meleeStrengthBonus=8,meleeDefenceBonus=8,resistance=5; base selector none | Paladin_Gloves: no captured static modifiers; melvorF:Paladin_Gloves equipment stats meleeStrengthBonus=8,resistance=4; base selector melvorF:Paladin_Gloves
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; combat: no completed 99 route available; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.
  - **coverage:** Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--ancient-unlock"></a>

#### magic-training:ancient-unlock

**Ancient Magick: levels 70–85.** Magic can clear Volcanic Cave. At 100 clears switch from Wind Surge to Slicing Winds then Icicle Volley, or continue Surge to 85. Fixed Ancient damage makes robe element irrelevant.

**Inputs:** Compare owned spell selection at 99 and 100 clears, matched targets and robe swaps.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:ancient-unlock 0355536793d71e8d623b4b1132b77d4686998385732aa61f15a16be9455e55ed -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Volcanic Cave 1** ([state 138](./part-10.md#state-138); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears except 99 for gate test; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Wind Surge: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; eligible | Slicing Winds: Requested setup unavailable: SlicingWinds spell not selected/eligible; SlicingWinds spell not selected/eligible | Icicle Volley: Requested setup unavailable: IcicleVolley spell not selected/eligible; IcicleVolley spell not selected/eligible | Slicing Winds, Water robes: Requested setup unavailable: Water_Expert_Wizard_Hat, Water_Expert_Wizard_Robes, Water_Expert_Wizard_Bottoms, Water_Expert_Wizard_Boots, SlicingWinds spell not selected/eligible; Water_Expert_Wizard_Hat, Water_Expert_Wizard_Robes, Water_Expert_Wizard_Bottoms, Water_Expert_Wizard_Boots, SlicingWinds spell not selected/eligible
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Volcanic clears 99; direct 99/100 gate compares the same 74/67 stats.
  - **evidence:** No inferred 100-clear acquisition or complete changing-level route.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Volcanic Cave 2** ([state 80](./part-10.md#state-80); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist zero; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). Wind Surge: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; eligible | Slicing Winds: eligibility=unresolved (Attack damage or effects have not been verified.); repeat-farm rate unavailable; eligible | Icicle Volley: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; eligible | Slicing Winds, Water robes: Requested setup unavailable: Water_Expert_Wizard_Hat, Water_Expert_Wizard_Robes, Water_Expert_Wizard_Bottoms, Water_Expert_Wizard_Boots; Water_Expert_Wizard_Hat, Water_Expert_Wizard_Robes, Water_Expert_Wizard_Bottoms, Water_Expert_Wizard_Boots
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - Volcanic clears 100; direct 99/100 gate compares the same 74/67 stats.
  - **evidence:** No inferred 100-clear acquisition or complete changing-level route.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="magic-training--prayer-swaps"></a>

#### magic-training:prayer-swaps

**85–99.** Mystic Might → Augury at 91, Mystic Mastery → Battleheart at 95.

**Inputs:** Same endgame monster and gear at each prayer boundary; supplied PP, no XP beyond the stated target.

**Output:** Combat, skill routes, item sources and unlock roadmap. **Code:** combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData

<!-- evidence magic-training:prayer-swaps c45f7e14266a200080abf76dbdd315d358308715af1263e6916f3181e9918ef6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)

- **Pre/post unlock magic** ([state 79](./part-10.md#state-79); fresh; Neutral supplied combat control: all eight combat skills 85 (HP 80), Prayer 95, Slayer 85, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–3; 100 Volcanic clears; Into the Mist one; no active POI. Manual-clears true. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.). level 90, Mystic_Might+Mystic_Mastery: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | level 91, Augury+Mystic_Mastery: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | level 94, Augury+Mystic_Mastery: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable;  | level 95, Augury+Battleheart: eligibility=unresolved (Maximum HP for this level, mode or combination of modifiers is unverified.); repeat-farm rate unavailable; 
  - **Planner:** Timed phases roadmap=complete, methods=complete, gp=complete, pets=partial, routes=complete; Magic: no steps; blocked: Combat XP rates do not establish the hit award or time of a level crossing.; focused=Combat XP rates do not establish the hit award or time of a level crossing.; owned loadouts melee:Ragnar Godsword, ranged:Ancient Crossbow, magic:Cloudburst Staff. Focused results are separate.
  - Separate analysis: skill:melvorD:Magic complete.
  - All combat skills vary with the override, not only Prayer; these are adjacent threshold observations, not an isolated prayer causal estimate.
  - **evidence:** Level-specific skill stats also change; selected spell and equipment eligibility are reported.
  - **Limits:** Cape blocked: Combat XP bracket crossings and final awards are not verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Alt. Magic directory alias.** No Alternative Magic training method in this pinned render; Blessed Offering is independently inventoried under Prayer.

