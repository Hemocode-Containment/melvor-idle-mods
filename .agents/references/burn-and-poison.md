# Burn and Poison (v1.3.1)

Read this file when modeling Burn or Poison in normal base-game combat.

| Effect | HP basis at application | Damage | Ticks | Tick interval |
| --- | --- | ---: | ---: | ---: |
| Burn | Current HP | 15% | 10 | 250 ms |
| Poison | Maximum HP | 10% | 4 | 2.5 s |

Frostburn is separate: it deals 3% of current HP (capped at 200 displayed HP) on each of two target turns and increases the target's attack interval by 10%.

[Burn](https://wiki.melvoridle.com/w/Burn) documents a 10,000 total cap in Standard and 100,000 in Adventure, then resistance. [Poison](https://wiki.melvoridle.com/w/Poison) documents the maximum-HP basis. Both [`data3` `combatEffects`](https://wiki.melvoridle.com/index.php?title=Module:GameData/data3&action=raw) entries put `damageCap: 1000` on the `total` damage group, in unscaled HP. `combatEffectTemplates` → `melvorD:DOT` snapshots `max(floor(total / procs), 1)` at application. The [controlled observations](./burn-and-poison-observations.md) confirmed the Poison cap applies before resistance (2,500 per tick at zero resistance, 2,275 at 9%), and that attempting to apply either effect while it is active neither stacks nor refreshes it. A partial ignore can prevent application or terminate the effect on a tick that still deals damage (see [controlled bleed observations](./bleed-observations.md) for the shared timer behavior).

For idle safety, compare the largest possible tick with Auto Eat on its own, not added to the attack. Burn uses full HP as the upper bound; Poison always uses maximum HP. Partial ignore changes uptime, not the bound. See the [damage callback control](./bleed-observations.md#observed).

## Sources and immunity

`Burning_Madness_Ring` and `Shield_Of_Magic_Power` roll their elemental table on 20% and 10% of landed Magic hits, respectively. Each roll splits evenly between Freeze, Burn and Frostburn. The estimator averages Frostburn damage over the wait between applications and the two enemy turns it lasts, and applies its 10% slow while active.

- In [`data3` `attacks`](https://wiki.melvoridle.com/index.php?title=Module:GameData/data3&action=raw), `Ignite`, `Incinerate` and `PoisonedHit` specify their effects in `onhitEffects`. `PoisonedHit` belongs to `Poisoned_Dagger` and `Poisoned_Shortbow`. For monsters, see `melvorD:Venom`, `melvorD:LesserDragonbreath`, `melvorF:Fireball`, `melvorF:BurningFireball`, and the other namespaced entries in `DOT_ATTACKS`. Lesser Dragonbreath has 20 strikes and a 25% Burn roll per hit. Legaran Wurm's `PoisonousHide` adds a 20% `HitWithAttack` Poison roll independent of its `ToxicNeedles` roll.
- In [`data2` `items`](https://wiki.melvoridle.com/index.php?title=Module:GameData/data2&action=raw), `Poison_Virulence_Ring` rolls 20% Poison on landed Normal-damage attacks. Base-game spells and equipment in the estimator do not change the player's damage type, so magic is eligible. `Lethal_Toxins_Potion` I–IV roll 3/6/10/15% on landed melee or ranged attacks only. `Scaled_Shield` rolls 10% on `HitByFirstAttack`, described as when hit once per enemy turn. The estimator treats any landed strike as a turn with an opportunity, without letting later strikes roll again. A landed follow-up after an opening miss was not tested in game. These are separate triggers, not one generic attack chance.
- `Burning_Madness_Ring` rolls the [`data` `combatEffectTables`](https://wiki.melvoridle.com/index.php?title=Module:GameData/data&action=raw) `melvorF:ElementalEffect` table on 20% of landed magic strikes. Its three equal weights yield a 20% / 3 Burn chance per landed strike.
- `Burning_Madness_Gloves` and `Magic_Assistance_Potion` ignore 10% of Burn. `Poison_Virulence_Gloves` and `Ranged_Assistance_Potion` ignore 10% of Poison. See the items' `effectIgnoreChance` group in `data2`. The Golbin Raid leech amulets, rings, arrows, wand, and helmet have `ignoreCompletion: true` and are not normal gear candidates (`data` → `golbinRaid.crateItems`).
- `data3` → `monsters[].passives` and `combatPassives` identify immunity: `Purity` blocks both effects; `CursedRobes` ignores Burn; `PoisonousHide` and `ToxicGlands` ignore Poison. The latter two occur on Legaran Wurm, Giant Moth, Noxious Serpent and Venomous Snake. Immunity prevents damage and any associated healing.
- An active Dragon tablet has a 10% Burn `PostAttack` applicator (`data2` → `Summoning_Familiar_Dragon.combatEffects`). The [live control](./burn-and-poison-observations.md#observed) confirmed it rolls on the player's own attack, even a miss, not on the separate three-second summon attack that consumes a tablet. The estimator counts one such roll per attack action; extra `PostAttack` rolls on later strikes of a multi-hit special were not measured. `data` → `skillData` → Summoning → `synergies` also specifies Yak + Dragon's Burn immunity, Unicorn + Dragon's 100% Burn lifesteal and Centaur + Dragon's extra 10% `PostAttack` Burn for ranged.
- `data3` → `attacks` gives the 20,000 accuracy requirement for unavoidable `Incinerate`, `SlicingWinds`, and `Gust`. It also gives `PoisonedHit` as 90% of the normal roll, or 125% if the target is already poisoned before the strike.

## Estimator approximations

For a landed strike with an intrinsic special and item or potion applicators, multiply the miss-of-effect probabilities conditional on that strike landing. For `n` identical strike opportunities of success probability `p`, the probability of at least one application is `1 − (1 − p)^n`. For example, 20 unavoidable 25% rolls give about 99.68%, not 25% and not 500%. For longer channels, account for each accepted application's probability blocking later strikes until the effect ends. Average the result across selected specials. Distinct sources share the same effect slot.

Estimate uptime by counting attack opportunities blocked while the effect is active, then adding the mean wait for an accepted application. A 2.5-second Burn cannot block a later turn with a three-second period. Ignore rolls shorten duration: tick `n` requires `n − 1` previous ticks not to end the accepted effect. The estimate uses mean attack periods rather than tracking the relative phases of the two fighters. For `PoisonedHit`, estimate the chance of prior Poison from the blocked opportunities, not the strike's own 20% application roll.

Burn damage against a monster uses half of maximum HP, the midpoint of a linear kill; incoming Burn uses a 75% HP food-cost estimate. At 50% or 100% instead of 75%, its uncapped average damage would be roughly two-thirds or four-thirds of that estimate, before per-tick rounding. The HP estimate does not affect the idle-safety bound. Only credit outgoing ticks that could fit after the first application opportunity and before the estimated kill time.
