# Web Performance, Worker Pool, and Wasm Benchmark

These measurements characterize the production web bundle (`packages/web/dist/`, built with Vite v8.4.0 after the `cape-expansion-v1` catalog capture and mean-only Cave Fish UI changes), scoped Node `profile:advice` runs, a 1–4 worker pool benchmark, and the WebAssembly feasibility ceiling. They measure estimator performance rather than Melvor Idle v1.3.1 mechanics.

## Production Bundle and Browser Trace

Build and bundle audit (`npm run build:web && npm run audit:web`) produced:

| Asset | Raw size | Transfer / gzip |
| --- | ---: | ---: |
| `dist/index.html` | 1.26 kB | 0.69 kB |
| `dist/assets/index-DfftzxZx.css` | 10.99 kB | 3.08 kB |
| `dist/assets/index-BlTfZPH8.js` | 57.77 kB | 19.27 kB |
| `dist/assets/sim.worker-l6KxhqTw.js` | 762.71 kB | 228.23 kB |
| `dist/assets/catalog-fe52383fa9.json` | 4,308.60 kB | 320.92 kB |

Measured in Chromium via `chrome-devtools` MCP (`hwConcurrency: 18`, `deviceMemory: 32`, `prefers-reduced-motion: reduce`):

- **Landing page:** `DOMContentLoaded` `60 ms`, `load` `110 ms`, zero catalog fetch until a save is uploaded.
- **Cold `combat.txt` upload (`12.9 KB`):** `"run"` IPC `13,460 B`, first stage `38 ms`, `simulationStart` `92 ms`, `baseline` painted at `483 ms` (`259,810 B`), overview revisions `2` through `14` (`172.8 kB` to `207.2 kB` each), `complete` at `778 ms` (`298,699 B`). Zero main-thread `longtask` entries, zero console errors, peak main-thread JS heap `8 MB`, `workersSpawned: 1` (primary worker manages any nested `pet-lane` child).
- **Visual and interactive checks:** Verified desktop dark Overview (`combat.txt`, including `Expansion shortcuts not compared` showing `Ancient Market` `0.1978%` / `~505.5` rolls, `Shipwreck Cove` `3550 HP` Barrier / `887` regen / `~457.58` Parrot kills, and `31` Museum milestones / `78` tokens), `fisherman-hardcore-cake-two.txt` (`Raw Cave Fish first discovery` showing mean `181 s`, `2.34%`, safe food cap `696` attempts / `1,392 × Strawberry Cake (Perfect)`, `0%` fallback, zero percentile strings), `Pause` (`"Search paused."`, `Resume` focused), `prefers-reduced-motion: reduce` (`.section-spinner` `animation-name: none`, `0s`), and `375x812x2` mobile dark layout (`scrollWidth === 375`, zero horizontal overflow).

## Scoped Node `profile:advice` Runs

| Save | `method-index` | `gp` | `pets` | `routes` | `max` (cap) | Focused skill (15 s cap) |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `fixtures/saves/fresh.txt` | `0.0 s` | `0.0 s` | `0.0 s` | `0.3 s` | `5.1 s` (capped at 5 s) | `Attack`: `0.2 s` (complete, `144` unlocks) |
| `fixtures/saves/economy.txt` | `0.0 s` | `0.0 s` | `0.0 s` | `0.1 s` | `5.1 s` (capped at 5 s) | — |
| `fixtures/saves/combat.txt` | `0.1 s` | `0.0 s` | `0.0 s` | `0.3 s` | `58.9 s` (capped at 60 s) | `Fishing`: `13.8 s` (capped at 15 s, `1,339` unlocks, `4,546` solves) |

Detailed `Max Skillcape` breakdown on `fixtures/saves/combat.txt` (60 s budget, `--frontier-stats`):

- Progress: `unlocks=85`, `segments=83`, `solves=13673`, `applied=0`, `detourSegments=83`, `detourSolves=13673`, `detourMs=58850`.
- Exclusive time: `acquisition=20 ms`, `refresh=47819 ms` (`81%`), `forecast=10996 ms` (`19%`), `other=83 ms`.
- Frontier counters: `candidateCount=289103`, `sizeSum=1664505`, `sizeMax=62`, `candidateRejectDominated=18548`, `candidateRejectHull=0`, `comparisons=3150236`, `rejectBasic=2208325`, `rejectStock=6442`, `rejectValue=911113`, `passes=24356`, `saleLookups=1870938`, `saleCacheMisses=146181`, `stockStrictChecks=362234`, `avoidableStockStrictChecks=358970`.
- Parent attribution inside a 6 s sample (`1,057` `refresh` calls, `4,848 ms`): `forecast` triggered `761` calls (`4,622 ms`, `96%` of `refresh` time), `acquisition` triggered `14` calls (`24 ms`), and other regions triggered `7` calls (`163 ms`).

## 1–4 Worker Pool Benchmark

Measured concurrent Node `worker_threads` instances each parsing the full `4.3 MB` catalog, decoding `fixtures/saves/combat.txt`, building `snapshot` and `CurrentMethods`, and running the full `createPetFarmJob`:

| Workers | Wall ms | Avg parse ms | Avg snapshot ms | Avg index ms | Avg pet scan ms | Sum JS heap MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 347 | 12 | 30 | 119 | 29 | 35 |
| 2 | 347 | 13 | 33 | 127 | 30 | 69 |
| 3 | 341 | 11 | 32 | 126 | 25 | 127 |
| 4 | 348 | 12 | 33 | 125 | 28 | 157 |

Adding workers duplicates ~`35–40 MB` of heap per worker for the parsed catalog, snapshot, and method index while providing no throughput win (`347 ms` to `348 ms` across 1–4 workers, and `29 ms` for the pet scan itself). **Decision:** keep `pet-lane.ts` capped at one speculative child worker (strictly gated on `hardwareConcurrency >= 4` and `deviceMemory > 4`), with clean fallback to one worker.

## WebAssembly Feasibility Ceiling

6 s V8 CPU profile on `fixtures/saves/combat.txt` (`Max Skillcape`, `5,193` samples):

- Pure combat math (`evaluateDetailedMonsterFight` `14.1%`, `tick` `2.9%`, `meanRoll` `2.0%`, `combat-sim.ts:2359` `1.9%`, `shortId` `1.1%`, `outgoingBleedDps` `0.9%`, `ignoresCombatEffect` `0.7%`): ~`23.6%` exclusive CPU.
- Graph and index construction (`transformations` `7.0%`, `current-methods.ts:1774` `2.3%`, `buildSupplyAnchors` `2.2%`, `potentiallyAvailable` `2.1%`, `add` `1.9%`, `stepBatch` `1.7%`, `anchorsFor` `1.0%`): ~`18.2%`, dominated by JS object and Map allocation.
- GC: `4.9%`.
- Remainder: snapshot orchestration, LRU lookups (`BoundedWorkingSet.get` `1.9%`), and string keying.

Even eliminating `100%` of the ~`24%` combat math kernel with zero JS↔Wasm marshaling cost yields a theoretical whole-page ceiling of `~1.3×` on the time-capped `Max Skillcape` search (still capped on `combat.txt`) and `< 0.1 s` on `method-index`, `gp`, `pets`, and `routes`. **Decision:** reject a WebAssembly port. A follow-up TypeScript optimization should memoize combat fight evaluation across unchanged combat state in `createCapeLedger` (where all eight combat skills in `combat.txt` are already level 99, yet `evaluateDetailedMonsterFight` reruns during `forecast` whenever `SUMMONING` or unrelated thresholds trigger `combat = true`) and evaluate raising `BoundedWorkingSet(8, 96)`.

## Remaining Limits

- Browser traces ran on desktop Chromium (`hwConcurrency: 18`); constrained mobile CPU throttling traces were not captured in this session.
- `combat.txt`, `fresh.txt`, and `economy.txt` all hit the `Max Skillcape` search budget because `createCapeLedger` recomputes combat methods and uncached forecast states during multi-skill rollouts.
