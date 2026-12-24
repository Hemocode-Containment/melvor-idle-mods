# Farming Unlocks & Plot Reference (Melvor Idle v1.3.1)

Read this file when checking locked Farming plots, plot-unlock item costs, or Farming shop upgrades.

## Plot States

In `skills.melvorD:Farming.skillSpecific.plots`, each plot's `state` enum is:
- `0` = Locked
- `1` = Empty
- `2` = Growing
- `3` = Grown
- `4` = Dead

## Item-Gated AoD Plot Unlocks (`melvorAoD:Giant_Clay_Pot`)

All 8 Atlas of Discovery Farming plots require `melvorAoD:Giant_Clay_Pot` plus GP:

| Plot ID | Farming Level | `Giant_Clay_Pot` Cost | GP Cost |
| --- | --- | --- | --- |
| `melvorAoD:AllotmentPlot16` | 5 | 20 | 10,000 |
| `melvorAoD:AllotmentPlot17` | 25 | 100 | 350,000 |
| `melvorAoD:AllotmentPlot18` | 55 | 200 | 100,000 |
| `melvorAoD:AllotmentPlot19` | 85 | 350 | 4,000,000 |
| `melvorAoD:HerbPlot13` | 5 | 20 | 10,000 |
| `melvorAoD:HerbPlot14` | 25 | 100 | 350,000 |
| `melvorAoD:HerbPlot15` | 55 | 200 | 900,000 |
| `melvorAoD:HerbPlot16` | 85 | 350 | 17,000,000 |

- **Combined total (all 8 AoD plots)**: `1,340` `melvorAoD:Giant_Clay_Pot` + `22,720,000 GP`.

## Base & Shop Farming Unlocks

- `melvorD:Farming_Skillcape` (requires Lv 99 Farming)
- `melvorD:Compost` and `melvorD:Weird_Gloop` (always available in Shop)

## Prioritization Rule

- Reserve exact item costs (`melvorAoD:Giant_Clay_Pot`) for all locked Farming plots (`state === 0`) at Tier 1 alongside open Township Tasks. Never dump `Giant_Clay_Pot` for Archaeology Museum Tokens while any AoD plot remains locked.
- Do not block selling excess Lv 99 seeds purely for crop Mastery unless explicitly requested.
