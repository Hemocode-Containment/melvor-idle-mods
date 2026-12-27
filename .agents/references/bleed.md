# Bleed (Melvor Idle v1.3.1)

## Damage and eligibility

A target can have **one** Bleed. Weapon and reflected bleeds compete for the same effect. A proc during an active bleed neither replaces it nor extends its timer. The game sets `damagePerProc = max(floor(total / 20), 1)` on application. The first tick follows 500 ms later. Twenty ticks take 10 seconds.

Sources: [Bleed](https://wiki.melvoridle.com/w/Bleed), [GameData/data3](https://wiki.melvoridle.com/index.php?title=Module:GameData/data3&action=raw) `combatEffectTemplates` (`BleedDOT.exclusiveGroups`, `DOT`, `Intervaled`, `Proccing`) and the `attacks` and `combatEffects` keys below. Fixed amounts use the game's HP multiplier (10 in Standard).

| Attack | Source | Chance | Bleed damage group |
| --- | --- | --- | --- |
| `melvorD:SunsetStab` | Sunset Rapier | 15% | `Bleed200`: 200% of damage dealt |
| `melvorF:DeadlyCut` | Darksteel Dagger | 100% | `BleedDeadlyCut`: 20 base HP plus 4% of target max HP |
| `melvorF:Rend` | Sanguine Blade | 30% | `Rend0`: 250% after a damaging hit, even on a target that started at full HP |
| `melvorF:Ram` | Dark Horned Elite | 30% | `Bleed100`: 100% of damage dealt |
| `melvorF:Cleave` | Spiked Red Claw | 40% | `Cleave0`: 70 base HP |
| `melvorF:PenetratingSpikeShot` | Legaran Wurm | 20% | `PenetratingSpikeShot0`: `Poisoned` roll, 90 base HP |

[Spiked Red Claw](https://wiki.melvoridle.com/w/Spiked_Red_Claw#Attacks) has a 20% chance to use Savage Spike. Its 100 base HP and the 18 extra base HP while bleeding belong to the same strike. Crushing Claws hits twice, 300 ms apart, not once for 1,700. [Legaran Wurm](https://wiki.melvoridle.com/w/Legaran_Wurm#Attacks) can poison on a hit via Poisonous Hide (20%) and Toxic Needles (20% per hit, five hits). See `data3` `combatPassives.PoisonousHide`, `attacks.ToxicNeedles`, `combatEffects.Poison` (four ticks, 2.5 s apart).

`data3` `monsters[].passives` and `combatPassives` identify Greater Skeletal Dragon's Bone Plate (100% Bleed ignore) and Purity (Bleed immunity on the Mysterious Figure and Ahrenia variants). Neither can supply bleed damage or bleed healing. Check the effect group, not just the modifier name.

The [controlled comparisons](./bleed-observations.md) distinguish two tooltip traps. Rend on a full-health target did not give the advertised 400% after the strike removed HP. An unpoisoned Spike Shot still applied the minimum 1 HP tick. Only poison present at application can supply the 90 base HP damage group.

Auto Eat runs between separate damage callbacks, even within one task (see the controlled observations). Compare the largest individual strike or tick with the threshold. Do not add separate strikes or add the next tick to a direct hit. Partial ignore reduces expected damage but cannot make the worst possible tick smaller.

## Equipment and synergies

Sources: [GameData/data2](https://wiki.melvoridle.com/index.php?title=Module:GameData/data2&action=raw) `items` keyed by the IDs below, [GameData/data](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&action=raw) `skillData` → Summoning → `synergies`, and `data3` `itemSynergies`, `modifiers` and `combatEffects`.

- `melvorF:Elder_Crown` provides +100% bleed lifesteal with Normal damage. The active unlocked Wolf + Unicorn synergy adds 50%. Remove the original loadout's equipment modifiers before applying virtual gear. Do not remove the retained familiar bonus.
- `melvorF:Spiked_Shell_Ring` applies `BleedReflect` on `HitByFirstAttack`, not on the combined damage of a multi-hit attack. Use `combatEffects[0].chance = 20`, not the conflicting 15% tooltip. The roll uses 300% of the incoming **raw** hit, before player DR, then target resistance. Sunset Stab and Ram likewise use the raw hit. See the [controlled observations](./bleed-observations.md).
- `melvorF:Spiked_Shell_Gloves` give 10% Bleed ignore. Together with the ring they add 5 percentage points of Normal resistance before the [triangle](https://wiki.melvoridle.com/w/Combat_Triangle#Normal_Combat_Triangle) and cap, and 30% global evasion **while the player bleeds**. The resistance applies when the tick is calculated on application. Evasion affects attacks, not ticks.
- The gloves can prevent application or end the bleed on a tick. That tick still deals damage. With independent ignore rolls, tick `n` requires `n` failed ignores (application and `n − 1` previous ticks). Its estimated probability is `0.9^n`. See [Bleed Burner Cape](https://wiki.melvoridle.com/w/Bleed_Burner_Cape), `DOT` → `RemoveEffect` and the controlled observations.
- [Blood Ring](https://wiki.melvoridle.com/w/Blood_Ring) is `melvorTotH:Blood_Ring`. Its 15% modifies the **equipment bonuses** for Magic damage and melee/ranged strength, not final Magic damage. [Darksteel Shield](https://wiki.melvoridle.com/w/Darksteel_Shield) is `melvorAoD:Darksteel_Shield`. Neither is eligible for a base-game virtual loadout. There are no `melvorF` versions.
- Combat potion stats are not permanent passives. For example, `melvorTotH:Reaper_Potion_IV` and `melvorF:Damage_Reduction_Potion_IV` apply only while active.

## Estimator approximations

`data3` `combatEffects.Rend1` defines a separate self buff (+20% Max Hit and Accuracy, −20% Attack Interval). Deduction: `StaticSelfCountingModifier` adds one to the initial two turns on application, matching the observed counter of three. `SelfTurnCounting` subtracts one at each `EndOfTurn` and removes the buff at zero. Counting the triggering turn leaves two more turns, not a 10-second timer. This is a data-derived estimate, not a measured duration. Estimate the share of enhanced turns from the probability of landing Rend in the preceding two turns, using independent baseline hit rolls. This does not model feedback into the next special roll.

[Combat § Damage per hit](https://wiki.melvoridle.com/w/Combat#Damage_Per_Hit,_Average_Hit,_and_Damage_Per_Second) gives inclusive, uniformly distributed integer rolls. The three bleed weapons and Ram use `Normal` at 100% amplitude. For variable damage, average the rounded ticks, not the tick of the average hit. Enumerate up to 128 values and use 128 evenly spaced midpoint samples for wider ranges. Sampling can miss a rounding boundary. Use the maximum possible roll, not a sample mean, for safety.

[Special Attacks](https://wiki.melvoridle.com/w/Special_Attacks) scales player chances proportionally above 100%. The first hit uses the normal interval and each additional strike adds its own fixed interval. Use mean turn lengths for mixed specials. For competing weapon and ring opportunities, subtract the probability of still-active applications before accepting another proc. The expected contribution is the remaining probability times the proc chance times the damage of ticks delivered before the estimated kill. For fights longer than 120 s use the last 100 s of a 120 s window. This approximates a long fight, not an exact kill-time distribution. A fixture with a guaranteed proc every 2 s and a 10 s duration must deliver 20 ticks per 10 s even with the ring equipped.

For an incoming proc chance `p`, let `b` be the expected number of following enemy turns occupied by the effect. If `s` is the probability of accepting a new application per turn, `s = p × (1 − b × s)`, hence `s = p / (1 + b × p)`. Apply the same occupancy calculation to estimate how often poison is present before Spike Shot. This treats successive rolls as independent and uses mean attack intervals, not exact effect histories. It can overstate uptime in short fights and misses correlations between poison and bleed. Check against zero-chance, guaranteed, and immunity cases in `combat-sim.test.ts`.
