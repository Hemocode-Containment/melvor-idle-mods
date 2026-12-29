# Mining Gloves & Gem Gloves (Melvor Idle v1.3.1)

Read this file when accounting for charged Mining gloves in rate or supply calculations.

- **Mining Gloves (`melvorD:Mining_Gloves`)**: Shop purchase costs `75,000 GP` and grants `500` charges (`150 GP / charge`). Each time an **ore** is mined while equipped, ore received is doubled and `1` charge is consumed. No effect on Rune Essence or gem veins.
- **Gem Gloves (`melvorD:Gem_Gloves`)**: Shop purchase costs `500,000 GP` and grants `2,000` charges (`250 GP / charge`). Each time an **ore** is mined while equipped with a charge remaining, one gem is granted from the standard gem table (100% gem chance) and `1` charge is consumed. No effect on Rune Essence or gem veins.
- **Gem table weights (total 40)**: Topaz `20`, Sapphire `7`, Ruby `7`, Emerald `4`, Diamond `2`.
- Gem Gloves guarantee a separate gem roll per eligible Mining action; normal Mining gem chance is `(1 + miningGemChance) * (1 + offItemChance / 100)%` (see `non-combat-skills-completion.md`).

Sources: wiki `Mining_Gloves`, `Gem_Gloves`.
