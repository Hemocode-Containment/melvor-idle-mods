# Bleed (v1.3.1)

Read this file when modeling bleed damage in combat.

A Bleed deals its total damage in 20 ticks over 10 s and cannot be refreshed or overwritten while active. Monster damage resistance applies to bleeds on monsters; player damage reduction applies to bleeds on the player.

## Attacks

| Attack | Source | Chance | Total bleed damage |
| --- | --- | --- | --- |
| `SunsetStab` | `Sunset_Rapier` | 15% | 200% of the hit |
| `DeadlyCut` | `Darksteel_Dagger` | 100% | 200 + 4% of the target's max HP |
| `Rend` | `Sanguine_Blade` | 30% | 250% of the hit (400% on a full-HP target); while it lasts `+20%` max hit, `-20%` attack interval, `+20%` accuracy |
| `Ram` | `DarkHornedElite` | 30% | 100% of the hit |
| `Cleave` | `SpikedRedClaw` | 40% | 700 |
| `PenetratingSpikeShot` | `LegaranWurm` | 20% | 900, only if the player is poisoned |

`SavageSpike` (`SpikedRedClaw`, 20%) deals 180 extra damage to a bleeding player.

## Gear and synergies

| Item | Effect |
| --- | --- |
| `Darksteel_Shield` | monster takes `+100%` bleed damage |
| `Blood_Ring` | `+25%` bleed lifesteal; `+15` strength bonuses (Magic: `+15%` damage) while the monster bleeds |
| `Elder_Crown` | `+100%` bleed lifesteal |
| `Wolf + Unicorn` synergy | `+50%` bleed lifesteal |
| `Spiked_Shell_Ring` | 20% chance to bleed an attacker for 300% of the damage taken |
| `Spiked_Shell_Gloves` | 10% chance to ignore bleed; with the ring, `+5%` damage reduction and `+30%` evasion while bleeding |

## Model assumptions

- `Rend` uses 250%; `PenetratingSpikeShot` assumes the player is poisoned.
- A bleed is cut short when the monster dies first.
- Buffs tied to bleeding are weighted by the share of the fight spent bleeding.

Sources: wiki `Bleed`, `Module:GameData/data2` items, and combat effect and attack definitions in `data` and `data3`.
