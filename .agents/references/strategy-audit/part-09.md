# Player strategy audit ledger (9 of 10)

[Previous: part-08.md](./part-08.md) · [Summary](../strategy-audit.md) · [Next: part-10.md](./part-10.md)

### [Air God Dungeon/Guide · revision 87114](https://wiki.melvoridle.com/index.php?title=Air_God_Dungeon/Guide&oldid=87114)

[air-god-dungeon-guide](../strategies/air-god-dungeon-guide.md). Version not stated.

<a id="air-god-dungeon-guide--rewards"></a>

#### air-god-dungeon-guide:rewards

**Rewards.** Perpetual Haste for Crafting/Fletching; Aeris set for Water (mean 69, 75/95% by 91/192; with Stormsnap 277/576). Deadeye Amulet; 10 gloves → Poison Virulence; 5 swords → Ultima.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:rewards 1d083131104fb3eec74e777f7573ea5040a8fc01ca222480f1107dea726a881e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned. Aeris God Helmet: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.12953367875647667,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Aeris God Platelegs: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.05181347150259067,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Aeris God Platebody: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.015544041450777202,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Aeris God Boots: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.5181347150259067,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Aeris God Gloves: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.25906735751295334,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Aeris Godsword: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.010362694300518135,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Stormsnap: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Aeris","sourceName":"Open: Scroll of Aeris","probability":0.0051813471502590676,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Aeris","quantity":1}]}] | Poison Virulence Gloves: owned=false, discovered=false, captured sources=[{"kind":"upgrade","sourceId":"melvorF:Aeris_God_Gloves","sourceName":"Upgrade from Aeris God Gloves","probability":1,"quantity":1,"gpCost":50000000,"inputs":[{"itemId":"melvorF:Aeris_God_Gloves","quantity":10},{"itemId":"melvorF:Worm_Spike","quantity":100}]},{"kind":"upgrade","sourceId":"melvorF:Worm_Spike","sourceName":"Upgrade from Worm Spike","probability":1,"quantity":1,"gpCost":50000000,"inputs":[{"itemId":"melvorF:Aeris_God_Gloves","quantity":10},{"itemId":"melvorF:Worm_Spike","quantity":100}]}] Perpetual Haste: 50000000 GP, purchased=false, requires 1 melvorF:Air_God_Dungeon clears, modifiers=[{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Crafting"},{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Fletching"}]. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate. Captured item sources are not automatically independent coupon probabilities; derive the full chest/shard process before comparing 69, 91/192 or 277/576 historical clears, and model shop GP/upkeep separately.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="air-god-dungeon-guide--manual"></a>

#### air-god-dungeon-guide:manual

**Standard: manual or risky Melee into Aeris gear.** Skip 35+ h Ancient grind: 35% DR Rune, Infernal/Ancient Claw or Sunset Rapier, then gloves + two other Aeris pieces. Reported 6% / 0.3 deaths per hour → <0.1% (basis unspecified). Paladin vs vambraces conflict; DR IV or Protect Item (loss only), Accuracy Gem optional.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:manual f0f9668d75be593b4cd70913ce79bbf589df685aa5f8924d3d59fdaf8df88157 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Sunset_Rapier: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Ancient_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Infernal_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="air-god-dungeon-guide--idle"></a>

#### air-god-dungeon-guide:idle

**Standard: pre-Aeris Melee idle.** HP level 90 + Dragonfire Shield → 930 HP, 47% gear DR. Dragon Sword/Claw, Sunset Rapier, Ancient/Infernal Claw: 2.80/2.84/3.43/3.70/4.03 scrolls per hour including supplies; 150–200k healing HP/h. Check every wave, not a hypothetical Aeris normal attack.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:idle 5ce5619118bfa12202fa302ae5858cab8f051fe2e372069761d508bd0e9f6e41 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Dragon_Sword: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Dragon_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Sunset_Rapier: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Ancient_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Infernal_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Hardcore owned-set component at level 99** ([state 728](./part-10.md#state-728); combat; Hardcore combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Dragon_Sword: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Dragon_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Sunset_Rapier: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Ancient_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Infernal_Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="air-god-dungeon-guide--infernal"></a>

#### air-god-dungeon-guide:infernal

**Pre-Aeris: Infernal Claw requirements.** Dragon Claw + Ancient Claw + ten Infernal Cores; attend Malcs manually. Try farming Aeris boots/gloves earlier instead.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:infernal 1a2aff75e8c05b9f9c6c4db81282fcaa2df35ddcfb6574e7dbfc76e1d7b38d15 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="air-god-dungeon-guide--trades"></a>

#### air-god-dungeon-guide:trades

**Standard: idle caveats and Atlas suggestion.** At 1,090 HP trade DR for Chapeau Noir and Elite Glory; compare Sandstorm against Signet, Wealth and Blade Echoes. Ring of Malice (m) without Unholy Prayers excludes Barrier. Pure Crystal 2H Axe avoids fragments but loses shield: manual section calls it better, idle section −0.3 to −0.4 chests/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:trades 52e8629d62b33f5c3cc89a00a25f619262b980152a932578cb2eb4b120ed042c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   Pure_Crystal_2H_Axe: exact catalog ID not resolved; no effect inferred | melvorAoD:Ring_of_Malice item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | Accuracy_Gem: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   Pure_Crystal_2H_Axe: exact catalog ID not resolved; no effect inferred | melvorAoD:Ring_of_Malice item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | Accuracy_Gem: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Sandstorm_Ring: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Ring_Of_Wealth: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Aorpheats_Signet_Ring: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Ring_Of_Blade_Echoes: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="air-god-dungeon-guide--scrolls"></a>

#### air-god-dungeon-guide:scrolls

**Standard: late scroll farming.** 99s, HP/DR pets and combat buffs: Big ol Ron (100% loot doubling), Ragnar or Relentless Fury gloves, Max or Infernal cape, Pirate Hook or Elder Crown passive, Diamond Luck, Minotaur + Dragon/Centaur, Whetstone or Monster Hunter; about 32 scrolls/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:scrolls e4e00ab3a810e720117ae05f0b346a888fc05b3d7475571ddd7772ec176ecb58 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:Pirate_Hook item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-200}]}] | Agile_Gem: exact catalog ID not resolved; no effect inferred | melvorD:Leonardo unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorD:FinnTheCat unlocked=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":1}] | melvorF:Erran unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}]
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Big Ron / Max_Skillcape: requested set not assembled (missing Max_Skillcape); no rate claimed | Big Ron / Infernal_Cape: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="air-god-dungeon-guide--hardcore"></a>

#### air-god-dungeon-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** 950 HP, 43% DR, 3 clears/h. 95 HP or 88 + Agility 50 Cliff Balance/Rocky Waters. Ancient shield, Paladin, Silver Diamond, Piety/Stone Skin; not the three-piece relic route.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence air-god-dungeon-guide:hardcore dce2554e7ddccbaae95734b6e8502a6c623ba9dbd929bfa5aff4191016510ed2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Aeris: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Aeris hit 663.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Hardcore owned-set component at level 99** ([state 728](./part-10.md#state-728); combat; Hardcore combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Ancient + Infernal Claw: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Aquarias: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics cap 70 first clear and post-Earth three/four-piece Stage 2 require that mode’s caps and drops. Adventure triangle progression is not simulated.

### [Water God Dungeon/Guide · revision 86592](https://wiki.melvoridle.com/index.php?title=Water_God_Dungeon/Guide&oldid=86592)

[water-god-dungeon-guide](../strategies/water-god-dungeon-guide.md). Version not stated; late-game tables exclude Throne of the Herald gear.

<a id="water-god-dungeon-guide--rewards"></a>

#### water-god-dungeon-guide:rewards

**Rewards.** Expanded Knowledge for Runecrafting/Herblore; Glacia set for Earth and Burning Madness Gloves (75/95% by 91/192), Cloudburst alone 277/576. Warlock Amulet saves food; Warlock Ring damage and Burning Madness; sword for Ultima.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence water-god-dungeon-guide:rewards d89953e0fb83fc8035fdc5fa9d19d31569f3b357f5f23d06bc843ab927c304f0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned. Glacia God Helmet: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.12886597938144329,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Glacia God Platelegs: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.05154639175257732,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Glacia God Platebody: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.015463917525773196,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Glacia God Boots: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.5154639175257731,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Glacia God Gloves: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.25773195876288657,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Glacia Godsword: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.010309278350515464,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Cloudburst Staff: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Glacia","sourceName":"Open: Scroll of Glacia","probability":0.005154639175257732,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Glacia","quantity":1}]}] | Burning Madness Gloves: owned=false, discovered=false, captured sources=[{"kind":"upgrade","sourceId":"melvorF:Glacia_God_Gloves","sourceName":"Upgrade from Glacia God Gloves","probability":1,"quantity":1,"gpCost":50000000,"inputs":[{"itemId":"melvorF:Glacia_God_Gloves","quantity":10},{"itemId":"melvorF:Cursed_Hands","quantity":100}]},{"kind":"upgrade","sourceId":"melvorF:Cursed_Hands","sourceName":"Upgrade from Cursed Hands","probability":1,"quantity":1,"gpCost":50000000,"inputs":[{"itemId":"melvorF:Glacia_God_Gloves","quantity":10},{"itemId":"melvorF:Cursed_Hands","quantity":100}]}] Expanded Knowledge: 50000000 GP, purchased=false, requires 1 melvorF:Water_God_Dungeon clears, modifiers=[{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Runecrafting"},{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Herblore"}]. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate. Captured item sources are not automatically independent coupon probabilities; derive the full chest/shard process before comparing 69, 91/192 or 277/576 historical clears, and model shop GP/upkeep separately.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="water-god-dungeon-guide--starter"></a>

#### water-god-dungeon-guide:starter

**Standard: starter Ranged idle.** 86 Hitpoints, 53% gear DR, ~9 min. Ancient Crossbow debuff and Scaled poison ≥10% faster than (U) Ancient D-hide Shield. Elite Ranged vs FEZ, Wealth/Signet vs Silver Diamond; Emerald vs Diamond Bolts to save Diamonds for luck.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence water-god-dungeon-guide:starter 705b6e9e85ac7494aa8c66dd258f3a18a9d9cf3b3bce9f813ec6b411930e6b05 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted | Accuracy_Gem: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted | Accuracy_Gem: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Scaled_Shield: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.) | Ancient_Dhide_Shield_U: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="water-god-dungeon-guide--ranged"></a>

#### water-god-dungeon-guide:ranged

**Standard: late Ranged farming.** After 100+ clears: Shockwave, Master Slayer and Aeris, 48% gear DR, 17–18 scrolls/h. Prat marginally faster than Max at ~2× ammo; Atlas Engulfing Vortex Longbow faster.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence water-god-dungeon-guide:ranged ac329b3351c2dff8f223ed743aff73ad86148e10d1070eb3fd8939af713d972f -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Ancient_Arrow: exact catalog ID not resolved; no effect inferred | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted | Agile_Gem: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Max_Skillcape: requested set not assembled (missing Max_Skillcape); no rate claimed | Cape_Of_Prat: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="water-god-dungeon-guide--magic"></a>

#### water-god-dungeon-guide:magic

**Standard: late Magic farming.** 1,090 HP, 57% total vs 55% gear DR. Rocky Waters over Lake Swim. Ocean Song needs Shield of Magic Power; 19–20 scrolls/h in combat but Ranged preferred with rune preparation.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence water-god-dungeon-guide:magic 283ec1726801c6fe3fa85d3840056c7cfadb5b3c1c3ec4ecd654148028a37ac5 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Ocean Song, Fire Surge: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.) | Shockwave, Jadestone: requested set not assembled (missing Max_Skillcape); no rate claimed
  - **Planner:** timed roadmap complete, pets partial; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="water-god-dungeon-guide--hardcore"></a>

#### water-god-dungeon-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** 900 HP, 52% DR, ~4 clears/h. HP 90 or 83 + Agility 50. Full Aeris, Fire Cape, Silver Diamond, Scaled, Diamond Bolts, Rigour/Sharp Vision.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence water-god-dungeon-guide:hardcore dbf63747d23a45ff84feced307f2d9c8494aaadd7bf427e739239a78832a3a94 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Glacia: Worst modeled incoming damage exceeds the Auto Eat threshold.); repeat-clear rate unavailable; worst Glacia hit 963.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Hardcore owned-set component at level 99** ([state 728](./part-10.md#state-728); combat; Hardcore combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Aeris + Ancient Crossbow / Diamond: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Norman: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics cap 75 manual Ranged/Melee/Magic and Stage 2 Ruby Bolt progression use its cap and unlock order, not Hardcore’s separate Diamond setup. Adventure not simulated.

### [Earth God Dungeon/Guide · revision 87118](https://wiki.melvoridle.com/index.php?title=Earth_God_Dungeon/Guide&oldid=87118)

[earth-god-dungeon-guide](../strategies/earth-god-dungeon-guide.md). Version not stated.

<a id="earth-god-dungeon-guide--rewards"></a>

#### earth-god-dungeon-guide:rewards

**Rewards.** Master of Nature for Mining/Woodcutting; Terran defensive set, Earth Layered Shield, Guardian Amulet/Ring, Terran Godsword for Ultima.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence earth-god-dungeon-guide:rewards b975d54027afd1c9eb21b3244ce4e3b42b027bd7d3eb3f7a6167a466eee8af70 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unresolved (Earth Guard: Potion or auxiliary spell upkeep is unverified.); repeat-clear rate unavailable; worst Terran hit 1173.00, lowest floor 0.00. Boss chosen magic, Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power, prayers Stone Skin, Safeguard, spell Icicle Volley. No eligible current-save dungeon candidate returned. Terran God Helmet: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Terran","sourceName":"Open: Scroll of Terran","probability":0.12886597938144329,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Terran","quantity":1}]}] | Terran God Platelegs: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Terran","sourceName":"Open: Scroll of Terran","probability":0.05154639175257732,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Terran","quantity":1}]}] | Terran God Platebody: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Terran","sourceName":"Open: Scroll of Terran","probability":0.015463917525773196,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Terran","quantity":1}]}] | Terran God Boots: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Terran","sourceName":"Open: Scroll of Terran","probability":0.5154639175257731,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Terran","quantity":1}]}] | Terran God Gloves: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Terran","sourceName":"Open: Scroll of Terran","probability":0.25773195876288657,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Terran","quantity":1}]}] | Terran Godsword: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Terran","sourceName":"Open: Scroll of Terran","probability":0.010309278350515464,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Terran","quantity":1}]}] Master of Nature: 50000000 GP, purchased=false, requires 1 melvorF:Earth_God_Dungeon clears, modifiers=[{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Mining"},{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Woodcutting"}]. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate. Captured item sources are not automatically independent coupon probabilities; derive the full chest/shard process before comparing 69, 91/192 or 277/576 historical clears, and model shop GP/upkeep separately.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="earth-god-dungeon-guide--first"></a>

#### earth-god-dungeon-guide:first

**Standard: first clears with Magic.** 53% gear DR Glacia + Powerful Wand/Scaled and Gust at 20k accuracy vs faster rune-heavy Cloudburst. Elite Wand from Water Chests; Silver Diamond, Infernal Cape and Dragonfire Shield for DR, Wealth/Signet for loot, FEZ optional.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence earth-god-dungeon-guide:first 20894eddf6e27cfeaf081c3a9663585ee03576db31661e1fab6e226fc3a755b1 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unresolved (Earth Guard: Potion or auxiliary spell upkeep is unverified.); repeat-clear rate unavailable; worst Terran hit 1173.00, lowest floor 0.00. Boss chosen magic, Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power, prayers Stone Skin, Safeguard, spell Icicle Volley. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Powerful Wand + Scaled, Gust: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.) | Cloudburst, Water Surge: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="earth-god-dungeon-guide--stun"></a>

#### earth-god-dungeon-guide:stun

**Standard: first clears — Grasping Roots.** 33% slow and +30% while stunned: 2.9 s vs 3.0 s attack boundary. Use Surge I/II until Otto, Elder Crown, Sand Treaders or all five mastery-20 Ashtar upgrades allow Fury II. Check rune exhaustion.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence earth-god-dungeon-guide:stun ec277a42178097905235bb7d57e83e2012c57f9188e3dd4408a07c293cd1b6b7 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unresolved (Earth Guard: Potion or auxiliary spell upkeep is unverified.); repeat-clear rate unavailable; worst Terran hit 1173.00, lowest floor 0.00. Boss chosen magic, Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power, prayers Stone Skin, Safeguard, spell Icicle Volley. No eligible current-save dungeon candidate returned.   melvorF:Otto unlocked=false modifiers=[{"modifierId":"melvorD:flatAttackInterval","value":-100}] | melvorF:Elder_Crown item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:lifesteal","value":10},{"modifierId":"melvorD:bleedLifesteal","value":100},{"modifierId":"melvorD:flatAttackInterval","value":-100}]}] | melvorF:Sand_Treaders item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-100}]}] | Ashtar: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Powerful Wand / Gust: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.) | Cloudburst / Water Surge: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="earth-god-dungeon-guide--magic"></a>

#### earth-god-dungeon-guide:magic

**Standard: maximized Magic farming.** HP 62+, Cloudburst, DR IV, Water Surge vs cheaper Water Wave with Anguish III/Fury II. ~20 chests/h at Agility/Astrology 99 or ~30 at 120.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence earth-god-dungeon-guide:magic e70973a980988160a225765fdf29753b95140dcc8f9a36d75c76c16239c5ef87 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unresolved (Earth Guard: Potion or auxiliary spell upkeep is unverified.); repeat-clear rate unavailable; worst Terran hit 1173.00, lowest floor 0.00. Boss chosen magic, Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power, prayers Stone Skin, Safeguard, spell Icicle Volley. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Cloudburst Water Surge: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.) | Cloudburst Water Wave: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="earth-god-dungeon-guide--hardcore"></a>

#### earth-god-dungeon-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** 950 HP, 48% DR, ~9.5 clears/h. HP 95 or 88 + Agility 50. Glacia/Fire Cape, Cloudburst, Water Surge, Anguish III, Surge II, Stone Skin/Augury.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence earth-god-dungeon-guide:hardcore 085bea43b14dd475d1203fb15bf5ff12a07d55adb3a1aaa28f234838cfad72ee -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unresolved (Earth Guard: Potion or auxiliary spell upkeep is unverified.); repeat-clear rate unavailable; worst Terran hit 1173.00, lowest floor 0.00. Boss chosen magic, Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power, prayers Stone Skin, Safeguard, spell Icicle Volley. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unresolved (Earth Guard: Potion or auxiliary spell upkeep is unverified.); repeat-clear rate unavailable; worst Terran hit 1173.00, lowest floor 0.00. Boss chosen magic, Staff of Air, Elder Crown, Climbing Boots, Burning Madness Ring, Shield of Magic Power, prayers Stone Skin, Safeguard, spell Icicle Volley. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Hardcore owned-set component at level 99** ([state 728](./part-10.md#state-728); combat; Hardcore combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Glacia + Cloudburst: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.)
  - **Planner:** timed roadmap complete, pets partial; Erran: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** The three manual cap 80 choices, uncertain Acolyte/Adept Lobster ordering and Stage 2 wand figures are Ancient Relics only. Adventure not simulated.

### [Fire God Dungeon/Guide · revision 86815](https://wiki.melvoridle.com/index.php?title=Fire_God_Dungeon/Guide&oldid=86815)

[fire-god-dungeon-guide](../strategies/fire-god-dungeon-guide.md). Version not stated.

<a id="fire-god-dungeon-guide--rewards"></a>

#### fire-god-dungeon-guide:rewards

**Rewards.** Art of Control for Cooking/Firemaking/Smithing; Ragnar damage, Big ol Ron doubling, Ragnar Godsword for Ultima; Fighter Ring/Amulet replaceable.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence fire-god-dungeon-guide:rewards 70ea7ef9aeceb5eb8670851ce882ff81b348349fb5b48c0a8a9103455bd63d50 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned. Ragnar God Helmet: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Ragnar","sourceName":"Open: Scroll of Ragnar","probability":0.12886597938144329,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Ragnar","quantity":1}]}] | Ragnar God Platelegs: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Ragnar","sourceName":"Open: Scroll of Ragnar","probability":0.05154639175257732,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Ragnar","quantity":1}]}] | Ragnar God Platebody: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Ragnar","sourceName":"Open: Scroll of Ragnar","probability":0.015463917525773196,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Ragnar","quantity":1}]}] | Ragnar God Boots: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Ragnar","sourceName":"Open: Scroll of Ragnar","probability":0.5154639175257731,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Ragnar","quantity":1}]}] | Ragnar God Gloves: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Ragnar","sourceName":"Open: Scroll of Ragnar","probability":0.25773195876288657,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Ragnar","quantity":1}]}] | Ragnar Godsword: owned=false, discovered=false, captured sources=[{"kind":"chest","sourceId":"melvorF:Scroll_of_Ragnar","sourceName":"Open: Scroll of Ragnar","probability":0.010309278350515464,"quantity":1,"inputs":[{"itemId":"melvorF:Scroll_of_Ragnar","quantity":1}]}] Art of Control: 50000000 GP, purchased=false, requires 1 melvorF:Fire_God_Dungeon clears, modifiers=[{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Cooking"},{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Firemaking"},{"modifierId":"melvorD:skillInterval","value":-15,"skillId":"melvorD:Smithing"}]. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate. Captured item sources are not automatically independent coupon probabilities; derive the full chest/shard process before comparing 69, 91/192 or 277/576 historical clears, and model shop GP/upkeep separately.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="fire-god-dungeon-guide--manual"></a>

#### fire-god-dungeon-guide:manual

**Standard: manual Magic first clear.** Get Art of Control before idle gear. Slicing Winds/Gust at 20k, Elite/Powerful wand × Scaled/Dragonfire shield. Dragon/Witch bonuses but not synergy on Ancient Magick.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence fire-god-dungeon-guide:manual 4df7a25b1584465ca9405528edae72fa831c305c825beac77e1fe33b40a78575 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Magic_Wand_Powerful / Slicing Winds: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.) | Magic_Wand_Elite / Slicing Winds: repeat-clear rate unavailable; unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.); unresolved (Attack damage or effects have not been verified.)
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="fire-god-dungeon-guide--idle"></a>

#### fire-god-dungeon-guide:idle

**Standard: Ranged idle.** 55% gear DR Aeris with Ancient Crossbow/Dragonfire, Diamond Luck and Stone Skin; check full course rather than assume a universal HP minimum.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence fire-god-dungeon-guide:idle f5a50f27ac4e87d13fcad16ed63176a625df95cad3532b4ae97afc245e66fcd6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Aeris, Ancient Crossbow/Dragonfire: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.)
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="fire-god-dungeon-guide--ranged"></a>

#### fire-god-dungeon-guide:ranged

**Standard: maximized farming — Ranged.** 99s, HP/DR pets and buffs: 49% gear DR Shockwave, Wasteful Ring, Chapeau Noir. 12–13 scrolls/h, Prat marginally faster than Max at >2× ammo.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence fire-god-dungeon-guide:ranged ebe658a8051470e54763b87da19c57b792184c352e537c2af3d3b14c1cfa9ce0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorD:Leonardo unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorD:FinnTheCat unlocked=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":1}] | melvorF:Erran unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Max_Skillcape: requested set not assembled (missing Max_Skillcape); no rate claimed | Cape_Of_Prat: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.)
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="fire-god-dungeon-guide--magic"></a>

#### fire-god-dungeon-guide:magic

**Standard: maximized farming — Magic.** 1,040 HP, 68% DR vs 55% gear DR. Ocean Song and Shield of Magic Power, DR IV over Diamond Luck, 21–22 scrolls/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence fire-god-dungeon-guide:magic eb435f51ea03caea644b18e30f0e987a89e2d9d39861118116dec827c13f0f9c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Standard owned-set component at level 99** ([state 726](./part-10.md#state-726); combat; Standard combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Ocean Song, Fire Surge: repeat-clear rate unavailable; unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.); unresolved (Potion or auxiliary spell upkeep is unverified.) | Shockwave, Jadestone: requested set not assembled (missing Max_Skillcape); no rate claimed
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="fire-god-dungeon-guide--hardcore"></a>

#### fire-god-dungeon-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** 1,040 HP, 68% DR, Agility 50, DR IV. Aeris, Ancient Crossbow/Scaled, Diamond Bolts, Stone Skin; ~4 clears/h.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence fire-god-dungeon-guide:hardcore cd1ab843b33e00626d1c2e33204b94957a401413ee252051331e78bebfadd3eb -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Ragnar: A reachable incoming hit is lethal from full HP.); repeat-clear rate unavailable; worst Ragnar hit 1235.00, lowest floor 0.00. Boss chosen ranged, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Safeguard, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}]
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - **coverage:** This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Directed Hardcore owned-set component at level 99** ([state 728](./part-10.md#state-728); combat; Hardcore combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.). Aeris + Ancient Crossbow / Diamond: repeat-clear rate unavailable; unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unresolved (Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.); unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.)
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Actual timed-state eligible methods: No eligible current-save dungeon candidate returned.
  - **coverage:** Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="fire-god-dungeon-guide--wasteful-ring"></a>

#### fire-god-dungeon-guide:wasteful-ring

**Standard: maximized Ranged farming — Wasteful Ring swap.** Wasteful Ring alters idle threshold and food efficiency; compare the actual active ring and the planner’s potential virtual ring swap.

**Inputs:** Standard combat checkpoint, 990 HP, Auto Eat III; only actual banked versus equipped ring differs. Ragnar, same owned melee component, no prayer.

**Output:** Auto Eat floor, incoming peak, idle classification, food HP/h and actual timed/current Fire choice.. **Code:** save/modifiers.ts: collectActiveModifiers; save/game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: buildVirtualCombatLoadout and evaluateDetailedMonsterFight; current-combat-methods.ts.

<!-- evidence fire-god-dungeon-guide:wasteful-ring efe4fb85bbf68d1905e4f54f4bc3bb6707daa171f675db26864ebaf2bab31fe6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Before correction (separate measurement):** Combat checkpoint, Auto Eat III, 990 HP against Ragnar. The banked-ring control gave 396 HP for both virtual sets; wearing it on import gave 445.5 HP for both. The virtual swap was ignored. [Conditional gear](../conditional-gear.md).

**Evidence:** Wasteful Ring is eligible in Ring or Passive: +5 threshold points, −25 efficiency points, no equipment stats. [v1.3.1 item](https://wiki.melvoridle.com/index.php?title=Wasteful_Ring&oldid=59682).

- **banked** ([state 729](./part-10.md#state-729); combat; Combat checkpoint, Standard, all Auto Eat tiers purchased, 990 base HP; Wasteful Ring in bank, Shark equipped. Other checkpoint gear and levels retained.). Ragnar: active=40.00%/100.00%; virtual no-ring threshold=396.00 HP, peak=1212.00, eligibility=unsafe (A reachable incoming hit is lethal from full HP.); virtual ring threshold=445.50 HP, peak=1212.00, eligibility=unsafe (A reachable incoming hit is lethal from full HP.). Virtual comparison changes only the ring slot, not the saved state.
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Current-save methods: No eligible current-save dungeon candidate returned.
  - **evidence:** Compare both active states and virtual swaps against 40%/100% without the ring and 45%/75% with it. If the candidate threshold or upkeep follows the saved rather than virtual ring, its idle classification, food supply and timed recommendation may change; inspect the actual chosen loadout and repeat after an independently verified correction. No blanket recommendation is inferred.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **equipped** ([state 730](./part-10.md#state-730); combat; Combat checkpoint, Standard, all Auto Eat tiers purchased, 990 base HP; Wasteful Ring equipped in Ring, Shark equipped. Other checkpoint gear and levels retained.). Ragnar: active=45.00%/75.00%; virtual no-ring threshold=396.00 HP, peak=1212.00, eligibility=unsafe (A reachable incoming hit is lethal from full HP.); virtual ring threshold=445.50 HP, peak=1212.00, eligibility=unsafe (A reachable incoming hit is lethal from full HP.). Virtual comparison changes only the ring slot, not the saved state.
  - **Planner:** timed roadmap complete, pets partial; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Current-save methods: No eligible current-save dungeon candidate returned.
  - **evidence:** Compare both active states and virtual swaps against 40%/100% without the ring and 45%/75% with it. If the candidate threshold or upkeep follows the saved rather than virtual ring, its idle classification, food supply and timed recommendation may change; inspect the actual chosen loadout and repeat after an independently verified correction. No blanket recommendation is inferred.
  - **Limits:** pets cutoff or not run; Cape blocked: Combat food, rune and prayer resupply rates are not individually verified.; The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics 85 cap, staged Aeris/Glacia/Terran farming and manual Ranged, Magic and Melee (including potion exception) are mode-specific. Adventure not simulated.

### [Into the Mist/Guide · revision 86888](https://wiki.melvoridle.com/index.php?title=Into_the_Mist/Guide&oldid=86888)

[into-the-mist-guide](../strategies/into-the-mist-guide.md). Version not stated.

<a id="into-the-mist-guide--unlock"></a>

#### into-the-mist-guide:unlock

**Rewards and timing; manual preparation.** Slayer 90, Fire clear and Dungeon Equipment Swapping. Unlock Passive on clear 1 and Pablo on clear 5. Consider finishing 40 Master tasks in Perilous Peaks before Dark Waters joins Auto Slayer.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-mist-guide:unlock 7204b23f51094aaefb1d4f799de5041f78b411cc083377a0946090246a1f2225 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="into-the-mist-guide--waves"></a>

#### into-the-mist-guide:waves

**All applicable modes: manual first clear.** Suggested 85 offensive/defensive levels (10–20 less may work), 950 HP, Prayer 95. Twenty random Afflicted enemies: Ancient Magic vs triangle switching; no normal area effects. 70% stacks per completed attack down to half HP. Whale, Diamond Luck, matching Dragon pair, Whetstone; avoid Protect Item and costly course changes.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-mist-guide:waves a1a515f7c52d7b8206c55c90cfdd2af4919b59ef6316d70ade16579f2ac20182 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:Whetstone item=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:meleeMaxHit","value":5}] statModifiers=[] conditional=[] | melvorF:Wizards_Scroll item=[{"modifierId":"melvorD:runePreservationChance","value":10}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:Whetstone item=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:meleeMaxHit","value":5}] statModifiers=[] conditional=[] | melvorF:Wizards_Scroll item=[{"modifierId":"melvorD:runePreservationChance","value":10}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:Whetstone item=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:meleeMaxHit","value":5}] statModifiers=[] conditional=[] | melvorF:Wizards_Scroll item=[{"modifierId":"melvorD:runePreservationChance","value":10}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:Whetstone item=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:meleeMaxHit","value":5}] statModifiers=[] conditional=[] | melvorF:Wizards_Scroll item=[{"modifierId":"melvorD:runePreservationChance","value":10}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="into-the-mist-guide--melee"></a>

#### into-the-mist-guide:melee

**Mysterious Figure phase 1.** Match Melee; fast one-handers clear Mark, Protect from Melee vs Piety against Reap and Return, Cursed Edge risk. Slower godswords need attention; avoid Ultima with Blade Echoes. Idle <2.6 s and 600 peak at half HP: 1,000/1,040/1,070/1,100 HP → DR 67/66/65/64%, Wasteful 63/61/60/59%.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-mist-guide:melee 7204b23f51094aaefb1d4f799de5041f78b411cc083377a0946090246a1f2225 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="into-the-mist-guide--ranged"></a>

#### into-the-mist-guide:ranged

**Mysterious Figure phase 2.** Match Ranged; consecutive Shadowsteps and Mark make Stormsnap shield loss risky. Idle 772 peak at half HP: 1,000/1,040/1,070/1,100 HP → DR 75/74/73/72%, Wasteful 71/70/69/68%.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-mist-guide:ranged 7204b23f51094aaefb1d4f799de5041f78b411cc083377a0946090246a1f2225 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="into-the-mist-guide--magic"></a>

#### into-the-mist-guide:magic

**Ahrenia phase 3.** Match Magic. Incinerate/Gust/Slicing Winds at 33,333 accuracy before −40% Shadow Burst, DR vs Luck, or Cloudburst/Water Surge; Ignite/Quake during rising DR. Idle 800 peak at half HP: 1,000/1,040/1,070/1,100 HP → DR 75/74/74/73%, Wasteful 72/71/70/70%.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-mist-guide:magic 119ecdc043f2c358b3d57adacfdf19605ed73354f0a15e0dfa4f70c0f1679898 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. Magicburn_Shield: exact catalog ID not resolved; no effect inferred | Malevolent_Ward_Shield: exact catalog ID not resolved; no effect inferred | Silver_Magic_Band: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. Magicburn_Shield: exact catalog ID not resolved; no effect inferred | Malevolent_Ward_Shield: exact catalog ID not resolved; no effect inferred | Silver_Magic_Band: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. Magicburn_Shield: exact catalog ID not resolved; no effect inferred | Malevolent_Ward_Shield: exact catalog ID not resolved; no effect inferred | Silver_Magic_Band: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Into the Mist: 23 listed waves; unavailable melvorF:RandomITM, melvorF:MysteriousFigurePhase1, melvorF:MysteriousFigurePhase2. No eligible current-save dungeon candidate returned. Magicburn_Shield: exact catalog ID not resolved; no effect inferred | Malevolent_Ward_Shield: exact catalog ID not resolved; no effect inferred | Silver_Magic_Band: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; Pablo: unavailable: repeated dungeon farming is not proven idle-safe..
  - **evidence:** The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** PC keys and flee controls are interaction instructions; Ancient Relics Slayer exemption and Smithing Lesser Relic require its rules. Manual interruption and Mark timing remain safety blockers, not idle guarantees.

### [Underwater City/Guide · revision 86748](https://wiki.melvoridle.com/index.php?title=Underwater_City/Guide&oldid=86748)

[underwater-city-guide](../strategies/underwater-city-guide.md). Version not stated

<a id="underwater-city-guide--post-throne"></a>

#### underwater-city-guide:post-throne

**Standard: post-Throne set 1.** HP 120, Shade Summon, (B) Terran, Agile Wings, Earth Layered/Devouring Shield, Spider/Spectre; active swaps, ~27 clears/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence underwater-city-guide:post-throne 4d806b2e279cf557cadea8e07d7a836883bed2cdd399ee8a9a546803daaa6b7b -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorAoD:Underwater_City is absent from the base-only capture. Agile_Wings_Rapier: exact catalog ID not resolved; no effect inferred | Hood_of_Shade_Summon: exact catalog ID not resolved; no effect inferred | Gloves_of_Greater_Shade_Summon: exact catalog ID not resolved; no effect inferred | melvorAoD:Knights_Summoning_Defender item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:summoningAttackInterval","value":-10},{"modifierId":"melvorD:flatResistance","value":-3,"damageTypeId":"melvorD:Normal"}]}] | melvorAoD:Devouring_Barrier_Shield item=[{"modifierId":"melvorD:barrierSummonDamage","value":30},{"modifierId":"melvorD:flatBarrierSummonDamage","value":3}] statModifiers=[] conditional=[] | melvorAoD:Siphoning_Barrier_Gem item=[{"modifierId":"melvorD:barrierSummonDamage","value":25},{"modifierId":"melvorD:flatBarrierSummonDamage","value":3.5}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="underwater-city-guide--pre-darkness"></a>

#### underwater-city-guide:pre-darkness

**Standard: pre/post Impending Darkness set 2.** HP 99, Terran (B), Tidal Edge vs Infernal Claw, Tortoise/Dragon; 8.5 vs 4.2 baseline, 2.8 unupgraded, 6.6 Ultima + FEZ, unreconciled.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence underwater-city-guide:pre-darkness fa2cc18a074a7bb2d8120343ff7abe96fb0102ccd11c6ca2bb4d1ce4dcb7eff6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorAoD:Underwater_City is absent from the base-only capture. Tidal_Edge: exact catalog ID not resolved; no effect inferred | Infernal_Claw: exact catalog ID not resolved; no effect inferred | Ultima_Godsword: exact catalog ID not resolved; no effect inferred | melvorAoD:Devouring_Barrier_Shield item=[{"modifierId":"melvorD:barrierSummonDamage","value":30},{"modifierId":"melvorD:flatBarrierSummonDamage","value":3}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics rush, wave sets and upgrade-first use its cap/relics; this Atlas Barrier dungeon reward is expansion-only.

### [Impending Darkness Event/Guide · revision 87221](https://wiki.melvoridle.com/index.php?title=Impending_Darkness_Event/Guide&oldid=87221)

[impending-darkness-event-guide](../strategies/impending-darkness-event-guide.md). Version not stated

<a id="impending-darkness-event-guide--event"></a>

#### impending-darkness-event-guide:event

**Event mechanics; area order.** Unhallowed → Dark Waters → Shrouded → Perilous five times, boosted last enemies, four Bane then Instrument of Fear. Controlled Affliction starts +500 HP/30%, +500/+5 points each round. Keep Slayer/Max cape. One-clear rewards, not sustained farming.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence impending-darkness-event-guide:event a89dfc4ae572b3fbcb82f754c1bca35a9bcf0e471ff352faaa30480b12c6a928 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   No named cross-game equipment, pet, obstacle or point was supplied for this section.
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="impending-darkness-event-guide--wasteland"></a>

#### impending-darkness-event-guide:wasteland

**No Atlas — 100% area negation; area tactics.** Master Slayer head/chest and spare head in passive, Hunter’s Ring, Slayer cape and Pillar; keep triangle advantage, protect against style, eat to full for bleeding Savage Spike. Greater Skeletal Dragon: Ocean Song + Earth Layered instead of Cloudburst. Map II frees slots.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence impending-darkness-event-guide:wasteland 06fbb24063f4d45c4a8922fd09d1d894c982b292981203cef279bf7adee3d673 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="impending-darkness-event-guide--atlas"></a>

#### impending-darkness-event-guide:atlas

**Atlas owned — 100% area negation.** Perilous Peaks (19,9) adds 20 points for Elite replacing Master. If Master owned swap Hunter’s → Wasteful. Longbow vs Shockwave; optional gems and Map II.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence impending-darkness-event-guide:atlas 97d493b8b9db460c63fd158e4450d8341f45f7aea63b20ea25d36338e58cbcec -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Accuracy_Gem: exact catalog ID not resolved; no effect inferred | Agile_Gem: exact catalog ID not resolved; no effect inferred | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Accuracy_Gem: exact catalog ID not resolved; no effect inferred | Agile_Gem: exact catalog ID not resolved; no effect inferred | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Accuracy_Gem: exact catalog ID not resolved; no effect inferred | Agile_Gem: exact catalog ID not resolved; no effect inferred | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Accuracy_Gem: exact catalog ID not resolved; no effect inferred | Agile_Gem: exact catalog ID not resolved; no effect inferred | melvorTotH:Explorers_Map_II item=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":25},{"modifierId":"melvorD:skillXP","value":5,"skillId":"melvorD:Slayer"},{"modifierId":"melvorD:currencyGain","value":8,"currencyId":"melvorD:SlayerCoins"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="impending-darkness-event-guide--areas"></a>

#### impending-darkness-event-guide:areas

**Optional area DPS sets; Dark Waters, Shrouded Badlands, Perilous Peaks.** Keep full negation vs 40% swap: Master head or Atlas god helm; damage rings, Elder Crown, Hunter passive if +5% area modifier. Keep cape; swap Power shields when awarded. Protect from Ranged vs Rokken stun, offensive style prayers elsewhere. Prefer Peaks last with protected hit chance.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence impending-darkness-event-guide:areas ff46f17a0f96a56f8ac559916827b5e0af91ba1263a083ea3949275ac9e69b5e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorAoD:PerilousPeaks point (19,0), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":20},{"modifierId":"melvorD:currencyGain","value":-40,"currencyId":"melvorD:SlayerCoins"}]; active position not asserted | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="impending-darkness-event-guide--bane"></a>

#### impending-darkness-event-guide:bane

**Bane — zero-negation sets, abilities and eating methods.** Match random style with protection; FEZ across sets, Ultima Slash vs Stab or Claw/Tidal; ranged reroll without Shockwave (Atlas longbow exception disputed); Incinerate → Ocean Song. Eat after attacks, before sleep at ~60%, Fragile Mind and Overwhelming Power; watch consecutive Mist Walk. Check 90→50% HP.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence impending-darkness-event-guide:bane 089dae9486039782150843c3876e4c74b788df65e4b8ed2201c2377cf46d1631 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | melvorF:Ring_Of_Power item=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5}] statModifiers=[] conditional=[] | melvorTotH:Summoning_Familiar_Fox item=[{"modifierId":"melvorD:summoningMaxHit","value":5},{"modifierId":"melvorD:skillInterval","value":-5,"skillId":"melvorD:Summoning"}] statModifiers=[] conditional=[] | melvorF:Summoning_Familiar_Unicorn item=[{"modifierId":"melvorD:hitpointRegeneration","value":50}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | melvorF:Ring_Of_Power item=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5}] statModifiers=[] conditional=[] | melvorTotH:Summoning_Familiar_Fox item=[{"modifierId":"melvorD:summoningMaxHit","value":5},{"modifierId":"melvorD:skillInterval","value":-5,"skillId":"melvorD:Summoning"}] statModifiers=[] conditional=[] | melvorF:Summoning_Familiar_Unicorn item=[{"modifierId":"melvorD:hitpointRegeneration","value":50}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | melvorF:Ring_Of_Power item=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5}] statModifiers=[] conditional=[] | melvorTotH:Summoning_Familiar_Fox item=[{"modifierId":"melvorD:summoningMaxHit","value":5},{"modifierId":"melvorD:skillInterval","value":-5,"skillId":"melvorD:Summoning"}] statModifiers=[] conditional=[] | melvorF:Summoning_Familiar_Unicorn item=[{"modifierId":"melvorD:hitpointRegeneration","value":50}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | melvorF:Ring_Of_Power item=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5}] statModifiers=[] conditional=[] | melvorTotH:Summoning_Familiar_Fox item=[{"modifierId":"melvorD:summoningMaxHit","value":5},{"modifierId":"melvorD:skillInterval","value":-5,"skillId":"melvorD:Summoning"}] statModifiers=[] conditional=[] | melvorF:Summoning_Familiar_Unicorn item=[{"modifierId":"melvorD:hitpointRegeneration","value":50}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="impending-darkness-event-guide--buffs"></a>

#### impending-darkness-event-guide:buffs

**Preparation, modifiers and area-specific tactics.** Whale and Diamond Luck vs Waterfall Crossing (−100 HP) + DR IV. Compare combat course, expanded obstacles, Ashtar and Incinerate at 20k. Prefer status immunity, max hit/−HP, hit/accuracy, then HP/−hit over poison, DR/evasion, burn, slow, area boosts, damage/speed, Affliction/lifesteal and recurring heals.

**Inputs:** Pinned source; Both only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence impending-darkness-event-guide:buffs ae286607441750af5443d91de0a6bdb95672eb50a4b1d7213ae335b5e881f5a7 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:BoulderTrap built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":-20}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:FrozenMaze built=false modifiers=[{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-100},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:flatPrayerPointCost","value":-3},{"modifierId":"melvorD:runePreservationChance","value":-20},{"modifierId":"melvorD:ammoPreservationChance","value":-20}] | melvorTotH:BoulderBalance built=false modifiers=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:accuracyRating","value":-20}] | melvorTotH:RopeTrap built=false modifiers=[{"modifierId":"melvorD:damageDealtToBosses","value":8},{"modifierId":"melvorD:masteryXP","value":-10,"realmId":"melvorD:Melvor"}] | melvorTotH:FreezingClimb built=false modifiers=[{"modifierId":"melvorD:evasion","value":30},{"modifierId":"melvorD:accuracyRating","value":30},{"modifierId":"melvorD:damageDealtToMonstersInArea","value":15,"categoryId":"melvorD:Dungeons"},{"modifierId":"melvorD:currencyGainFromCombat","value":-150,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:combatLootDoublingChance","value":-6}] | melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}] | Ashtar: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:BoulderTrap built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":-20}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:FrozenMaze built=false modifiers=[{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-100},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:flatPrayerPointCost","value":-3},{"modifierId":"melvorD:runePreservationChance","value":-20},{"modifierId":"melvorD:ammoPreservationChance","value":-20}] | melvorTotH:BoulderBalance built=false modifiers=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:accuracyRating","value":-20}] | melvorTotH:RopeTrap built=false modifiers=[{"modifierId":"melvorD:damageDealtToBosses","value":8},{"modifierId":"melvorD:masteryXP","value":-10,"realmId":"melvorD:Melvor"}] | melvorTotH:FreezingClimb built=false modifiers=[{"modifierId":"melvorD:evasion","value":30},{"modifierId":"melvorD:accuracyRating","value":30},{"modifierId":"melvorD:damageDealtToMonstersInArea","value":15,"categoryId":"melvorD:Dungeons"},{"modifierId":"melvorD:currencyGainFromCombat","value":-150,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:combatLootDoublingChance","value":-6}] | melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}] | Ashtar: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Standard, manual disallowed** ([state 725](./part-10.md#state-725); combat; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:BoulderTrap built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":-20}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:FrozenMaze built=false modifiers=[{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-100},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:flatPrayerPointCost","value":-3},{"modifierId":"melvorD:runePreservationChance","value":-20},{"modifierId":"melvorD:ammoPreservationChance","value":-20}] | melvorTotH:BoulderBalance built=false modifiers=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:accuracyRating","value":-20}] | melvorTotH:RopeTrap built=false modifiers=[{"modifierId":"melvorD:damageDealtToBosses","value":8},{"modifierId":"melvorD:masteryXP","value":-10,"realmId":"melvorD:Melvor"}] | melvorTotH:FreezingClimb built=false modifiers=[{"modifierId":"melvorD:evasion","value":30},{"modifierId":"melvorD:accuracyRating","value":30},{"modifierId":"melvorD:damageDealtToMonstersInArea","value":15,"categoryId":"melvorD:Dungeons"},{"modifierId":"melvorD:currencyGainFromCombat","value":-150,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:combatLootDoublingChance","value":-6}] | melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}] | Ashtar: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Hardcore, manual disallowed** ([state 727](./part-10.md#state-727); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.; strict idle configuration). Owned automatic component: eligibility unsafe (Multi-phase event effects and equipment switches are not verified.); repeat-clear rate unavailable; worst Spiked Red Claw hit 1121.00, lowest floor 0.00. Boss chosen melee, Sunset Rapier, Shield of Magic Power, Elder Crown, Climbing Boots, Burning Madness Ring, Blazing Lantern, prayers Stone Skin, Piety, spell none. No eligible current-save dungeon candidate returned.   melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:BoulderTrap built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":-20}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:FrozenMaze built=false modifiers=[{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-100},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:flatPrayerPointCost","value":-3},{"modifierId":"melvorD:runePreservationChance","value":-20},{"modifierId":"melvorD:ammoPreservationChance","value":-20}] | melvorTotH:BoulderBalance built=false modifiers=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:accuracyRating","value":-20}] | melvorTotH:RopeTrap built=false modifiers=[{"modifierId":"melvorD:damageDealtToBosses","value":8},{"modifierId":"melvorD:masteryXP","value":-10,"realmId":"melvorD:Melvor"}] | melvorTotH:FreezingClimb built=false modifiers=[{"modifierId":"melvorD:evasion","value":30},{"modifierId":"melvorD:accuracyRating","value":30},{"modifierId":"melvorD:damageDealtToMonstersInArea","value":15,"categoryId":"melvorD:Dungeons"},{"modifierId":"melvorD:currencyGainFromCombat","value":-150,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:combatLootDoublingChance","value":-6}] | melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}] | Ashtar: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics points to the Atlas table already covered; its mode-specific progression, device controls and menu navigation are not estimator outputs.

### [Ancient Sanctuary/Guide · revision 86395](https://wiki.melvoridle.com/index.php?title=Ancient_Sanctuary/Guide&oldid=86395)

[ancient-sanctuary-guide](../strategies/ancient-sanctuary-guide.md). Version not stated

<a id="ancient-sanctuary-guide--early"></a>

#### ancient-sanctuary-guide:early

**Standard: early melee idle clear.** Attack/Strength/Defence 90, HP 91, Prayer 95, Ultima/Terran, DR IV, Ring of Power, ~6–8.5 min. Below Agility 99: HP 93 and Wasteful (slot unspecified); without DR IV manual.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence ancient-sanctuary-guide:early 6949e95211ff919352d365bac39924ad1d88ae9a5026bcd5a5231c8513133645 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Ancient_Sanctuary is absent from the base-only capture. melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:RockyWaters built=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":5}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}] | melvorTotH:FreezingRafting built=false modifiers=[{"modifierId":"melvorD:autoEatThreshold","value":3},{"modifierId":"melvorD:autoEatEfficiency","value":15},{"modifierId":"melvorD:skillInterval","value":-10,"skillId":"melvorD:Cooking"},{"modifierId":"melvorD:basePrimaryProductQuantity","value":-20,"skillId":"melvorD:Farming"}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="ancient-sanctuary-guide--hardcore"></a>

#### ancient-sanctuary-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** HP level 108, 1,190 HP, 77% DR, Agility 99, Ultima/Terran, Guardian Ring and Guardian Amulet passive, DR IV, ~6 clears/h.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence ancient-sanctuary-guide:hardcore e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Ancient_Sanctuary and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics relic 5 combinations and Adventure outside supported mode. Expansion dungeon clear not Base Game completion.

- **Excluded: Mode and objective exclusions.** Ancient Relics relic 5 combinations and Adventure outside supported mode. Expansion dungeon clear not Base Game completion.

### [Underground Lava Lake/Guide · revision 86412](https://wiki.melvoridle.com/index.php?title=Underground_Lava_Lake/Guide&oldid=86412)

[underground-lava-lake-guide](../strategies/underground-lava-lake-guide.md). Version not stated

<a id="underground-lava-lake-guide--rush"></a>

#### underground-lava-lake-guide:rush

**Manual rush to Lightning Region.** Manual first clear opens Lightning Region sooner; no independent gear or HP floor stated.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence underground-lava-lake-guide:rush e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Underground_Lava_Lake and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics adaptation and Adventure outside supported mode; expansion dungeon objective excluded.

<a id="underground-lava-lake-guide--magic"></a>

#### underground-lava-lake-guide:magic

**Standard: early Magic idle.** 1,110 HP, 67% DR, HP 100, Prayer 95, Agility 80. Ocean Song/Power shield with Poison Pods or Fire Surge/Battleheart+Augury vs Cloudburst/Water Surge/Battleheart+Stone Skin. Yak/Dragon negates Burn Lifesteal.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence underground-lava-lake-guide:magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Underground_Lava_Lake and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics adaptation and Adventure outside supported mode; expansion dungeon objective excluded.

<a id="underground-lava-lake-guide--hardcore"></a>

#### underground-lava-lake-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** 1,190 HP, 64% DR, HP 108, Agility 99; Cloudburst/Water Surge, DR IV, Guardian Ring, Elder Crown passive; ~5 clears/h.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence underground-lava-lake-guide:hardcore e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Underground_Lava_Lake and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics adaptation and Adventure outside supported mode; expansion dungeon objective excluded.

- **Excluded: Mode and objective exclusions.** Ancient Relics adaptation and Adventure outside supported mode; expansion dungeon objective excluded.

### [Lightning Region/Guide · revision 86590](https://wiki.melvoridle.com/index.php?title=Lightning_Region/Guide&oldid=86590)

[lightning-region-guide](../strategies/lightning-region-guide.md). Version not stated

<a id="lightning-region-guide--baseline"></a>

#### lightning-region-guide:baseline

**Standard: Shockwave and Shield of Ranged Power.** HP 111, Ranged/Magic/Prayer 110, Agility/Astrology 80, Summoning 90 marks 4/3, DR IV; Shocked 2% DR ×10 plus Intimidation 13%; reported 0.0001 deaths/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lightning-region-guide:baseline 7e16521fba3d6810dca9340a27f0782df36da33f671eaa35bbd40a7e70d6cb96 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Lightning_Region is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted | melvorAoD:ShimmeringOasis point (17,6), modifiers=[{"modifierId":"melvorD:autoEatEfficiency","value":-50},{"modifierId":"melvorD:autoEatThreshold","value":2}]; active position not asserted | melvorAoD:SandCoveredTreasure point (31,2), modifiers=[]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="lightning-region-guide--shield"></a>

#### lightning-region-guide:shield

**Standard: Earth Layered Shield swap.** Earth Layered Shield instead of Power shield: slower, guide says no deaths.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lightning-region-guide:shield e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Lightning_Region and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics manual cap/relic restrictions and Adventure outside model; expansion dungeon completion excluded.

<a id="lightning-region-guide--longbow"></a>

#### lightning-region-guide:longbow

**Standard: Engulfing Vortex Longbow swap.** Longbow + Ancient Arrows, Power shield passive; guide says double kill speed and no deaths.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lightning-region-guide:longbow 024e5cb7041d9d6f078edf3b2987c816ae00536931bb05a31d393b1e3426f3a9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Lightning_Region is absent from the base-only capture. Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Ancient_Arrow: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="lightning-region-guide--hardcore"></a>

#### lightning-region-guide:hardcore

**Ancient Relics, Hardcore and Adventure — separate idle.** HP 109, Agility 99, 1,248 HP, 90% DR, DR IV, Shockwave/Earth Layered, Barrage, Centaur/Yak, Superior Gods; ~1.5 clears/h. Source calls it Base Game despite expansion gear.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lightning-region-guide:hardcore e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Lightning_Region and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics manual cap/relic restrictions and Adventure outside model; expansion dungeon completion excluded.

- **Excluded: Mode and objective exclusions.** Ancient Relics manual cap/relic restrictions and Adventure outside model; expansion dungeon completion excluded.

### [Lair of the Spider Queen/Guide · revision 87032](https://wiki.melvoridle.com/index.php?title=Lair_of_the_Spider_Queen/Guide&oldid=87032)

[lair-of-the-spider-queen-guide](../strategies/lair-of-the-spider-queen-guide.md). Version not stated

<a id="lair-of-the-spider-queen-guide--mage"></a>

#### lair-of-the-spider-queen-guide:mage

**Standard: mage boss only.** HP 114, Ranged/Magic/Prayer 110, Defence 100, Agility/Astrology 80, marks 4/3, Leonardo/Erran; run from melee and ranged bosses (~1 h first kill), not idle.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lair-of-the-spider-queen-guide:mage 8d07db0089f194c70049e1e3a733686cff51b61d093247e6267a8a4438bdb7c0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Lair_Of_The_Spider_Queen is absent from the base-only capture. melvorD:Leonardo unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:Erran unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorAoD:ShimmeringOasis point (17,6), modifiers=[{"modifierId":"melvorD:autoEatEfficiency","value":-50},{"modifierId":"melvorD:autoEatThreshold","value":2}]; active position not asserted | melvorAoD:SandCoveredTreasure point (31,2), modifiers=[]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="lair-of-the-spider-queen-guide--upgrades"></a>

#### lair-of-the-spider-queen-guide:upgrades

**Standard: Things that greatly impact KPH.** Source increments Agility 120 +2; HP117/Prayer118 +1.5; Astrology 120/max Ashtar +1.3; base pets +0.5; Eradicating or Power Crystals +1; Meteorite +3 and Divine Crossbow +4 KPH; not guaranteed additive.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lair-of-the-spider-queen-guide:upgrades aadf65398c96abeba6cfcce7035be43bfe5e45a29be7a42bc83d5f8b6f4703ac -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Lair_Of_The_Spider_Queen is absent from the base-only capture. Ashtar: exact catalog ID not resolved; no effect inferred | melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | Power_Crystals: exact catalog ID not resolved; no effect inferred | Divine_Crossbow: exact catalog ID not resolved; no effect inferred | Meteorite_Crossbow: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="lair-of-the-spider-queen-guide--idle"></a>

#### lair-of-the-spider-queen-guide:idle

**Standard: high-level idle.** HP 114, DR IV, Divine Crossbow/(P) Divine Shield, Eradicating and Wasteful passive; Witch/Yak, Holy Aegis/Battleheart.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lair-of-the-spider-queen-guide:idle e60101fbbdd3e20454d61a7d9fd8406ca0adee3ff64dabbb3b8fdeefddf47a63 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Lair_Of_The_Spider_Queen is absent from the base-only capture. melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:ShimmeringOasis point (17,6), modifiers=[{"modifierId":"melvorD:autoEatEfficiency","value":-50},{"modifierId":"melvorD:autoEatThreshold","value":2}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="lair-of-the-spider-queen-guide--pre-vorloran"></a>

#### lair-of-the-spider-queen-guide:pre-vorloran

**Hardcore: pre-Vorloran partial idle.** HP 108, Agility 99, 1,248 HP, 95% DR, DR IV, three pets; 0.5–3 clears/h but run from melee bosses, not unattended.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lair-of-the-spider-queen-guide:pre-vorloran a132de7dc629fd8e5e21d5a7205561b31fa352799c61b4db6a29cf8b4026e289 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Expansion encounter melvorTotH:Lair_Of_The_Spider_Queen is absent from the base-only capture. melvorD:Leonardo unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorD:FinnTheCat unlocked=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":1}] | melvorF:Erran unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="lair-of-the-spider-queen-guide--vorloran"></a>

#### lair-of-the-spider-queen-guide:vorloran

**Hardcore: Vorloran idle.** HP 117, Agility 99, 1,331 HP, 95% DR, DR IV, Feather Storm/Earth Layered, Vorloran; ~9 clears/h; source Base Game label conflicts with items and levels.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lair-of-the-spider-queen-guide:vorloran e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Lair_Of_The_Spider_Queen and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics manual cap 109/relics and Adventure; Spider Queen and expansion rewards not base completion, but Webbie can modify later base fights.

<a id="lair-of-the-spider-queen-guide--reward"></a>

#### lair-of-the-spider-queen-guide:reward

**Rewards.** Royal Toxins Spear, Spider tablets from Eggs and Webbie (−0.1 s attack).

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence lair-of-the-spider-queen-guide:reward 6023a1c4384dc6a491eef55aadd77bac90d60d561ae4e231264229d18b07d3e5 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Lair_Of_The_Spider_Queen is absent from the base-only capture. melvorTotH:Webbie unlocked=false modifiers=[{"modifierId":"melvorD:flatAttackInterval","value":-100}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Control without added pet** ([state 9](./part-10.md#state-9); combat). melvorTotH:Webbie unlocked=false; captured pet effects=[]; total flat attack interval -100.00 ms, combat respawn 3000.00 ms. No eligible current-save dungeon candidate returned.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.
  - **coverage:** Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Conditional Webbie owned** ([state 731](./part-10.md#state-731); combat; Combat checkpoint; activate melvorTotH and unlock melvorTotH:Webbie. No other save fields are changed. The pet’s expansion encounter is not simulated.). melvorTotH:Webbie unlocked=true; captured pet effects=[{"modifierId":"melvorD:flatAttackInterval","value":-100}]; total flat attack interval -200.00 ms, combat respawn 3000.00 ms. No eligible current-save dungeon candidate returned.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.
  - **coverage:** Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics manual cap 109/relics and Adventure; Spider Queen and expansion rewards not base completion, but Webbie can modify later base fights.

### [Cursed Forest/Guide · revision 86900](https://wiki.melvoridle.com/index.php?title=Cursed_Forest/Guide&oldid=86900)

[cursed-forest-guide-first-clear](../strategies/cursed-forest-guide-first-clear.md). Version not stated.

<a id="cursed-forest-guide-first-clear--first-aod"></a>

#### cursed-forest-guide-first-clear:first-aod

**First clear: Standard God gear with Atlas.** Manual Glacia, Eradicating, Water Pulse Staff, Dragon/Witch, 99s and Archaeology 118; 11/12 chests/h unlabeled. No no-AoD loadout (intro says ~2 h).

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-first-clear:first-aod 48b0465d67d480837edf9e28322f53db300936565ecd86033b2b687b819e61cd -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Cursed_Forest is absent from the base-only capture. melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | Water_Pulse_Staff: exact catalog ID not resolved; no effect inferred | melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics first clear.** Ancient Relics first and 110 idle variants depend on relics/Cartography; Adventure outside model. TotH-only masks/Despair not base completion.

[cursed-forest-guide-idle](../strategies/cursed-forest-guide-idle.md). Version not stated.

<a id="cursed-forest-guide-idle--early-no-aod"></a>

#### cursed-forest-guide-idle:early-no-aod

**Idle: Standard earlier without Atlas.** Runecrafting 115, HP111, Magic/Prayer110, Summoning105, Archaic Wand/Natures Bloom, Witch/Siren, DR IV: 5/5.5 per hour; Agility120 12.5/13, Astrology120 7/9, both 14/18. Vambraces depend on Waterfall mastery.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-idle:early-no-aod d20d85d0d1feab951286dd83175d2c6c7ac33ec4a487da70aa509e7e9dc3d409 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Cursed_Forest is absent from the base-only capture. melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}] | Elderwood_Vambraces_U: exact catalog ID not resolved; no effect inferred | Carrion_Vambraces_U: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="cursed-forest-guide-idle--early-aod"></a>

#### cursed-forest-guide-idle:early-aod

**Idle: Standard earlier with Atlas.** RC112, Prayer118, HP/Magic/Archaeology110, Cartography90, Archaic Wand/Thunder Strike, Eradicating, Pirate Hook, Power Crystals: 9.5/10.5, Agility120 17.5/20, Astrology120 13/16.5, both 28.3/31; RC114 +1/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-idle:early-aod a3ea46fa75bb5fec35b5d21e91e690de2807a80e6b3f4f2f52f708e6c9d4e484 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Cursed_Forest is absent from the base-only capture. melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:Pirate_Hook item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-200}]}] | Power_Crystals: exact catalog ID not resolved; no effect inferred | melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="cursed-forest-guide-idle--end-no-aod"></a>

#### cursed-forest-guide-idle:end-no-aod

**Idle: Standard endgame without Atlas.** Near all 120s, Vorloran Slicing Maelstrom, Witch/Spectre, Critical Strike IV: 39.25/41, ~0.0015 deaths/h unless Waterfall Crossing fully mastered.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-idle:end-no-aod 0f708c6aa04e84caa209aa101580184c3644793bb96ee84384f3f3d29ed7effb -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Cursed_Forest is absent from the base-only capture. melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="cursed-forest-guide-idle--end-aod"></a>

#### cursed-forest-guide-idle:end-aod

**Idle: Standard endgame with Atlas.** Prior levels + Archaeology110/Cartography120; Eradicating, Pirate Hook, Power Crystals, Academia: 52.5/55 per hour; no death rate stated.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-idle:end-aod a3ea46fa75bb5fec35b5d21e91e690de2807a80e6b3f4f2f52f708e6c9d4e484 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Cursed_Forest is absent from the base-only capture. melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:Pirate_Hook item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-200}]}] | Power_Crystals: exact catalog ID not resolved; no effect inferred | melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="cursed-forest-guide-idle--hardcore"></a>

#### cursed-forest-guide-idle:hardcore

**Idle: alternate Magic for Hardcore.** HP110, 1,258 HP, 85% DR, Agility99, DR IV, Archaic Wand/Natures Bloom, Earth Layered and Power shield passive, Occultist/Spectre, ~5 clears/h. Base Game label conflicts with expansion gear.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-idle:hardcore e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Cursed_Forest and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics first and 110 idle variants depend on relics/Cartography; Adventure outside model. TotH-only masks/Despair not base completion.

<a id="cursed-forest-guide-idle--unlock"></a>

#### cursed-forest-guide-idle:unlock

**Idle chest and Despair farming: rewards.** Masks add 1 percentage point DR each; Despair at 100 clears; enemies curse-immune and only Magic damages them.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence cursed-forest-guide-idle:unlock a30acbe19621c71f90d1f8b6cc7d0f8998e93a42c5f222e973ac1d31d1952738 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Cursed_Forest is absent from the base-only capture. melvorTotH:Mask_of_Despair item=[{"modifierId":"melvorD:effectIgnoreChance","value":20,"effectGroupId":"melvorD:Curse"}] statModifiers=[] conditional=[]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics and Adventure repeat builds.** Ancient Relics first and 110 idle variants depend on relics/Cartography; Adventure outside model. TotH-only masks/Despair not base completion.

### [Necromancers Palace/Guide · revision 86375](https://wiki.melvoridle.com/index.php?title=Necromancers_Palace/Guide&oldid=86375)

[necromancers-palace-guide-first-clear](../strategies/necromancers-palace-guide-first-clear.md). Version not stated.

<a id="necromancers-palace-guide-first-clear--first"></a>

#### necromancers-palace-guide-first-clear:first

**First clear: Standard active God gear with Atlas.** HP/Agility/Astrology99, Prayer95, Magic/Summoning/Herblore/Archaeology/Cartography90. Water Pulse, Glacia, Eradicating, Witch/Dragon, DR IV, ~7.5/h and ~4% manual death chance; spell not specified.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-first-clear:first 40ad5d06ae65e42d35292b81fc5d9d7d413352f58969d4fc0de0ff6d6a4d8008 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. Water_Pulse_Staff: exact catalog ID not resolved; no effect inferred | melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics first clear.** Ancient Relics active Aeris and later 110 idle depend on relics; Adventure unsupported. Expansion Palace completion and gear not base completion.

[necromancers-palace-guide-idle](../strategies/necromancers-palace-guide-idle.md). Version not stated.

<a id="necromancers-palace-guide-idle--early-no-aod"></a>

#### necromancers-palace-guide-idle:early-no-aod

**Idle: Standard earlier Shockwave labeled without Atlas.** Prayer118, Ranged112, HP110, Summoning105; Shockwave/Jadestone, Wasteful passive, Centaur/Siren, DR IV. 3/h at 9%; Agility120 8/h at 1.5%, Astrology120 6/h at 3%, Divine/Meteorite 9.7/h at 1%, both skills 10.5/h; all three 16/h with inconsistent risk units. Bandit Hideout nevertheless listed.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-idle:early-no-aod c0cd49f1e86ed44e6f3dbd19b33da536f2b97d9df2049ca8093019fc65556bff -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted | Divine_Crossbow: exact catalog ID not resolved; no effect inferred | Meteorite_Bolts: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="necromancers-palace-guide-idle--early-aod"></a>

#### necromancers-palace-guide-idle:early-aod

**Idle: Standard Engulfing Vortex with Atlas.** Ranged/HP110, Prayer118, Cartography/Archaeology90; longbow/Ancient Arrows, Eradicating: 10.5/h, Agility120 18.5, Astrology120 12.5, both 20.8; Exploiter cape +2/h; below Agility120 Infernal cape and ~0.003 deaths/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-idle:early-aod f4df509b396625b9038fbc0f7ca26429f277683168478465ab2ca02a0de84568 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. Engulfing_Vortex_Longbow: exact catalog ID not resolved; no effect inferred | Ancient_Arrow: exact catalog ID not resolved; no effect inferred | melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="necromancers-palace-guide-idle--end-no-aod"></a>

#### necromancers-palace-guide-idle:end-no-aod

**Idle: Standard endgame Feather Storm labeled without Atlas.** 120 HP/Ranged/Herblore/Agility/Astrology, Feather Storm/Zephyte, Vorloran, Centaur/Spectre: 46 clears/h, no deaths estimated; Chapeau +3 chests/h. Bandit Hideout listed despite no-AoD label.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-idle:end-no-aod 4a8444d1f53cfcd46c87d20435f912a464b062a653bbf95420bbffc34148e0c3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="necromancers-palace-guide-idle--end-aod"></a>

#### necromancers-palace-guide-idle:end-aod

**Idle: Standard endgame Divine Javelin with Atlas.** Additional Cartography120, Archaeology/Smithing118, Mining115, Woodcutting112, Fletching111; Javelin, Eradicating, Merman, Malice, Pirate Hook and Crystals, 64 clears/h; Chapeau +3 chests/h.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-idle:end-aod 7c8977525efb716ad4a5f3ddf45b4834c389a722e4bf240ebabab0b31c4152a0 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. melvorTotH:Divine_Javelin item=[{"modifierId":"melvorD:ammoPreservationChance","value":15}] statModifiers=[] conditional=[] | melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:Merman_Pendant item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:disabledSpecialAttacks","value":1},{"modifierId":"melvorD:accuracyRating","value":75},{"modifierId":"melvorD:flatResistance","value":-10,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:maxHit","value":50},{"modifierId":"melvorD:attackInterval","value":-20}]}] | melvorAoD:Ring_of_Malice item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:Pirate_Hook item=[] statModifiers=[] conditional=[{"conditionType":"DamageType","damageTypeId":"melvorD:Normal","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-200}]}] | Power_Crystals: exact catalog ID not resolved; no effect inferred | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="necromancers-palace-guide-idle--hardcore"></a>

#### necromancers-palace-guide-idle:hardcore

**Idle: alternate high-DR Hardcore.** HP120, Agility115, 1,372 HP, 95% DR, DR IV and Leonardo/Finn/Erran. ~4/h, 0 deaths in 100k but remaining risk; Shimmering Oasis or Freezing Rafting claimed to remove risk. Expansion gear contradicts Base Game label.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-idle:hardcore af6ee0fc357ae9aa6ca761e1d0baae0214955d0f56d897df1b51f7cd43ab2fbb -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Hardcore, manual allowed** ([state 26](./part-10.md#state-26); combat; Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. melvorD:Leonardo unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorD:FinnTheCat unlocked=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":1}] | melvorF:Erran unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorAoD:ShimmeringOasis point (17,6), modifiers=[{"modifierId":"melvorD:autoEatEfficiency","value":-50},{"modifierId":"melvorD:autoEatThreshold","value":2}]; active position not asserted | melvorTotH:FreezingRafting built=false modifiers=[{"modifierId":"melvorD:autoEatThreshold","value":3},{"modifierId":"melvorD:autoEatEfficiency","value":15},{"modifierId":"melvorD:skillInterval","value":-10,"skillId":"melvorD:Cooking"},{"modifierId":"melvorD:basePrimaryProductQuantity","value":-20,"skillId":"melvorD:Farming"}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="necromancers-palace-guide-idle--reward"></a>

#### necromancers-palace-guide-idle:reward

**Idle summoning rewards.** Hood, Curse Totem Amulet and Greater Shade Gloves combine +30% charge preservation/+200% Summoning max hit, useful for Atlas Barrier rather than TotH progression.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence necromancers-palace-guide-idle:reward 0f3c639c04b954a2ffd215ba7a0d38242846aa5e5834125bdc15317fff478d31 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Necromancers_Palace is absent from the base-only capture. Hood_of_Shade_Summon: exact catalog ID not resolved; no effect inferred | Gloves_of_Greater_Shade_Summon: exact catalog ID not resolved; no effect inferred | Amulet_of_Curse_Totem_Summon: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Ancient Relics and Adventure repeat builds.** Ancient Relics active Aeris and later 110 idle depend on relics; Adventure unsupported. Expansion Palace completion and gear not base completion.

### [Throne of the Herald/Guide · revision 86643](https://wiki.melvoridle.com/index.php?title=Throne_of_the_Herald/Guide&oldid=86643)

[throne-of-the-herald-guide](../strategies/throne-of-the-herald-guide.md). Version not stated.

<a id="throne-of-the-herald-guide--mechanics"></a>

#### throne-of-the-herald-guide:mechanics

**Phase mechanics and decision points.** 44% base DR Intimidation, Deja-Vu style immunity, stacked interval/max-hit, Sealed Fate kills below 90% HP: phase 3 active. Source contradicts itself on Affliction.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:mechanics e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Throne_Of_The_Herald and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics two-loadout requires relics and contradictory Agility 99 vs Pipe Maze 100; HCCO links subpage only. TotH clears expansion-only.

<a id="throne-of-the-herald-guide--low-one"></a>

#### throne-of-the-herald-guide:low-one

**Standard lower-level active: phase 1.** Tsunami, Archaic Wand, Occultist/Spectre, Deadly Toxins; ~4–5 min. Named pets and shared course; Dark Waters.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:low-one 898c15cf8bf335a89fc5ea7074186add83d4a6dfe2ed00bd5f8deefea4d8c50c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Throne_Of_The_Herald is absent from the base-only capture. melvorAoD:DarkWaters point (25,14), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":-20},{"modifierId":"melvorD:currencyGain","value":25,"currencyId":"melvorD:SlayerCoins"},{"modifierId":"melvorD:maxHit","value":5},{"modifierId":"melvorD:evasion","value":10},{"modifierId":"melvorD:accuracyRating","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="throne-of-the-herald-guide--low-two"></a>

#### throne-of-the-herald-guide:low-two

**Standard lower-level active: phase 2.** Corundum Javelin, Leviathan Shield, Occultist/Spectre, DR IV; ~3–4 min.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:low-two e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Throne_Of_The_Herald and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics two-loadout requires relics and contradictory Agility 99 vs Pipe Maze 100; HCCO links subpage only. TotH clears expansion-only.

<a id="throne-of-the-herald-guide--low-three"></a>

#### throne-of-the-herald-guide:low-three

**Standard lower-level active: phase 3.** Incinerate, Magic Power shield, Dragon/Yak, Deadly Toxins; ~3–4 min, manual Sealed Fate.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:low-three e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Throne_Of_The_Herald and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics two-loadout requires relics and contradictory Agility 99 vs Pipe Maze 100; HCCO links subpage only. TotH clears expansion-only.

<a id="throne-of-the-herald-guide--max-one"></a>

#### throne-of-the-herald-guide:max-one

**Standard near-max: phase 1 idle.** Vorloran Devastator/Slicing Maelstrom, DR IV, Occultist/Spectre; minimum Leonardo, Erran, Finn. Nine extra pets reported ~2 h → 15 min (phase 1 discussion).

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:max-one 3a7ab22056a514eb8d029074b380080652c1db7bace6506de5d45d7eb4a5ea60 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Throne_Of_The_Herald is absent from the base-only capture. melvorD:Leonardo unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:Erran unlocked=false modifiers=[{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorD:FinnTheCat unlocked=false modifiers=[{"modifierId":"melvorD:flatMaxHitpoints","value":1}] | melvorD:BouncingBob unlocked=false modifiers=[{"modifierId":"melvorD:magicMaxHit","value":2}] | melvorF:Peri unlocked=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":5},{"modifierId":"melvorD:rangedEvasion","value":5},{"modifierId":"melvorD:magicEvasion","value":5}] | melvorF:Otto unlocked=false modifiers=[{"modifierId":"melvorD:flatAttackInterval","value":-100}] | melvorF:Ren unlocked=false modifiers=[{"modifierId":"melvorD:maxHit","value":2}] | Cindar: exact catalog ID not resolved; no effect inferred | Maxwell: exact catalog ID not resolved; no effect inferred | melvorTotH:Azuzu unlocked=false modifiers=[{"modifierId":"melvorD:maxHit","value":2}] | Harry: exact catalog ID not resolved; no effect inferred | melvorTotH:Webbie unlocked=false modifiers=[{"modifierId":"melvorD:flatAttackInterval","value":-100}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="throne-of-the-herald-guide--max-two"></a>

#### throne-of-the-herald-guide:max-two

**Standard near-max: phase 2 idle.** Vorloran Protector/Agile Wings, Palladium Onyx passive, Attack120; ~30 min or ~10 with unspecified Astrology upgrade.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:max-two e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorTotH:Throne_Of_The_Herald and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Ancient Relics two-loadout requires relics and contradictory Agility 99 vs Pipe Maze 100; HCCO links subpage only. TotH clears expansion-only.

<a id="throne-of-the-herald-guide--max-three"></a>

#### throne-of-the-herald-guide:max-three

**Standard near-max: phase 3 active.** Phase 1 Magic, Yak/Dragon for Burn, Deadly Toxins; ~30 min or ~5 with max Ashtar. Cannot idle Sealed Fate.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:max-three 006c0c289ad21eaab0757634fe6d5cd041a20507acdcd3bf32bab869a4c4a526 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Throne_Of_The_Herald is absent from the base-only capture. Ashtar: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="throne-of-the-herald-guide--harold"></a>

#### throne-of-the-herald-guide:harold

**Expansion finale reward.** Harold pet gives broad skill bonuses; possible base-game speedup after TotH clear.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence throne-of-the-herald-guide:harold 75e56d15748393a45705becac31386b55773b3898e5199ad62998a9a3c4437cf -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorTotH:Throne_Of_The_Herald is absent from the base-only capture. melvorTotH:Harold unlocked=false modifiers=[{"modifierId":"melvorD:masteryPoolCap","value":50},{"modifierId":"melvorD:skillInterval","value":-2},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200},{"modifierId":"melvorD:masteryXP","value":5},{"modifierId":"melvorD:currencyGain","value":5,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:currencyGain","value":5,"currencyId":"melvorD:SlayerCoins"},{"modifierId":"melvorD:globalItemDoublingChance","value":2},{"modifierId":"melvorD:evasion","value":5},{"modifierId":"melvorD:accuracyRating","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":2},{"modifierId":"melvorD:runePreservationChance","value":3},{"modifierId":"melvorD:ammoPreservationChance","value":3},{"modifierId":"melvorD:potionChargePreservationChance","value":3},{"modifierId":"melvorD:summoningChargePreservationChance","value":3}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Control without added pet** ([state 9](./part-10.md#state-9); combat). melvorTotH:Harold unlocked=false; captured pet effects=[]; total flat attack interval -100.00 ms, combat respawn 3000.00 ms. No eligible current-save dungeon candidate returned.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.
  - **coverage:** Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Conditional Harold owned** ([state 732](./part-10.md#state-732); combat; Combat checkpoint; activate melvorTotH and unlock melvorTotH:Harold. No other save fields are changed. The pet’s expansion encounter is not simulated.). melvorTotH:Harold unlocked=true; captured pet effects=[{"modifierId":"melvorD:masteryPoolCap","value":50},{"modifierId":"melvorD:skillInterval","value":-2},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200},{"modifierId":"melvorD:masteryXP","value":5},{"modifierId":"melvorD:currencyGain","value":5,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:currencyGain","value":5,"currencyId":"melvorD:SlayerCoins"},{"modifierId":"melvorD:globalItemDoublingChance","value":2},{"modifierId":"melvorD:evasion","value":5},{"modifierId":"melvorD:accuracyRating","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":2},{"modifierId":"melvorD:runePreservationChance","value":3},{"modifierId":"melvorD:ammoPreservationChance","value":3},{"modifierId":"melvorD:potionChargePreservationChance","value":3},{"modifierId":"melvorD:summoningChargePreservationChance","value":3}]; total flat attack interval -200.00 ms, combat respawn 2800.00 ms. No eligible current-save dungeon candidate returned.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.
  - **coverage:** Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics two-loadout requires relics and contradictory Agility 99 vs Pipe Maze 100; HCCO links subpage only. TotH clears expansion-only.

### [The Abyssal Approach/Guide · revision 86477](https://wiki.melvoridle.com/index.php?title=The_Abyssal_Approach/Guide&oldid=86477)

[the-abyssal-approach-guide](../strategies/the-abyssal-approach-guide.md). Version not stated.

<a id="the-abyssal-approach-guide--ragnar"></a>

#### the-abyssal-approach-guide:ragnar

**Standard: Ragnar melee.** Base equipment Ultima, Ragnar, Ring of Power, Dragon/Minotaur, DR IV and course; recommends TotH first but no TotH setup or Standard rate/threshold.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence the-abyssal-approach-guide:ragnar 48d56d7582c9e573f761c5cd522470904355fddc080d6a02f203d63f06297d0d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:The_Abyssal_Approach is absent from the base-only capture. melvorF:CargoNet built=false modifiers=[{"modifierId":"melvorD:currencyGain","value":3,"currencyId":"melvorD:GP"},{"modifierId":"melvorD:masteryXP","value":2,"skillId":"melvorD:Fishing"}] | melvorF:RopeJump built=false modifiers=[{"modifierId":"melvorD:masteryXP","value":3,"skillId":"melvorD:Smithing"}] | melvorF:PipeClimb built=false modifiers=[{"modifierId":"melvorD:meleeMaxHit","value":5},{"modifierId":"melvorD:meleeEvasion","value":5}] | melvorF:CoalStones built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":3},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:foodHealingValue","value":10},{"modifierId":"melvorD:skillXP","value":-4}] | melvorF:CliffBalance built=false modifiers=[{"modifierId":"melvorD:meleeAccuracyRating","value":5},{"modifierId":"melvorD:rangedAccuracyRating","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatPrayerPointCost","value":2}] | melvorF:LakeSwim built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"},{"modifierId":"melvorD:prayerPointPreservationChance","value":3}] | melvorF:BoulderTrap built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":-20}] | melvorF:RaftBuilding built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":2},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatResistance","value":1,"damageTypeId":"melvorD:Normal"}] | melvorF:IceJump built=false modifiers=[{"modifierId":"melvorD:skillPreservationChance","value":10},{"modifierId":"melvorD:foodHealingValue","value":5},{"modifierId":"melvorD:globalItemDoublingChance","value":5},{"modifierId":"melvorD:flatMaxHitpoints","value":2},{"modifierId":"melvorD:flatMiningNodeHP","value":10}] | melvorF:OceanRafting built=false modifiers=[{"modifierId":"melvorD:damageDealtToAllMonsters","value":5},{"modifierId":"melvorD:autoEatEfficiency","value":5},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"}] | melvorF:PillarofCombat built=false modifiers=[{"modifierId":"melvorD:meleeEvasion","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:magicEvasion","value":10},{"modifierId":"melvorD:flatHPRegen","value":1},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":5},{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:flatMonsterRespawnInterval","value":-200}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="the-abyssal-approach-guide--terran"></a>

#### the-abyssal-approach-guide:terran

**Hardcore: Terran idle.** HP120, Agility99, 1,260 HP, 74% DR; Terran, Guardian Ring, Holy Aegis/DR IV, ~8.5 clears/h. Explicitly idle.

**Inputs:** Pinned source; Hardcore only; combat checkpoint with mode changed; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence the-abyssal-approach-guide:terran e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorItA:The_Abyssal_Approach and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Abyss entry expansion-only; Ancient Relics and Adventure excluded. Expansion gear may affect supported base tasks.

- **Excluded: Mode and objective exclusions.** Abyss entry expansion-only; Ancient Relics and Adventure excluded. Expansion gear may affect supported base tasks.

### [Into the Abyss/Guide · revision 86936](https://wiki.melvoridle.com/index.php?title=Into_the_Abyss/Guide&oldid=86936)

[into-the-abyss-guide](../strategies/into-the-abyss-guide.md). Version not stated.

<a id="into-the-abyss-guide--base"></a>

#### into-the-abyss-guide:base

**Standard: Base Game equipment.** Strange Sword from Approach; manual Ragnar/Power shield, Sandstorm, Wasteful passive, Dragon/Minotaur and Diamond Luck; ~6–7 min. No additional DLC besides ItA.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-abyss-guide:base e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

**Not modeled:** The pinned encounter melvorItA:Into_the_Abyss and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; Abyssal Damage/Resistance and Strange Sword are ItA-only; normal DR does not mitigate Abyssal damage. Expansion-only objective excluded.

<a id="into-the-abyss-guide--toth"></a>

#### into-the-abyss-guide:toth

**Standard: Throne of the Herald equipment.** Same sword/shield, mixed Blazing/Ward/Burning/Frostspark, Voodoo, Lightning Spirit, Despair and Critical Strike; manual Lobster, ~5 min, expansion course including Waterfall Crossing.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence into-the-abyss-guide:toth 0556137e7aaac202b5bbfba75116b3354b7cc691238381187d060957fa540392 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Into_the_Abyss is absent from the base-only capture. melvorTotH:Voodoo_Trinket item=[{"modifierId":"melvorD:allowNonMagicCurses","value":1}] statModifiers=[] conditional=[] | melvorTotH:Frostspark_Boots item=[{"modifierId":"melvorD:effectIgnoreChance","value":30,"effectGroupId":"melvorD:Slow"}] statModifiers=[] conditional=[{"conditionType":"CombatEffectGroup","modifiers":[{"modifierId":"melvorD:flatAttackInterval","value":-300}]}] | melvorTotH:WaterfallCrossing built=false modifiers=[{"modifierId":"melvorD:attackRolls","value":1},{"modifierId":"melvorD:flatMaxHitpoints","value":-10},{"modifierId":"melvorD:currencyGain","value":-10,"currencyId":"melvorD:SlayerCoins"}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Abyssal Damage/Resistance and Strange Sword are ItA-only; normal DR does not mitigate Abyssal damage. Expansion-only objective excluded.

### [Depths of Woe/Guide · revision 87134](https://wiki.melvoridle.com/index.php?title=Depths_of_Woe/Guide&oldid=87134)

[depths-of-woe-guide](../strategies/depths-of-woe-guide.md). Version not stated; Into the Abyss expansion.

<a id="depths-of-woe-guide--ranged"></a>

#### depths-of-woe-guide:ranged

**Standard with TotH and AoD: idle Ranged.** Abyssium Throwing Knife ~7.4 clears/h, Brumite after first clear ~8.4; Blazing Helmet/Perfect Sight, Eradicating, Superior Max, Malice, Fox/Spider, listed food and both courses. Disclaimer excludes Agility despite course.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-woe-guide:ranged 4f66c132bf30d032ce2541e1ae85f0ac4f6fb0e9c63927def06693d562e0e30d -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Woe is absent from the base-only capture. melvorTotH:Blazing_Helmet item=[{"modifierId":"melvorD:effectIgnoreChance","value":10,"effectGroupId":"melvorD:BurnDOT"}] statModifiers=[] conditional=[] | melvorTotH:Perfect_Sight_Legs item=[{"modifierId":"melvorD:accuracyRating","value":20}] statModifiers=[] conditional=[] | melvorAoD:Eradicating_Gloves item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorTotH:Superior_Max_Skillcape item=[{"modifierId":"melvorD:minHitBasedOnMaxHit","value":5},{"modifierId":"melvorD:meleeStrengthBonus","value":5},{"modifierId":"melvorD:reflectDamage","value":5},{"modifierId":"melvorD:lifesteal","value":5},{"modifierId":"melvorD:rangedStrengthBonus","value":5},{"modifierId":"melvorD:doubleRuneProvision","value":2},{"modifierId":"melvorD:magicDamageBonus","value":5},{"modifierId":"melvorD:prayerPointCost","value":-75},{"modifierId":"melvorD:prayerPointPreservationChance","value":5},{"modifierId":"melvorD:damageDealtToSlayerTasks","value":8},{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":35},{"modifierId":"melvorD:bypassAllSlayerItems","value":1},{"modifierId":"melvorD:currencyGain","value":10,"currencyId":"melvorD:SlayerCoins"},{"modifierId":"melvorD:currencyGain","value":150,"skillId":"melvorD:Thieving","currencyId":"melvorD:GP"},{"modifierId":"melvorD:currencyGain","value":20,"skillId":"melvorD:Agility","currencyId":"melvorD:GP"},{"modifierId":"melvorD:skillInterval","value":-20,"skillId":"melvorD:Woodcutting"},{"modifierId":"melvorD:skillInterval","value":-25,"skillId":"melvorD:Cooking"},{"modifierId":"melvorD:skillInterval","value":-10,"skillId":"melvorD:Summoning"},{"modifierId":"melvorD:skillInterval","value":-10,"skillId":"melvorD:Astrology"},{"modifierId":"melvorD:doubleItemsSkill","value":1,"skillId":"melvorD:Fishing"},{"modifierId":"melvorD:doubleItemsSkill","value":1,"skillId":"melvorD:Fletching"},{"modifierId":"melvorD:doubleItemsSkill","value":1,"skillId":"melvorD:Herblore"},{"modifierId":"melvorD:additionalPrimaryProductChance","value":100,"skillId":"melvorD:Fishing"},{"modifierId":"melvorD:additionalPrimaryProductChance","value":100,"skillId":"melvorD:Fletching"},{"modifierId":"melvorD:additionalPrimaryProductChance","value":15,"skillId":"melvorD:Crafting"},{"modifierId":"melvorD:additionalPrimaryProductChance","value":100,"skillId":"melvorD:Herblore"},{"modifierId":"melvorD:additionalPrimaryProductChance","value":50,"skillId":"melvorD:Smithing","categoryId":"melvorD:Bars"},{"modifierId":"melvorD:additionalRandomSkillItemChance","value":1,"skillId":"melvorD:Fishing","itemId":"melvorTotH:Lost_Chest","realmId":"melvorD:Melvor"},{"modifierId":"melvorD:skillXP","value":8},{"modifierId":"melvorD:randomProductChance","value":100,"skillId":"melvorD:Firemaking","itemId":"melvorTotH:Charcoal"},{"modifierId":"melvorD:randomProductChance","value":100,"skillId":"melvorD:Firemaking","itemId":"melvorD:Coal_Ore"},{"modifierId":"melvorD:randomProductChance","value":100,"skillId":"melvorD:Firemaking","itemId":"melvorF:Ash"},{"modifierId":"melvorD:successfulCookChance","value":100},{"modifierId":"melvorD:perfectCookChance","value":4},{"modifierId":"melvorD:bonusCoalMining","value":2},{"modifierId":"melvorD:smithingCoalCost","value":-75},{"modifierId":"melvorD:flatSkillInterval","value":-800,"skillId":"melvorD:Thieving"},{"modifierId":"melvorD:flatSkillInterval","value":-800,"skillId":"melvorD:Crafting"},{"modifierId":"melvorD:thievingStealth","value":270},{"modifierId":"melvorD:thievingStunAvoidanceChance","value":20,"realmId":"melvorD:Melvor"},{"modifierId":"melvorD:basePrimaryProductQuantity","value":40,"skillId":"melvorD:Farming"},{"modifierId":"melvorD:skillItemDoublingChance","value":20,"skillId":"melvorD:Farming"},{"modifierId":"melvorD:skillItemDoublingChance","value":25,"skillId":"melvorD:Runecrafting"},{"modifierId":"melvorD:flatAdditionalPrimaryProductQuantity","value":8,"skillId":"melvorD:Runecrafting","subcategoryId":"melvorF:Runes"},{"modifierId":"melvorD:runePreservationChance","value":10},{"modifierId":"melvorD:potionChargePreservationChance","value":5},{"modifierId":"melvorD:skillPreservationChance","value":25,"skillId":"melvorD:Summoning"},{"modifierId":"melvorD:summoningChargePreservationChance","value":15},{"modifierId":"melvorD:flatBasePrimaryProductQuantity","value":1,"skillId":"melvorD:Fletching","categoryId":"melvorF:Bolts"},{"modifierId":"melvorD:flatBasePrimaryProductQuantity","value":10,"skillId":"melvorD:Summoning","realmId":"melvorD:Melvor"},{"modifierId":"melvorD:summoningMaxHit","value":10},{"modifierId":"melvorD:flatBaseRandomProductQuantity","value":2,"skillId":"melvorD:Astrology","itemId":"melvorF:Stardust"},{"modifierId":"melvorD:flatBaseRandomProductQuantity","value":2,"skillId":"melvorD:Astrology","itemId":"melvorF:Golden_Stardust"},{"modifierId":"melvorD:flatBaseRandomProductQuantity","value":1,"skillId":"melvorD:Woodcutting","itemId":"melvorD:Bird_Nest"},{"modifierId":"melvorD:agilityObstacleCost","value":-30,"realmId":"melvorD:Melvor"},{"modifierId":"melvorD:townshipBuildingCost","value":-20},{"modifierId":"melvorD:gemVeinChance","value":5},{"modifierId":"melvorD:agilityPillarCost","value":-20,"realmId":"melvorD:Melvor"},{"modifierId":"melvorD:foodPreservationChance","value":5},{"modifierId":"melvorD:flatHPRegen","value":1.5},{"modifierId":"melvorD:ammoPreservationChance","value":75}] statModifiers=[] conditional=[] | melvorAoD:Ring_of_Malice item=[{"modifierId":"melvorD:unholyMarkOnHit","value":1},{"modifierId":"melvorD:allowUnholyPrayerUse","value":1}] statModifiers=[] conditional=[] | melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics Lacerating Dagger/Siren assumes all Melvor relics/pets; Depths and Abyssal rewards expansion-only.

### [Depths of Decay/Guide · revision 86892](https://wiki.melvoridle.com/index.php?title=Depths_of_Decay/Guide&oldid=86892)

[depths-of-decay-guide](../strategies/depths-of-decay-guide.md). Version not stated; Into the Abyss expansion.

<a id="depths-of-decay-guide--ranged"></a>

#### depths-of-decay-guide:ranged

**Standard TotH/AoD: Ranged first and later clears.** Brumite Knife/Thorn Defender and Toxic Mask, Brumia → Gloomia + Gloomite: 2.8 → 4.0 clears/h; no explicit idle claim. Disclaimer excludes pets/Astrology despite listed course.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-decay-guide:ranged b96d3356e33351c6d55e9357e3010b4389020a3a81338931f49392353c293872 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Decay is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="depths-of-decay-guide--magic"></a>

#### depths-of-decay-guide:magic

**Standard: Magic first and later clears.** Brume Eruption/Brume Wand → Gloom Eruption/Shadow Wand, passive Toxic Mask, 3.3 → 4.8 clears/h; no explicit idle claim.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-decay-guide:magic 227fed1b963876ebd3dd0d14e6a816367c16d4c66cbeb350fc57498c68804bbd -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Decay is absent from the base-only capture. melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics melee requires all Melvor relics/pets; Abyssal Depth and 10-clear upgrade expansion-only.

### [Depths of Fear/Guide · revision 86842](https://wiki.melvoridle.com/index.php?title=Depths_of_Fear/Guide&oldid=86842)

[depths-of-fear-guide](../strategies/depths-of-fear-guide.md). Version not stated; Into the Abyss expansion.

<a id="depths-of-fear-guide--ranged"></a>

#### depths-of-fear-guide:ranged

**Standard TotH/AoD: Ranged first clear.** Gloomite Knife/Abyssal Shield, Ruiner Slayer, Abyssal Centaur/Occultist, no Skill Points; 0 deaths in 10,000 trials, no rate or explicit idle claim.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-fear-guide:ranged 8df6d28505bfce593a101b2c24e582beda34d5548609f1018f049409022fe623 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Fear is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics Shadow Dagger assumes all Melvor relics/pets; Abyssal Depth, equipment set and 10-clear upgrade expansion-only.

### [Depths of Ruin/Guide · revision 86890](https://wiki.melvoridle.com/index.php?title=Depths_of_Ruin/Guide&oldid=86890)

[depths-of-ruin-guide](../strategies/depths-of-ruin-guide.md). Version not stated; Into the Abyss expansion.

<a id="depths-of-ruin-guide--ranged"></a>

#### depths-of-ruin-guide:ranged

**Standard TotH/AoD: Ranged first clear.** Witherite Knife/Fractured Beast Shield, Isolator Slayer, Occultist/Lightning Spirit, no Skill Points; Abyssal 8-1 trades −20% Auto Eat efficiency for +3% resistance, +5% lifesteal and +30% evasion; no rate/safety stated.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-ruin-guide:ranged bed50d34f604b6fa8974dfc7b7071b96c8bd69bb4be7ed11daf3def663c9834e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Ruin is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted | Summoning_Familiar_Lightning_Spirit: exact catalog ID not resolved; no effect inferred
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics Witherstab has reported 0.2% death chance (not guaranteed safe) and requires all Melvor relics/pets; expansion-only depth and reward.

### [Depths of Isolation/Guide · revision 86844](https://wiki.melvoridle.com/index.php?title=Depths_of_Isolation/Guide&oldid=86844)

[depths-of-isolation-guide](../strategies/depths-of-isolation-guide.md). Version not stated

<a id="depths-of-isolation-guide--ranged"></a>

#### depths-of-isolation-guide:ranged

**Standard: Ranged first clear.** Netherite Knife/Abyssal Darkshield, Isolator, no Skill Points; Tier 8-1 resistance/lifesteal/evasion for −20% Auto Eat efficiency, no death estimate or minimum.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-isolation-guide:ranged 2e419df4c12ddae27c7e0ab28e11d81f0c906abb639f23e8de79e04f80c90ad9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Isolation is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics Witherstab/Dissolver assumes Melvor relics/pets; Abyssal Depth, extra set and ten-clear unlock expansion-only.

### [Depths of Dissolve/Guide · revision 86935](https://wiki.melvoridle.com/index.php?title=Depths_of_Dissolve/Guide&oldid=86935)

[depths-of-dissolve-guide](../strategies/depths-of-dissolve-guide.md). Version not stated

<a id="depths-of-dissolve-guide--whip"></a>

#### depths-of-dissolve-guide:whip

**Standard: Fear Hunter Whip first clear.** Fear Hunter Whip/Wither Guard, Dissolver, near-max combat Skill Points with listed exceptions; Abyssal tiers through 11-2; no rate, death estimate or floor.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-dissolve-guide:whip a25be4981bd00cf3f663e9a336be92c1d651419d65f0af0c7badabed3adad702 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Dissolve is absent from the base-only capture. melvorAoD:DarkWaters point (25,14), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":-20},{"modifierId":"melvorD:currencyGain","value":25,"currencyId":"melvorD:SlayerCoins"},{"modifierId":"melvorD:maxHit","value":5},{"modifierId":"melvorD:evasion","value":10},{"modifierId":"melvorD:accuracyRating","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics Witherstab/Resolver assumes relics, pets and combat/Slayer Skill Points; expansion-only depth and ten-clear reward.

### [Depths of Resolve/Guide · revision 86845](https://wiki.melvoridle.com/index.php?title=Depths_of_Resolve/Guide&oldid=86845)

[depths-of-resolve-guide](../strategies/depths-of-resolve-guide.md). Version not stated

<a id="depths-of-resolve-guide--black-hole"></a>

#### depths-of-resolve-guide:black-hole

**Standard: Black Hole first clear.** Black Hole/Shadow Wand, all combat Skill Points, 12 Abyssal tiers and Wrath Obelisk (Agility 99 plus materials); no rate, HP floor or death estimate.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence depths-of-resolve-guide:black-hole 42f1209336e82f6a477b6e9a1f531b3c9dec85fa0fc1985c4e8f2e19e704ebbc -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:Depths_of_Resolve is absent from the base-only capture. melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics Black Hole/Siren assumes relics, pets and skill points; reported 0.1% death on two enemies with unspecified eating. Expansion depth/reward only.

### [The Final Depth/Guide · revision 87117](https://wiki.melvoridle.com/index.php?title=The_Final_Depth/Guide&oldid=87117)

[the-final-depth-guide](../strategies/the-final-depth-guide.md). Version not stated

<a id="the-final-depth-guide--phase-one"></a>

#### the-final-depth-guide:phase-one

**Standard: phase 1 Ranged.** All combat Skill Points, obtainable pets except Zon and both max Astrology; Netherite Knife/Voidborne Shield, ~0.02% idle death chance.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence the-final-depth-guide:phase-one 99b4107c3050ce997e06f2d9dacbf3f1cef2815af34f81669ed9b77a01981552 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:The_Final_Depth is absent from the base-only capture. melvorAoD:BanditHideout point (25,5), modifiers=[{"modifierId":"melvorD:rangedStrengthBonus","value":10},{"modifierId":"melvorD:rangedAccuracyRating","value":10},{"modifierId":"melvorD:rangedEvasion","value":10},{"modifierId":"melvorD:thievingStealth","value":25},{"modifierId":"melvorD:flatSkillInterval","value":-100,"skillId":"melvorD:Thieving"}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="the-final-depth-guide--phase-two"></a>

#### the-final-depth-guide:phase-two

**Standard: phase 2 Magic.** Black Hole/Shadow Wand, ~0.3% pure-idle death chance; zero in guide manual simulation.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence the-final-depth-guide:phase-two 53d81793424325d075ae0b7d011b8d9c2420373b5796f85fbceaf9c9e25e54d3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:The_Final_Depth is absent from the base-only capture. melvorAoD:AcademiaArcanum point (8,11), modifiers=[{"modifierId":"melvorD:runePreservationChance","value":6},{"modifierId":"melvorD:magicMaxHit","value":5},{"modifierId":"melvorD:magicAccuracyRating","value":10},{"modifierId":"melvorD:magicEvasion","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="the-final-depth-guide--phase-three"></a>

#### the-final-depth-guide:phase-three

**Standard: phase 3 Melee and repeat clears.** Void Vortex/Pure Crystal Defender: ~5% pure idle; Elusion prevents item loss but ~25% death; Eternal Darkness season ~1% on later Xon clears. Manual safe is author opinion, not simulator guarantee.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence the-final-depth-guide:phase-three d9a75500d90fb89b7b42956c8e9225f5c293519a1d6f0e6114264fefb138fff3 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:The_Final_Depth is absent from the base-only capture. melvorAoD:Pure_Crystal_Defender item=[{"modifierId":"melvorD:effectIgnoreChance","value":10,"effectGroupId":"melvorD:Crystallize"}] statModifiers=[] conditional=[] | melvorAoD:DarkWaters point (25,14), modifiers=[{"modifierId":"melvorD:flatSlayerAreaEffectNegation","value":-20},{"modifierId":"melvorD:currencyGain","value":25,"currencyId":"melvorD:SlayerCoins"},{"modifierId":"melvorD:maxHit","value":5},{"modifierId":"melvorD:evasion","value":10},{"modifierId":"melvorD:accuracyRating","value":10}]; active position not asserted
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

<a id="the-final-depth-guide--zon"></a>

#### the-final-depth-guide:zon

**Final Depth reward.** Zon pet after clear grants global mastery and interval bonuses, possibly affecting Base Game.

**Inputs:** Pinned source; Standard only; combat checkpoint with otherwise unchanged; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.

**Output:** Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.. **Code:** combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.

<!-- evidence the-final-depth-guide:zon aab7b72fb206e770750ab402f616c92b58350753fa8c25c8bd88573164e90c35 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).

- **Standard, manual allowed** ([state 9](./part-10.md#state-9); combat). Expansion encounter melvorItA:The_Final_Depth is absent from the base-only capture. melvorItA:Zon unlocked=false modifiers=[{"modifierId":"melvorD:masteryXP","value":15},{"modifierId":"melvorD:skillCostReduction","value":5,"realmId":"melvorItA:Abyssal"},{"modifierId":"melvorD:flatSkillInterval","value":-100},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:maxHitpoints","value":3},{"modifierId":"melvorD:masteryPoolCap","value":25},{"modifierId":"melvorD:skillPreservationCap","value":2},{"modifierId":"melvorD:flatAdditionalPrimaryProductQuantity","value":1},{"modifierId":"melvorD:instantCorruptionChance","value":25}]
  - **Planner:** timed roadmap complete, pets complete; no matching visible roadmap or pet row returned; absence is not a negative recommendation.
  - **coverage:** No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Control without added pet** ([state 9](./part-10.md#state-9); combat). melvorItA:Zon unlocked=false; captured pet effects=[]; total flat attack interval -100.00 ms, combat respawn 3000.00 ms. No eligible current-save dungeon candidate returned.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.
  - **coverage:** Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.
  - **Limits:** Cape blocked: Reserve three Potato Seeds and five Compost for the next planting after locks and task reservations; do not count expected seed returns.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Conditional Zon owned** ([state 733](./part-10.md#state-733); combat; Combat checkpoint; activate melvorItA and unlock melvorItA:Zon. No other save fields are changed. The pet’s expansion encounter is not simulated.). melvorItA:Zon unlocked=true; captured pet effects=[{"modifierId":"melvorD:masteryXP","value":15},{"modifierId":"melvorD:skillCostReduction","value":5,"realmId":"melvorItA:Abyssal"},{"modifierId":"melvorD:flatSkillInterval","value":-100},{"modifierId":"melvorD:flatAttackInterval","value":-100},{"modifierId":"melvorD:maxHitpoints","value":3},{"modifierId":"melvorD:masteryPoolCap","value":25},{"modifierId":"melvorD:skillPreservationCap","value":2},{"modifierId":"melvorD:flatAdditionalPrimaryProductQuantity","value":1},{"modifierId":"melvorD:instantCorruptionChance","value":25}]; total flat attack interval -200.00 ms, combat respawn 3000.00 ms. No eligible current-save dungeon candidate returned.
  - **Planner:** timed roadmap complete, pets complete; Ren: unavailable: repeated dungeon farming is not proven idle-safe..
  - Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.
  - **coverage:** Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.
  - **Limits:** Cape blocked: The plain Potato reward or ordinary planting modifiers are not established; recheck them before projecting a harvest. Further Farming projection needs an unchanged setup and funded seed replacement; recheck after any gear, pet, pool-spending or plot change.; Agility mastery: the active built course or its mastery actions are unavailable.; Normal Logs: no funded, guaranteed acquisition after training; shared rolls may be unresolved.; Black Knight: eligible, funded idle-safe encounter is not verified.; Chick: dungeon roll or shared encounter distribution is unresolved.. Treat dependent choices as partial observations, not winners.

- **Excluded: Mode and objective exclusions.** Ancient Relics phase 1 Ranged risk and its alternatives, manual no-Ranged swaps (~0.5% death), phases 2–3 and relic-specific food/courses are outside supported mode. Final Depth/250-kill task is expansion-only.

### [Stronghold of the Undead/Guide · revision 86981](https://wiki.melvoridle.com/index.php?title=Stronghold_of_the_Undead/Guide&oldid=86981)

[stronghold-of-the-undead-guide](../strategies/stronghold-of-the-undead-guide.md). Version not stated

<a id="stronghold-of-the-undead-guide--tier-rewards"></a>

#### stronghold-of-the-undead-guide:tier-rewards

**Unlock and enhancement farming.** Standard and Augmented tiers unlock by collecting three scroll rewards; Hades and Superior enhancement drop only from Superior, 1/250 and 1/100 respectively.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts; Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve; pets-sim.ts: simulateCombatPets / createPetFarmJob; rates.ts: computeCouponCollectorOpens

<!-- evidence stronghold-of-the-undead-guide:tier-rewards 0baf4de0ce24804a0224c7f1ad40cccc79384c237a169563915cc26626c7cba6 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Augmented wave evaluator or chronological multi-tier planner.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Hades: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average; Hades baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 1/10; melvorD:Undead_Graveyard 0/25. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. Undead bonuses and the +4%/turn accuracy stack do not establish farming throughput by themselves.
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Hades: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average; Hades baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 99/10; melvorD:Undead_Graveyard 1/25. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. Undead bonuses and the +4%/turn accuracy stack do not establish farming throughput by themselves.
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

<a id="stronghold-of-the-undead-guide--early-melee"></a>

#### stronghold-of-the-undead-guide:early-melee

**Early Standard idle — melee.** Level 20 Mithril Auto Eat III 2.55 clears/h / ~275 Shrimp; level 30 Adamant Auto Eat II 3.25 / ~200; level 40 Rune Auto Eat I 4.05 / ~115. Slash, prayers and Occultist + Minotaur.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-undead-guide:early-melee 042724e8b8c4cc3ad30103b18bc562ff45acdc713cfda31e638e3e40f40d7210 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Mithril Scimitar: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Adamant Scimitar: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Rune Scimitar: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved access Slayer 1/10, melvorD:Undead_Graveyard 0/25. Saved combat levels, HP and Auto Eat are used; paired summons/course are not reproduced.
  - **coverage:** Full paired-familiar, food item unit and prayer progression are unresolved.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Mithril Scimitar: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Adamant Scimitar: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Rune Scimitar: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved access Slayer 99/10, melvorD:Undead_Graveyard 1/25. Saved combat levels, HP and Auto Eat are used; paired summons/course are not reproduced.
  - **coverage:** Full paired-familiar, food item unit and prayer progression are unresolved.

<a id="stronghold-of-the-undead-guide--god-melee"></a>

#### stronghold-of-the-undead-guide:god-melee

**God Gear idle — melee.** melee comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-undead-guide:god-melee 4db52b8d38046255d746f255afa13e93b3781f11011bd340814f8a968d257672 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Sunset Rapier: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Ancient Claw: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Infernal Claw: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Tidal Edge: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  - **Planner:** Undead Enhancement (Superior): stronghold:melvorF:StrongholdOfTheUndead, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/10; melvorD:Undead_Graveyard 0/25; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Sunset Rapier: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Ancient Claw: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Infernal Claw: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  Tidal Edge: Uncaptured/ambiguous gear: Lesser Summoning Amulet
  - **Planner:** Undead Enhancement (Superior): stronghold:melvorF:StrongholdOfTheUndead, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/10; melvorD:Undead_Graveyard 1/25; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-the-undead-guide--god-ranged"></a>

#### stronghold-of-the-undead-guide:god-ranged

**God Gear idle — ranged.** ranged comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-undead-guide:god-ranged 634cd74454e75dab6d3717f75049a3c6bd77369484fc6b47d033f8ab69d8f3ed -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ancient Crossbow: Selector omitted Ancient Crossbow, Scaled Shield, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Shockwave: Selector omitted Shockwave, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Stormsnap: Selector omitted Stormsnap, Ancient Arrows, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Undead Enhancement (Superior): stronghold:melvorF:StrongholdOfTheUndead, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/10; melvorD:Undead_Graveyard 0/25; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ancient Crossbow: paired familiar setup unresolved; no safety or farming rate established.
  Shockwave: paired familiar setup unresolved; no safety or farming rate established.
  Stormsnap: paired familiar setup unresolved; no safety or farming rate established.
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Undead Enhancement (Superior): stronghold:melvorF:StrongholdOfTheUndead, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/10; melvorD:Undead_Graveyard 1/25; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-the-undead-guide--god-magic"></a>

#### stronghold-of-the-undead-guide:god-magic

**God Gear idle — magic.** magic comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-undead-guide:god-magic f8d910c3fec9c1822efebb5ddaf92c520c7a47487663c38eb8a2d018dd955520 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Glacia God Platebody: Selector omitted Glacia God Platebody, Glacia God Platelegs, Glacia God Gloves, Hunters Hat, Sand Treaders, Cloudburst Staff (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  Glacia God Platebody: Selector omitted Glacia God Platebody, Glacia God Platelegs, Glacia God Gloves, Hunters Hat, Sand Treaders, Magic Wand (Elite), Book of Eli (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  - **Planner:** Undead Enhancement (Superior): stronghold:melvorF:StrongholdOfTheUndead, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/10; melvorD:Undead_Graveyard 0/25; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Glacia God Platebody: paired familiar setup unresolved; no safety or farming rate established.
  Glacia God Platebody: Selector did not use Frostbite; check skill/dungeon requirements
  - **Planner:** Undead Enhancement (Superior): stronghold:melvorF:StrongholdOfTheUndead, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/10; melvorD:Undead_Graveyard 1/25; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-the-undead-guide--post-herald-magic"></a>

#### stronghold-of-the-undead-guide:post-herald-magic

**Post Throne of the Herald idle — magic.** Atlas + TotH magic, listed clears/h 38.5; magic 100800 runes/h, ranged 720 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-undead-guide:post-herald-magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-the-undead-guide--post-herald-melee"></a>

#### stronghold-of-the-undead-guide:post-herald-melee

**Post Throne of the Herald idle — melee.** Atlas + TotH melee, listed clears/h 21.63; magic 100800 runes/h, ranged 720 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-undead-guide:post-herald-melee e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-the-undead-guide--post-herald-ranged"></a>

#### stronghold-of-the-undead-guide:post-herald-ranged

**Post Throne of the Herald idle — ranged.** Atlas + TotH ranged, listed clears/h 36.87; magic 100800 runes/h, ranged 720 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-undead-guide:post-herald-ranged e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

### [Stronghold of Magic/Guide · revision 84709](https://wiki.melvoridle.com/index.php?title=Stronghold_of_Magic/Guide&oldid=84709)

[stronghold-of-magic-guide](../strategies/stronghold-of-magic-guide.md). Version not stated

<a id="stronghold-of-magic-guide--tier-rewards"></a>

#### stronghold-of-magic-guide:tier-rewards

**Unlock and enhancement farming.** Standard and Augmented tiers unlock by collecting three scroll rewards; Caleb and Superior enhancement drop only from Superior, 1/250 and 1/100 respectively.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts; Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve; pets-sim.ts: simulateCombatPets / createPetFarmJob; rates.ts: computeCouponCollectorOpens

<!-- evidence stronghold-of-magic-guide:tier-rewards 3ce1f3f5970a82bd04bbf262d5ec4c94adb2b9d6d7bd1534eec13859fab6e072 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Augmented wave evaluator or chronological multi-tier planner.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Caleb: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average; Caleb baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 1/45; melvorD:Hall_of_Wizards 0/50. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. 
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Caleb: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average; Caleb baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 99/45; melvorD:Hall_of_Wizards 1/50. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. 
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

<a id="stronghold-of-magic-guide--early-ranged"></a>

#### stronghold-of-magic-guide:early-ranged

**Early idle — Rapid Ranged from level 50.** Despite the 20–40 heading, stats 50+: Blue (U) / AE III 3.00 clears/h and 875 Lobster/h; Green 2.98/900; Red at 60 3.65/815; Black at 70 4.65/665. Superior HP 57 is setup-specific.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-magic-guide:early-ranged 881dc3955f7e4dbad415b8766c68eb785f8a4a54bc4bebfe29fcb462349c10f2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.

- **Economy control** ([state 2](./part-10.md#state-2); economy). (U) Blue D-hide Body: Selector omitted (U) Blue D-hide Body, (U) Blue D-hide Chaps, (U) Blue D-hide Vambraces, Magic Longbow, Rune Arrows, Sand Treaders (requirements/slot conflicts); actual Prats Hat, Cape of Prat, Elite Amulet of Ranged, Silver Emerald Ring, Monster Hunter Scroll
  (U) Green D-hide Body: Selector omitted (U) Green D-hide Body, (U) Green D-hide Chaps, (U) Green D-hide Vambraces, Magic Longbow, Rune Arrows, Sand Treaders (requirements/slot conflicts); actual Prats Hat, Cape of Prat, Elite Amulet of Ranged, Silver Emerald Ring, Monster Hunter Scroll
  (U) Red D-hide Body: Selector omitted (U) Red D-hide Body, (U) Red D-hide Chaps, (U) Red D-hide Vambraces, Redwood Longbow, Dragon Arrows, Sand Treaders (requirements/slot conflicts); actual Prats Hat, Cape of Prat, Elite Amulet of Ranged, Silver Emerald Ring, Monster Hunter Scroll
  (U) Black D-hide Body: Selector omitted (U) Black D-hide Body, (U) Black D-hide Chaps, (U) Black D-hide Vambraces, Ancient Crossbow, Emerald Bolts, Sand Treaders (requirements/slot conflicts); actual Prats Hat, Cape of Prat, Elite Amulet of Ranged, Silver Emerald Ring, Monster Hunter Scroll
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved access Slayer 1/45, melvorD:Hall_of_Wizards 0/50. Saved combat levels, HP and Auto Eat are used; paired summons/course are not reproduced.
  - **coverage:** Full paired-familiar, food item unit and prayer progression are unresolved.

- **Combat control** ([state 9](./part-10.md#state-9); combat). (U) Blue D-hide Body: paired familiar setup unresolved; no safety or farming rate established.
  (U) Green D-hide Body: paired familiar setup unresolved; no safety or farming rate established.
  (U) Red D-hide Body: paired familiar setup unresolved; no safety or farming rate established.
  (U) Black D-hide Body: paired familiar setup unresolved; no safety or farming rate established.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved access Slayer 99/45, melvorD:Hall_of_Wizards 1/50. Saved combat levels, HP and Auto Eat are used; paired summons/course are not reproduced.
  - **coverage:** Full paired-familiar, food item unit and prayer progression are unresolved.

<a id="stronghold-of-magic-guide--god-melee"></a>

#### stronghold-of-magic-guide:god-melee

**God Gear idle — melee.** melee comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-magic-guide:god-melee ea832d9c4721a91956f84487076f78d7d23401b75ac6d915994599a793fe2c0c -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Sunset Rapier: Selector omitted Sunset Rapier, Knight's Defender, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Ancient Claw: Selector omitted Ancient Claw, Knight's Defender, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Infernal Claw: Selector omitted Infernal Claw, Knight's Defender, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Tidal Edge: Selector omitted Tidal Edge, Knight's Defender, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Ultima Godsword: Selector omitted Ultima Godsword, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  - **Planner:** Magic Enhancement (Superior): stronghold:melvorF:StrongholdOfMagic, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/45; melvorD:Hall_of_Wizards 0/50; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Sunset Rapier: paired familiar setup unresolved; no safety or farming rate established.
  Ancient Claw: paired familiar setup unresolved; no safety or farming rate established.
  Infernal Claw: paired familiar setup unresolved; no safety or farming rate established.
  Tidal Edge: paired familiar setup unresolved; no safety or farming rate established.
  Ultima Godsword: paired familiar setup unresolved; no safety or farming rate established.
  - **Planner:** Magic Enhancement (Superior): stronghold:melvorF:StrongholdOfMagic, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/45; melvorD:Hall_of_Wizards 1/50; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-magic-guide--god-ranged"></a>

#### stronghold-of-magic-guide:god-ranged

**God Gear idle — ranged.** ranged comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-magic-guide:god-ranged d8cee7ecc2945601ab250a6d835673fa69385c83c47abf2811202ea89611958e -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ancient Crossbow: Selector omitted Ancient Crossbow, Scaled Shield, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Boots, Aeris God Gloves (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Shockwave: Selector omitted Shockwave, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Boots, Aeris God Gloves (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Stormsnap: Selector omitted Stormsnap, Ancient Arrows, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Boots, Aeris God Gloves (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Magic Enhancement (Superior): stronghold:melvorF:StrongholdOfMagic, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/45; melvorD:Hall_of_Wizards 0/50; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ancient Crossbow: paired familiar setup unresolved; no safety or farming rate established.
  Shockwave: paired familiar setup unresolved; no safety or farming rate established.
  Stormsnap: paired familiar setup unresolved; no safety or farming rate established.
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Magic Enhancement (Superior): stronghold:melvorF:StrongholdOfMagic, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/45; melvorD:Hall_of_Wizards 1/50; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-magic-guide--god-magic"></a>

#### stronghold-of-magic-guide:god-magic

**God Gear idle — magic.** magic comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-magic-guide:god-magic 055b6e60156bc39f23d76189e4225eeebee831c35658da30049e6f8e4f9bb750 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Glacia God Platebody: Selector omitted Glacia God Platebody, Glacia God Platelegs, Glacia God Gloves, Sand Treaders, Cloudburst Staff (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  Glacia God Platebody: Selector omitted Glacia God Platebody, Glacia God Platelegs, Glacia God Gloves, Sand Treaders, Magic Wand (Elite), Book of Eli (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  - **Planner:** Magic Enhancement (Superior): stronghold:melvorF:StrongholdOfMagic, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/45; melvorD:Hall_of_Wizards 0/50; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Glacia God Platebody: paired familiar setup unresolved; no safety or farming rate established.
  Glacia God Platebody: Selector did not use Frostbite; check skill/dungeon requirements
  - **Planner:** Magic Enhancement (Superior): stronghold:melvorF:StrongholdOfMagic, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/45; melvorD:Hall_of_Wizards 1/50; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-magic-guide--post-herald-magic"></a>

#### stronghold-of-magic-guide:post-herald-magic

**Post Throne of the Herald idle — magic.** Atlas + TotH magic, listed clears/h 39.95; magic 118000 runes/h, ranged 3014 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-magic-guide:post-herald-magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-magic-guide--post-herald-melee"></a>

#### stronghold-of-magic-guide:post-herald-melee

**Post Throne of the Herald idle — melee.** Atlas + TotH melee, listed clears/h 36.33; magic 118000 runes/h, ranged 3014 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-magic-guide:post-herald-melee e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-magic-guide--post-herald-ranged"></a>

#### stronghold-of-magic-guide:post-herald-ranged

**Post Throne of the Herald idle — ranged.** Atlas + TotH ranged, listed clears/h 39.53; magic 118000 runes/h, ranged 3014 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-magic-guide:post-herald-ranged e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

### [Stronghold of Dragons/Guide · revision 86402](https://wiki.melvoridle.com/index.php?title=Stronghold_of_Dragons/Guide&oldid=86402)

[stronghold-of-dragons-guide](../strategies/stronghold-of-dragons-guide.md). Version not stated

<a id="stronghold-of-dragons-guide--tier-rewards"></a>

#### stronghold-of-dragons-guide:tier-rewards

**Unlock and enhancement farming.** Standard and Augmented tiers unlock by collecting three scroll rewards; Cindar and Superior enhancement drop only from Superior, 1/250 and 1/100 respectively.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts; Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve; pets-sim.ts: simulateCombatPets / createPetFarmJob; rates.ts: computeCouponCollectorOpens

<!-- evidence stronghold-of-dragons-guide:tier-rewards be91c881e1c53d849f254d926ffb946ecc57d4ce1362add4a2689a90d8cd8180 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Augmented wave evaluator or chronological multi-tier planner.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Cindar: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average; Cindar baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 1/85; melvorF:Infernal_Stronghold 0/100. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. 
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Cindar: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average; Cindar baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 99/85; melvorF:Infernal_Stronghold 1/100. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. 
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

<a id="stronghold-of-dragons-guide--god-melee"></a>

#### stronghold-of-dragons-guide:god-melee

**God Gear idle — melee.** melee comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-dragons-guide:god-melee 58fff00c3c7909a5a8bfecbb367be6f1bf99d3e4559a5a04106ba41a4e1cb630 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Sunset Rapier: Selector omitted Sunset Rapier, Knight's Defender, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Ancient Claw: Selector omitted Ancient Claw, Knight's Defender, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Infernal Claw: Selector omitted Infernal Claw, Knight's Defender, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Tidal Edge: Selector omitted Tidal Edge, Knight's Defender, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Ultima Godsword: Selector omitted Ultima Godsword, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  - **Planner:** Dragon Enhancement (Superior): stronghold:melvorF:StrongholdOfDragons, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/85; melvorF:Infernal_Stronghold 0/100; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Sunset Rapier: paired familiar setup unresolved; no safety or farming rate established.
  Ancient Claw: paired familiar setup unresolved; no safety or farming rate established.
  Infernal Claw: paired familiar setup unresolved; no safety or farming rate established.
  Tidal Edge: paired familiar setup unresolved; no safety or farming rate established.
  Ultima Godsword: paired familiar setup unresolved; no safety or farming rate established.
  - **Planner:** Dragon Enhancement (Superior): stronghold:melvorF:StrongholdOfDragons, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/85; melvorF:Infernal_Stronghold 1/100; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-dragons-guide--god-ranged"></a>

#### stronghold-of-dragons-guide:god-ranged

**God Gear idle — ranged.** ranged comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-dragons-guide:god-ranged 157374382d46c8d3a56323e248b1af71c4a26aa0073a554b3efd99b7ad42ce51 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ancient Crossbow: Selector omitted Ancient Crossbow, Scaled Shield, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Shockwave: Selector omitted Shockwave, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Stormsnap: Selector omitted Stormsnap, Ancient Arrows, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Dragon Enhancement (Superior): stronghold:melvorF:StrongholdOfDragons, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/85; melvorF:Infernal_Stronghold 0/100; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ancient Crossbow: repeat-clear rate unavailable; Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Elder Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); melvorF:PratTheGuardianOfSecretsBoss: missing wave; Malcs, the Leader of Dragons: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.)
  Shockwave: repeat-clear rate unavailable; Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Green Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Blue Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Red Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Black Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Elder Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Hunting Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Chaotic Greater Dragon: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); melvorF:PratTheGuardianOfSecretsBoss: missing wave; Malcs, the Leader of Dragons: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.)
  Stormsnap: repeat-clear rate unavailable; Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Green Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Blue Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Red Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Black Dragon: unresolved (Attack damage or effects have not been verified.); Elder Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Wicked Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Hunting Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); Chaotic Greater Dragon: unresolved (Attack damage or effects have not been verified.); melvorF:PratTheGuardianOfSecretsBoss: missing wave; Malcs, the Leader of Dragons: unresolved (Attack damage or effects have not been verified.)
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Dragon Enhancement (Superior): stronghold:melvorF:StrongholdOfDragons, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/85; melvorF:Infernal_Stronghold 1/100; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-dragons-guide--god-magic"></a>

#### stronghold-of-dragons-guide:god-magic

**God Gear idle — magic.** magic comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-dragons-guide:god-magic 9d0a8bea9906a7002130ef44a7a81b841651aeda564e8dddfbc7f36bdde3f6ba -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Glacia God Helmet: Selector omitted Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Cloudburst Staff (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  Glacia God Helmet: Selector omitted Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Magic Wand (Elite), Book of Eli (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  - **Planner:** Dragon Enhancement (Superior): stronghold:melvorF:StrongholdOfDragons, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/85; melvorF:Infernal_Stronghold 0/100; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Glacia God Helmet: paired familiar setup unresolved; no safety or farming rate established.
  Glacia God Helmet: Selector did not use Frostbite; check skill/dungeon requirements
  - **Planner:** Dragon Enhancement (Superior): stronghold:melvorF:StrongholdOfDragons, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/85; melvorF:Infernal_Stronghold 1/100; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's Standard estimates and omitted pets/potions/Agility/Astrology are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-dragons-guide--post-herald-magic"></a>

#### stronghold-of-dragons-guide:post-herald-magic

**Post Throne of the Herald idle — magic.** Atlas + TotH magic, listed clears/h 34.2; magic 160000 runes/h, ranged 6165 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-dragons-guide:post-herald-magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-dragons-guide--post-herald-melee"></a>

#### stronghold-of-dragons-guide:post-herald-melee

**Post Throne of the Herald idle — melee.** Atlas + TotH melee, listed clears/h 28.26; magic 160000 runes/h, ranged 6165 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-dragons-guide:post-herald-melee e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-dragons-guide--post-herald-ranged"></a>

#### stronghold-of-dragons-guide:post-herald-ranged

**Post Throne of the Herald idle — ranged.** Atlas + TotH ranged, listed clears/h 28.55; magic 160000 runes/h, ranged 6165 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-dragons-guide:post-herald-ranged e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

### [Stronghold of the Gods/Guide · revision 86029](https://wiki.melvoridle.com/index.php?title=Stronghold_of_the_Gods/Guide&oldid=86029)

[stronghold-of-the-gods-guide](../strategies/stronghold-of-the-gods-guide.md). Version not stated

<a id="stronghold-of-the-gods-guide--tier-rewards"></a>

#### stronghold-of-the-gods-guide:tier-rewards

**Unlock and enhancement farming.** Standard and Augmented tiers unlock by collecting three scroll rewards; Maxwell and Superior enhancement drop only from Superior, 1/250 and 1/100 respectively.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts; Pets: average completion time versus quickest current active farm; Combat: upkeep. **Code:** items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve; pets-sim.ts: simulateCombatPets / createPetFarmJob; rates.ts: computeCouponCollectorOpens

<!-- evidence stronghold-of-the-gods-guide:tier-rewards 5087ec13d93eba7361daf84ec0ef8ec91970e6fc078f9e93fb1b5ffbdffae012 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** No Augmented wave evaluator or chronological multi-tier planner.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Maxwell: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average; Maxwell baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 1/95; melvorF:Into_the_Mist 0/5. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. 
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Standard missing 3/3, captured single-scroll probabilities 0.5714285714285714, 0.2857142857142857, 0.14285714285714285, average 8.35 opens; Augmented missing 3/3, captured single-scroll probabilities 0.6666666666666666, 0.25, 0.08333333333333333, average 13.08 opens. Superior Maxwell: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=false.
  - **Planner:** quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average; Maxwell baseline unavailable: repeated stronghold farming is not proven idle-safe.
  - Entry gate: Slayer 99/95; melvorF:Into_the_Mist 1/5. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. 
  - **coverage:** The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.

<a id="stronghold-of-the-gods-guide--god-melee"></a>

#### stronghold-of-the-gods-guide:god-melee

**God Gear idle — melee.** melee comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-gods-guide:god-melee 85b53ff4dc99aa5a1c002b89bfc5de2a0aaafa2363a0ff3176f2e1ea78aee9d2 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Tidal Edge: Selector omitted Tidal Edge, Knight's Defender, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  Ultima Godsword: Selector omitted Ultima Godsword, Ragnar God Helmet, Ragnar God Platebody, Ragnar God Platelegs, Ragnar God Boots, Ragnar God Gloves (requirements/slot conflicts); actual Elder Crown, Infernal Cape, Elite Amulet of Glory, Fighter Ring
  - **Planner:** Gods Enhancement (Superior): stronghold:melvorF:StrongholdOfTheGods, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/95; melvorF:Into_the_Mist 0/5; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's 99 HP and 99 maxed Astrology with Affliction warning are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Tidal Edge: paired familiar setup unresolved; no safety or farming rate established.
  Ultima Godsword: paired familiar setup unresolved; no safety or farming rate established.
  - **Planner:** Gods Enhancement (Superior): stronghold:melvorF:StrongholdOfTheGods, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/95; melvorF:Into_the_Mist 1/5; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's 99 HP and 99 maxed Astrology with Affliction warning are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-the-gods-guide--god-ranged"></a>

#### stronghold-of-the-gods-guide:god-ranged

**God Gear idle — ranged.** ranged comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-gods-guide:god-ranged 3f391882c344c7d7f822c07b579b6e311531d17080a27cb2f4f11df42b58d8e9 -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Ancient Crossbow: Selector omitted Ancient Crossbow, Scaled Shield, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Shockwave: Selector omitted Shockwave, Jadestone Bolts, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Stormsnap: Selector omitted Stormsnap, Ancient Arrows, Prats Hat, Aeris God Platebody, Aeris God Platelegs, Aeris God Gloves, Sand Treaders (requirements/slot conflicts); actual Elder Crown, Cape of Prat, Elite Amulet of Ranged, Deadeye Ring
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Gods Enhancement (Superior): stronghold:melvorF:StrongholdOfTheGods, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/95; melvorF:Into_the_Mist 0/5; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's 99 HP and 99 maxed Astrology with Affliction warning are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Ancient Crossbow: repeat-clear rate unavailable; Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Aeris: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Glacia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Terran: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ragnar: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); melvorF:MysteriousFigurePhase1Stronghold: missing wave; melvorF:MysteriousFigurePhase2Stronghold: missing wave; melvorF:AhreniaStronghold: missing wave
  Shockwave: repeat-clear rate unavailable; Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Voltaire: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Murtia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ophidia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ignis: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Aeris: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Glacia: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Terran: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); Ragnar: unsafe (Worst modeled incoming damage exceeds the Auto Eat threshold.); melvorF:MysteriousFigurePhase1Stronghold: missing wave; melvorF:MysteriousFigurePhase2Stronghold: missing wave; melvorF:AhreniaStronghold: missing wave
  Stormsnap: repeat-clear rate unavailable; Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Voltaire: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Murtia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ophidia: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Ignis: unresolved (Attack damage or effects have not been verified.); Aeris: unresolved (Attack damage or effects have not been verified.); Glacia: unresolved (Attack damage or effects have not been verified.); Terran: unresolved (Attack damage or effects have not been verified.); Ragnar: unresolved (Attack damage or effects have not been verified.); melvorF:MysteriousFigurePhase1Stronghold: missing wave; melvorF:MysteriousFigurePhase2Stronghold: missing wave; melvorF:AhreniaStronghold: missing wave
  Engulfing Vortex Longbow: Uncaptured/ambiguous gear: Engulfing Vortex Longbow
  - **Planner:** Gods Enhancement (Superior): stronghold:melvorF:StrongholdOfTheGods, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/95; melvorF:Into_the_Mist 1/5; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's 99 HP and 99 maxed Astrology with Affliction warning are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-the-gods-guide--god-magic"></a>

#### stronghold-of-the-gods-guide:god-magic

**God Gear idle — magic.** magic comparative God Gear setups, source clear rates, food and resources (Standard tier).

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts. **Code:** combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods

<!-- evidence stronghold-of-the-gods-guide:god-magic 11934891d120d129f1b07562549999051e94daf2a3216f484604e0a7fb2cf5db -->

**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose. Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.

- **Economy control** ([state 2](./part-10.md#state-2); economy). Glacia God Helmet: Selector omitted Glacia God Helmet, Glacia God Platebody, Glacia God Platelegs, Glacia God Boots, Glacia God Gloves, Cloudburst Staff (requirements/slot conflicts); actual Elder Crown, Skull Cape, Elite Amulet of Magic, Warlock Ring
  - **Planner:** Gods Enhancement (Superior): stronghold:melvorF:StrongholdOfTheGods, time unavailable; quickest active pet: Cool Rock, Mining: Mithril, 115.74 h average
  - Actual saved gates: Slayer 1/95; melvorF:Into_the_Mist 0/5; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's 99 HP and 99 maxed Astrology with Affliction warning are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

- **Combat control** ([state 9](./part-10.md#state-9); combat). Glacia God Helmet: paired familiar setup unresolved; no safety or farming rate established.
  - **Planner:** Gods Enhancement (Superior): stronghold:melvorF:StrongholdOfTheGods, time unavailable; quickest active pet: Pudding Duckie, Fishing: Raw Anglerfish, 77.16 h average
  - Actual saved gates: Slayer 99/95; melvorF:Into_the_Mist 1/5; Augmented gear 0/3; Superior gear 0/3. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's 99 HP and 99 maxed Astrology with Affliction warning are not recreated by this conditional comparison. The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.
  - **coverage:** Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.

<a id="stronghold-of-the-gods-guide--affliction-risk"></a>

#### stronghold-of-the-gods-guide:affliction-risk

**God Gear idle — Affliction risk.** 99 HP and max Astrology; source found 25% death chance with Frostbite; Sunset Rapier, Ancient and Infernal Claw not viable, and surviving sampled trials is no guarantee.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-gods-guide:affliction-risk e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** The source’s full Astrology and Agility states are not supplied by the forced God Gear selector. Superior Affliction is separately evaluated only when the chosen loadout is available.

<a id="stronghold-of-the-gods-guide--post-herald-magic"></a>

#### stronghold-of-the-gods-guide:post-herald-magic

**Post Throne of the Herald idle — magic.** Atlas + TotH magic, listed clears/h 43; magic 218000 runes/h, ranged 8900 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-gods-guide:post-herald-magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-the-gods-guide--post-herald-melee"></a>

#### stronghold-of-the-gods-guide:post-herald-melee

**Post Throne of the Herald idle — melee.** Atlas + TotH melee, listed clears/h 26.1; magic 218000 runes/h, ranged 8900 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-gods-guide:post-herald-melee e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

<a id="stronghold-of-the-gods-guide--post-herald-ranged"></a>

#### stronghold-of-the-gods-guide:post-herald-ranged

**Post Throne of the Herald idle — ranged.** Atlas + TotH ranged, listed clears/h 30.15; magic 218000 runes/h, ranged 8900 Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-gods-guide:post-herald-ranged e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.

### [Stronghold of the Overlords/Guide · revision 86969](https://wiki.melvoridle.com/index.php?title=Stronghold_of_the_Overlords/Guide&oldid=86969)

[stronghold-of-the-overlords-guide](../strategies/stronghold-of-the-overlords-guide.md). Version not stated

<a id="stronghold-of-the-overlords-guide--ranged"></a>

#### stronghold-of-the-overlords-guide:ranged

**Standard — Ranged.** Into the Abyss Standard farm with Augmented enhancements, Abyssal Yak/Eldritch Eyeball, Netherite Throwing Knife, Bandit Hideout; 3.3 kph pre-available pets and Corruption, 4.6 with all pets; kph unspecified.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-overlords-guide:ranged e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="stronghold-of-the-overlords-guide--magic"></a>

#### stronghold-of-the-overlords-guide:magic

**Standard — Magic.** Shadow Wand/Black Hole, Augmented enhancements, Abyssal Yak/Eldritch Eyeball and Academia Arcanum; ~4.10 or 4.65 kph with all pets and Corruption, baseline unspecified.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-overlords-guide:magic e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

<a id="stronghold-of-the-overlords-guide--agility"></a>

#### stronghold-of-the-overlords-guide:agility

**Agility assumptions for both builds.** Both use a shared Melvor course but different first obstacles and Elite Pillars, identical Abyss tier 1–12 choices 2/1/1/3/3/3/3/1/1/1/2/1 plus Wrath Obelisk. Mud Dive, Frozen Maze, Waterfall Crossing and Abyss tier 8 reduce defense or Auto Eat.

**Inputs:** Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.

**Output:** Current Base Game completion model and saved equipment. **Code:** game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight

<!-- evidence stronghold-of-the-overlords-guide:agility e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 -->

**Evidence:** combat-and-drops-mechanics.md

**Not modeled:** Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.

