# Township Economy (v1.3.1)

## Town Hall

- Requires Township level `80` and `40,000` population.
- Maximum `8`, built in Grasslands.
- Base cost: `100,000,000` GP, `100,000` each of Wood, Stone and Bar, `50,000` each of Herbs and Potions (before cost reductions).
- Each Town Hall adds `+10%` tax, worth `1.5` GP per citizen per hourly Township update.

The [Town Hall](https://wiki.melvoridle.com/w/Town_Hall) page states a technical tax cap of `100%` for mods, versus the `80%` unmodded cap. [Township § Repairing Buildings](https://wiki.melvoridle.com/w/Township#Repairing_Buildings) says Town Halls can degrade and that degraded buildings provide less resources or stats, but does not specify how efficiency affects their tax modifier or its rounding.

### Save reconstruction

The web save adapter previously counted built Halls without adding their tax modifier. In the synthetic `economy` checkpoint, Spring, health `100`, population `126,035`, and Town Hall efficiency `100`, setting the Grasslands Hall count to `0`, `1`, and `8` reconstructed `0%` tax and `0` GP/hour in all three cases. The documented fully efficient Hall contribution implies `0%`, `10%`, and `80%`, or `0`, `189,052.5`, and `1,512,420` GP per update before any integer rounding or Township GP modifiers.

The adapter now includes fully efficient Halls, retaining its existing GP rounding. For degraded Halls, it leaves tax and GP/hour unspecified rather than guessing. The exact degraded calculation needs a controlled v1.3.1 in-game observation comparing tax and GP at known Hall counts and efficiencies, including rounding and modifier interactions. Until downstream consumers propagate the missing value, do not rely on advice or projections using Township GP for such saves.

## GP modifiers

Township GP modifiers apply to tax income; global GP modifiers do not. See [gp-modifiers.md](./gp-modifiers.md).

## Gem Gloves

`500,000` GP per `2,000` charges.

Sources: wiki pages `Town_Hall`, `Township`, `Gem_Gloves`.
