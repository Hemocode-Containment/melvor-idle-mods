# Combat Status Effects (v1.3.1)

Read this file when modeling stuns, slows, combos and other combat effects that are not damage over time.

An effect applied by a hit can land on the attacker (`self`) or the one hit (`target`). Unless noted, it lasts a set number of turns of the one it lands on: your turns tick at the end of your attack, a monster's at the end of its attack. The estimator averages each effect over the share of a fight it is active.

## Stun, Freeze and Sleep

They share one slot on the monster. A stunned monster cannot attack or evade, and takes `+30%` damage. Two turns of Freeze therefore mean two of the monster's attacks are lost.

## Slow

Adds a percentage to the attack interval: `Slow(magnitude, turns)`. Monster slows on you: `Winterland` 20% for 3 of your turns, `GraspingRoots` 33% for 2, `Burrow` 20%/2, `CrushingClaws` 30%/2, `Webshot` 30%/1, `RapidOnslaught` 10%/3, `PoisonBreath` 10%/2, `CursedTether` 10%/1.

Your slows on the monster come from the Ice weapons, `Cloudburst_Staff`, `Ancient_Crossbow`, `Tidal_Edge`, `Ocean_Song`, `IcicleVolley`, `Quake`, `Nature's Call` (half its 15%) and the `Hinder` potions (5/10/15/20% for 2 turns).

Your stuns on the monster come from `Slingshot`, `Glacia_Godsword` / `Ultima_Godsword`, `Miolite_Sceptre`, `Shockwave`, `Gust`, `Frostbite`, `Nature's Call` and `Nature's Wrath`, plus the `Shield of Melee Power` (10%, melee), `Shield of Magic Power` and `Burning Madness Ring` (a third of their 10% and 20% table rolls), `Relentless Fury Ring` (15%, melee) and `Fighter Amulet` (when hit for over 30% of your HP).

## Monster self-buffs

| Attack | Effect | Duration (monster turns) |
| --- | --- | --- |
| `Agility` | `-20%` attack interval | 2 |
| `BoneCrush` | `-10%` attack interval, `+10%` accuracy | 2 |
| `BurningTrail` | `+40%` evasion | 5 |
| `Burrow` | `+50%` evasion | 2 |
| `StoneWall` | `+20%` damage reduction | 2 |
| `Elusiveness` | `+30%` evasion, `-30%` attack interval, `+30%` damage reduction | 2 |
| `Fleetness` | `-10%` attack interval | 0 |
| `HunterExpertise` | `-40%` attack interval | 3 |
| `MistWalk` | `+30%` evasion | 5 |
| `RapidFire` | `-10%` attack interval | 3 |

`Desecration` stacks `Affliction` for the rest of the fight: `-1%` maximum HP per stack (cap 50). `ShadowBurst` stacks `-1` accuracy per stack (cap 40). Both are taken at half their cap.

## Debuffs monsters put on you

| Attack | Effect | Turns |
| --- | --- | --- |
| `CrushingClaws` | `-30%` melee evasion | 2 |
| `CurseofFear` | `-30%` magic evasion | 2 |
| `CurseoftheDeep` | `-60%` magic evasion | 2 |
| `FragileMind` | `-30%` accuracy, evasion and damage reduction | 3 |
| `SpikedTailWhip` | `-10%` damage reduction | 3 |

Slows are listed above. All of these last the rest of the fight once applied.

## Your weapon specials

- Combos build one stack per landed hit and lose it on a miss: `OnTheHunt` (`-100 ms` attack interval, up to 3), `Onslaught` (`-200 ms`, `-3%` accuracy and max hit, up to 5), `Flurry` (`+20%` max hit, up to 5), `BarragePlayer` (`-150 ms`, `-10%` accuracy, `-2%` max hit, up to 5).
- Debuffs: `ImpairingShot` (`-30%` ranged evasion), `Quicksand` (`-10%` melee evasion), `Sandblast` (`-10%` accuracy), `TidalWave` (`-30%` melee evasion), `OceanSong` (`-30%` magic evasion), `Shockwave` (`-30%` ranged evasion), `SwiftAttack` (`+15%` evasion for 2 of your turns).
- `Rend` also grants `+20%` max hit, `+20%` accuracy and `-20%` attack interval for 2 of your turns while the target bleeds.

## Gear on the monster

`Shield of Melee/Ranged/Magic Power`, `Ring of Power`: `-5%` damage reduction. `Melee/Ranged/Magic Hinder Scroll`: the monster loses 10 evasion against that style. `Slayer Binding Scroll`: `-10%` accuracy on a Slayer task. `Undead`, `Magic` and `Gods Enhancement Superior`: one stack per attack (not per landed hit), up to five (`+4` accuracy rating, `+4%` evasion, `+4%` max hit). `Dragon Enhancement Superior`: one stack per attack, a `2%` chance per stack to burn the monster after an attack.

## Model assumptions

- Non-stacking effects use their uptime, `duration / (duration + wait between applications)`; effects with no turn limit are counted as active once applied.
- Monster self-buffs to evasion, accuracy, damage reduction and attack speed are averaged by their uptime.
- Combos and the two monster debuffs that stack are taken at half their cap.
- Hit-dependent rates use the fight's values before status effects, then apply the changes once.

## Monster regeneration and attack-duration effects

- `IntotheMist1` heals 10% of maximum HP over 10 seconds; `MistWalk1` heals 20% over 18 seconds. Both apply before the hit roll and share a regeneration slot. The estimate averages healing over the active time plus the wait for a new application.
- `Cyclone` grants +10% evasion and 30 flat reflect damage (300 HP at the normal 10× scale) from the first to last hit of the attack. Reflect costs food but is nonlethal and cannot trigger return reflect. The estimate caps its rate at one proc per two seconds.
- `IntotheMist0` adds 10 Normal resistance per landed player hit, up to 10 stacks, from the first to last hit of the attack. The estimate ramps stacks at the base landed-hit rate during the attack, then weights the resulting average by how much of the fight the monster spends in the attack.

Sources: wiki `Module:GameData/data`, `data2`, `data3` (combat effect definitions, templates and attacks), [Combat — Reflect Damage](https://wiki.melvoridle.com/w/Combat#Reflect_Damage).
