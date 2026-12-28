# Combat Status Effects (v1.3.1)

Read this file when modeling stuns, slows, combos and other combat effects that are not damage over time.

An effect applied by a hit can land on the attacker (`self`) or the one hit (`target`). Unless noted, it lasts a set number of turns of the one it lands on: your turns tick at the end of your attack, a monster's at the end of its attack. The estimator averages each effect over the share of a fight it is active.

## Stun, Freeze and Sleep

Stun and Freeze share the `StunLike` group and block attacks and evasion, adding 30% damage taken. Sleep uses its own group, also blocks attacks and evasion, and adds 20%. Stun grants three turns of `StunImmunity`; Freeze does not. See `data3` `combatEffectTemplates` (`StunLike`, `Sleep`, `Stun`) and `combatEffects[melvorD:StunImmunity]`.

## Slow

Adds a percentage to the attack interval: `Slow(magnitude, turns)`. Monster slows on you: `Winterland` 20% for 3 of your turns, `GraspingRoots` 33% for 2, `Burrow` 20%/2, `CrushingClaws` 30%/2, `Webshot` 30%/1, `RapidOnslaught` 10%/3, `PoisonBreath` 10%/2, `CursedTether` 10%/1.

Your slows on the monster also come from the Ice weapons, `Cloudburst_Staff`, `IcicleVolley`, `Quake` and `Nature's Call` (half its 15%).
`Ancient_Crossbow` (`ImpairingShot`) and `Tidal_Edge` (`TidalWave`) slow by 20% for 3 turns; `Ocean_Song` (`OceanSong`) slows by 50% for 2 turns. Each applies on a landed strike of that special (`Module:GameData/data3` `attacks[].onhitEffects`).
`Hinder` potions I–IV apply 3/6/10/15% Slow on a landed hit for 2 turns (`data2` `items[].modifiers.onHitSlowMagnitude` and `items[].combatEffects`; `data3` `combatEffects[melvorF:ModifierSlow]`).

`data3` marks `Winterland`, `GraspingRoots`, `Webshot`, `RapidOnslaught`, `CurseofFear`, `CurseoftheDeep` and `ShadowBurst` in `prehitEffects`: the effect is counted when that attack is selected, including on a miss. Other listed monster statuses use `onhitEffects` and require a landed strike. Monster status proc rates use the selected attack's actual incoming style, protection and `cantMiss`; the pre-effect rate is computed once and then applied to the averaged effects.

Your stuns on the monster come from `Slingshot`, `Glacia_Godsword` / `Ultima_Godsword`, `Miolite_Sceptre`, `Shockwave`, `Gust`, `Frostbite`, `Nature's Call` and `Nature's Wrath`, plus the `Shield of Melee Power` (10%, melee), `Shield of Magic Power` and `Burning Madness Ring` (a third of their 10% and 20% table rolls), `Relentless Fury Ring` (15%, melee) and `Fighter Amulet` (when hit for over 30% of your HP).

`Ring_Of_Spirit_Power` grants the Magic-only `SpiritPower` special, which has a 10% chance to stun for 1 turn on a landed hit (`data2` `items[].specialAttacks`; `data3` `attacks[melvorF:SpiritPower].attackTypes` and `.onhitEffects`).
The `Shield of Magic Power` and `Burning Madness Ring` table rolls require a landed Magic strike (`data2` `items[].combatEffects`). Their Freeze outcome inherits its default of 1 turn (`data` `combatEffectTables[melvorF:ElementalEffect]`; `data3` `combatEffects[melvorD:Freeze].parameters`).

The `data3` `combatPassives` and `monsters[].passives` records establish scoped immunities: Purity blocks StunLike and Sleep; Bone Plate blocks StunLike; Afflicted Might blocks StunLike, Sleep, and Slow; Spiked Armour blocks Slow. The shipped catalog may not carry those passive scopes, so known base-game targets still use those restrictions.

## Monster self-buffs

| Attack | Effect | Duration (monster turns) |
| --- | --- | --- |
| `Agility` | `-20%` attack interval | 2 |
| `BoneCrush` | `-10%` attack interval, `+10%` accuracy | 2 |
| `BurningTrail` | `+40%` evasion | 5 |
| `Burrow` | `+50%` evasion | 2 |
| `StoneWall` | `+20%` damage reduction | 2 |
| `Elusiveness` | `+30%` evasion, `-30%` attack interval, `+30%` damage reduction | 2 |
| `Fleetness` | `-10%` attack interval | 2 |
| `HunterExpertise` | `-40%` attack interval | 3 |
| `MistWalk` | `+30%` evasion | 5 |
| `RapidFire` | `-10%` attack interval | 3 |
| `UnknownThreat` | `-20%` attack interval | 2 |

`Desecration` can stack `Affliction` for the rest of the fight: `-1%` maximum HP per stack (cap 50). Its existing estimate remains half the cap (25 average stacks). `ShadowBurst` applies `-1%` accuracy per stack (cap 40; `data3` `combatEffects[melvorF:ShadowBurst0].statGroups`) and is also taken at half the cap (20).

### UnknownThreat

`melvorF:UnknownThreat` has two avoidable strikes (`attackCount: 2`, `attackInterval: 200` ms) and two `prehitEffects`: `UnknownThreat0` (`turns: 0`, carrying a 5% `PostFirstAttack` `melvorD:Affliction` chance) and `UnknownThreat1` (`turns: 2`, `-20%` Attack Interval). `UnknownThreat0` uses `StaticSelfCountingModifier`: the template adds one turn when applied and `SelfTurnCounting` removes it at 0 after the monster's turn. The wiki attack text says each of the two strikes has a +5% chance (`Bane` § Attacks), while the effect record carries one `PostFirstAttack` applicator; `melvorF:Afflicted` describes the same field as “once per turn” (`data3` `combatEffects[melvorF:Afflicted]`). The model therefore gives one opportunity per selected monster attack sequence, not one per strike. Whether a missed first strike still fires `PostFirstAttack` is not established by the wiki data or a controlled game observation: the model carries two labeled bounds—the landed-first-strike lower bound multiplies by the first-strike landing chance, and the upper bound rolls on every selected sequence. The shipped catalog does not contain Bane's `UnknownThreat`; the entry handles a snapshot that includes it. On a fight, the estimator estimates active combat seconds from pre-status raw strike DPS plus summon DPS and averages a mean-rate linear stack ramp capped at 50 (`rate*T/2` before the cap, otherwise `50 - 1250/(rate*T)`). This is a pre-status approximation, not a turn-ordered replay of attack buffs, reflection, Fighter Amulet or healing feedback; it does not assert live parity. Idle safety uses the reachable 50-stack HP floor after any positive application opportunity. HP-dependent average damage and regeneration use the effective maximum HP from the lower stack bound; conservative HP-scaled damage peaks still use nominal maximum HP (`data3` `attacks[melvorF:UnknownThreat]`, `combatEffects[melvorF:UnknownThreat0/1]`, `combatEffectTemplates[melvorD:StaticSelfCountingModifier/SelfTurnCounting]`; [Bane](https://wiki.melvoridle.com/w/Bane#Attacks), [Affliction](https://wiki.melvoridle.com/w/Affliction)).

Both `melvorF:Bane` and `melvorF:BaneInstrumentOfFear` carry `melvorF:AfflictedMight`, with a 50% `PostFirstAttack` chance to apply `melvorD:Affliction` ([`GameData/data3`](https://wiki.melvoridle.com/w/Module:GameData/data3), `monsters[melvorF:Bane].passives`, `monsters[melvorF:BaneInstrumentOfFear].passives`, and `combatPassives[melvorF:AfflictedMight].combatEffects`). Superior `melvorF:StrongholdOfTheGods` carries `melvorF:StrongholdAfflictionII`, with a 100% chance on the same trigger ([`GameData/data`](https://wiki.melvoridle.com/w/Module:GameData/data), `strongholds[melvorF:StrongholdOfTheGods].tiers.Superior.passives`; `data3`, `combatPassives[melvorF:StrongholdAfflictionII].combatEffects`). The estimate assumes one `PostFirstAttack` opportunity per selected monster attack sequence, not per strike: the average weights the landed-first-strike rate, the upper bound also counts a missed first strike, and idle safety uses the reachable 50-stack floor. Multiple sources add expected applications to the same capped stack count. The Augmented tier's `StrongholdAfflictionI` and the Into the Mist event's `Afflicted` are not modeled by these fight paths.

## Debuffs monsters put on you

| Attack | Effect | Turns |
| --- | --- | --- |
| `CrushingClaws` | `-30%` melee evasion | 2 |
| `CurseofFear` | `-30%` magic evasion | 2 |
| `CurseoftheDeep` | `-60%` magic evasion | 2 |
| `FragileMind` | `-30%` accuracy, evasion and damage reduction | 3 |
| `SpikedTailWhip` | `-10%` damage reduction | 3 |

Slows are listed above. Curse of Fear and Curse of the Deep count the monster's turns (`data3` `StaticTargetCountingModifier`); the other debuffs in this table count the player's turns. Fragile Mind and Spiked Tail Whip subtract 30 and 10 Normal resistance points (`data3` `combatEffects[melvorF:FragileMind0/SpikedTailWhip0].statGroups`), before the triangle and cap. Expected incoming damage uses their uptime; the idle peak uses the least resistance with reachable debuffs active. Evasion debuffs use the incoming attack style.

## Your weapon specials

- Combos gain one stack on a hit and stay at the cap on further hits. A miss or the end of combat removes all stacks.
  The wiki's `Module:GameData/data3` template `combatEffectTemplates[melvorD:Combo]` clamps each hit to `min(statGroup.stacks + 1, p.maxStacks)` and removes the effect on `MissedWithAttack` or `EndOfFight`.
  The attacks' `onhitEffects` point to these `combatEffects` keys, which set `maxStacks` and the modifiers per stack:
  `melvorD:OnTheHunt0` (3; `-100 ms` attack interval), `melvorD:Onslaught0` (5; `-200 ms`, `-3%` accuracy and max hit),
  `melvorF:Flurry0` (5; `+20%` max hit), and `melvorF:BarragePlayer0` (5; `-150 ms`, `-10%` accuracy, `-2%` max hit).
- Debuffs: `ImpairingShot` (`-30%` ranged evasion), `Quicksand` (`-10%` melee evasion), `Sandblast` (`-10%` accuracy), `TidalWave` (`-30%` melee evasion), `OceanSong` (`-30%` magic evasion), `Shockwave` (`-30%` ranged evasion), `SwiftAttack` (`+15%` evasion for 2 of your turns).
- `Rend` also grants `+20%` max hit, `+20%` accuracy and `-20%` attack interval for 2 of your turns while the target bleeds.

## Gear on the monster

`Shield of Melee/Ranged/Magic Power`, `Ring of Power`: `-5%` damage reduction. `Slayer Binding Scroll`: `-10%` accuracy on a Slayer task.
`Melee/Ranged/Magic Hinder Scroll`: `-10%` to the monster's matching style evasion rating when the player's damage type is Normal (`data2` `items[].conditionalModifiers`; `data3` `modifiers` entries `meleeEvasion`, `rangedEvasion`, and `magicEvasion`).
`Undead`, `Magic` and `Gods Enhancement Superior`: one stack per attack (not per landed hit), up to five (`+4%` accuracy rating, `+4%` evasion, `+4%` max hit). Undead's units come from `data3` `combatEffects[melvorF:Undead_Enhancement_Superior].statGroups` and `modifiers[melvorD:accuracyRating]`.
`Dragon Enhancement Superior`: one stack per attack, a `2%` chance per stack to burn the monster after an attack.

## Model assumptions

- Non-stacking effects use their uptime, `duration / (duration + wait between applications)`; effects with no turn limit are counted as active once applied.
- Monster self-buffs to evasion, accuracy, damage reduction and attack speed are averaged by their uptime.
- Combos, `ShadowBurst` and `Desecration` are taken at half their cap; `UnknownThreat` Affliction uses the rate/time bounds above.
- Hit-dependent rates use the fight's values before status effects, then apply changes to the ratings before computing hit chance. One turn's chance to act applies to the whole attack, not independently to each strike.
- Calculate each incapacitation source's load from its own duration and proc rate, discount repeat Stun during its immunity window, and combine the active Sleep and StunLike shares. This is a mean-rate estimate, not a turn-ordered replay of overlapping effects.
- Nature's Wrath rolls an equal-weight table on 25% of landed attacks (`data` `combatEffectTables[melvorF:NaturesWrath0]`; `data3` `attacks[melvorF:NaturesWrath].onhitEffects`). Each outcome contributes 6.25%: one-turn Freeze, Burn, Frostburn, and one-turn Sleep.
- Shared player-special selection uses `chance / max(100, total chance)` for every special and `max(0, 1 - total chance / 100)` for normal attacks; the same weights drive status application and damage. On-hit monster statuses use the chance that at least one strike of a multi-hit attack lands.
- `Fighter Amulet` is melee-only (`data2` condition `thisAttackType: melee`) and applies a two-turn `StunLike` when an individual landed hit after resistance is strictly `> 0.30 * effective max HP` (`HitByAttack`). It uses the incoming attack's actual style and protection; multi-hit strikes are checked separately. The threshold uses expected effective max HP.
- Confidence limits: the reviewed hit-chance model treats protection as a hit-chance override (`1 - protection / 100`) and still applies that chance to `cantMiss` specials; protection versus `cantMiss` ordering is not directly observable in `data3`. `HitByAttack` is taken per landed individual hit; if the client fires it once per attack turn, multi-hit Fighter proc rates would change. `PostFirstAttack` never-roll-on-miss versus roll-on-miss for UnknownThreat and the passive Affliction chances remains unobserved in game; the reported lower/upper stack bounds bracket that difference and average HP uses the lower bound. Worst-case idle factors assume every reachable debuff is active at its cap, whereas expected damage uses averaged uptime/stack half-caps.

## Monster regeneration and attack-duration effects

- `IntotheMist1` heals 10% of maximum HP over 10 seconds; `MistWalk1` heals 20% over 18 seconds. Both apply before the hit roll and share a regeneration slot. The estimate averages healing over the active time plus the wait for a new application. Mist Walk takes a normal attack instead if its five-turn buff is already active (`data3` `attacks[melvorF:MistWalk].canNormalAttack` and `description`).
- `Cyclone` grants +10% evasion and 30 flat reflect damage (300 HP at the normal 10× scale) from the first to last hit of the attack. Reflect costs food but is nonlethal and cannot trigger return reflect. The estimate caps its rate at one proc per two seconds.
- `IntotheMist0` adds 10 Normal resistance per landed player hit, up to 10 stacks, from the first to last hit of the attack. The estimate ramps stacks at the base landed-hit rate during the attack, then weights the resulting average by how much of the fight the monster spends in the attack.

Sources: wiki `Module:GameData/data`, `data2`, `data3` (combat effect definitions, templates and attacks), [Combat — Reflect Damage](https://wiki.melvoridle.com/w/Combat#Reflect_Damage), [Fighter Amulet](https://wiki.melvoridle.com/w/Fighter_Amulet), [Affliction](https://wiki.melvoridle.com/w/Affliction).
