# Burn and Poison (v1.3.1)

Read this file when modeling Burn or Poison damage in combat.

| Effect | Damage | Duration | Cap (displayed HP) |
| --- | --- | --- | --- |
| `Burn` | 15% of the target's current HP, 10 ticks | 2.5 s | 10,000 |
| `Poison` | 10% of maximum HP, 4 ticks | 10 s | 4,000 |

Damage reduction applies. Only one of each runs on a target at a time.

## Player sources

`Ignite` (10% burn), `Incinerate` (100% burn), `Poisoned_Dagger` / `Poisoned_Shortbow` (20% poison), `Poison_Virulence_Ring` (20% per attack), `Scaled_Shield` (10% when hit), `Dragon` familiar (10% burn per summon attack), `Lethal_Toxins_Potion` I–IV (3/6/10/15% per melee or ranged attack). `Amulet_Of_Poison_Leech` heals 100% of poison damage.

## Monster sources

Spiders (`Venom`, 25% poison), dragons (`LesserDragonbreath`, 25% burn), and the fire and poison specials listed in `DOT_ATTACKS` in `packages/estimator-core/src/rates.ts`.

## Resistance

`Burning_Madness_Gloves` and `Magic_Assistance_Potion` ignore 10% of burns; `Poison_Virulence_Gloves` and `Ranged_Assistance_Potion` ignore 10% of poison.

## Model assumptions

- A new application cannot replace a running one.
- Burn's "current HP" is taken as 75% of maximum for the player (auto-eat) and 50% for a monster.

Sources: wiki `Burn`, `Poison`, `Module:GameData/data2` items, and combat effect and attack definitions in `data` and `data3`.
