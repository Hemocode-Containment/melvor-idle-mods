import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import type { Claim } from './model.ts';
import type { Audit } from './measure.ts';

// Fixed observations from the pre-correction implementation, never inputs to a simulation.
const before: Record<string, string> = {
  'dragons-den-guide:standard-idle': 'The Standard Sunset Rapier overview exhausted the Node heap before returning advice. An isolated run reached 915 MB of used heap during pet search. This was a supply-search failure, not a measured kill time or a game rule. Use the phase status below to distinguish a completed comparison from a budget cutoff.',
  'combat-guide:supply': 'The local web overview for Starter supplies 3 threw “Maximum call stack size exceeded” during residual supply preparation in current-methods.ts. It returned no settled plan. The state below records the rerun after changing traversal, not a change in game mechanics. An unfinished search is still inconclusive.',
  'beginners-guide:gem-gloves': 'Fresh, 500,000 GP, Copper Ore at mastery 1: a spurious 0.4% doubling bonus gave 2,008 expected gems per 2,000 charges. Gross sales were 765,550 GP and net sales 265,550 GP after one purchase. [Mining controls](./mining-gloves.md).',
  'faq-combat:health-and-styles': 'Combat, Auto Eat III, owned melee versus Plant, level 99. With no extra pet, Finn and Zon respectively, snapshot HP was 990 / 1,000 / 1,019, but the old fight applied bonuses again, giving thresholds of 396 / 400.4 / 419.6 HP. All three passed the 10 HP peak. Separate [Standard HP controls](./hp-observations.md) measured 1,050 HP with Dragonfire Shield and Zon together at level 99 and 1,060 at level 100.',
  'agility-training-mastery:penalties': 'Combat with Agility 99, ten obstacles and Pillar of Generosity. Pit Jump, Cliff Balance and Cave Maze at mastery 98 and 99 both gave −4 Agility XP percentage points and +2 / −1 Prayer cost respectively. Removing slot 1 still retained nine obstacles and the pillar, +13% GP and −7% Agility XP. Do not rely on hypothetical unlock or pillar build times across gaps. [Agility](./non-combat-skills-completion.md).',
  'cooking-training:pig-mole': 'Fresh, Cooking and Fishing 35, Mining 30, Smithing 25, Firemaking 15, Summoning 25. Basic Furnace and Pot, 6 Pig and 16 Mole marks, 25 tablets each. At mastery 1 the pair gave no coal. Salmon / Bread / Basic Soup returned 28.24 / 9.178 / 88.956 XP per active cook without gloves (70.6% success), and 30 / 9.75 / 94.5 with charged gloves (75%). [Failed cooks and tablet use](./summoning.md).',
  'attack-training:style-bonuses': 'Combat checkpoint, empty simulated modifiers and no extra supplies. Accuracy / max hit / melee, ranged and magic evasion: Stab 15,096 / 235 / 6,912, 6,912, 6,912; Slash 12,852 / 241 / 6,912, 6,912, 6,912; Block 13,932 / 235 / 7,104, 7,104, 6,912; Magic 9,331 / 187 / 7,236, 6,912, 7,992. [Combat evidence](./combat-and-drops-mechanics.md).',
  'fishing-training:salmon': 'Fresh, Fishing 35, mastery 1, Barbarian Gloves: Raw and Leaping Salmon returned 28 XP/7 s and 38 XP/7.5 s (4 and 5.0667 XP/s) both at zero pool and at 5,000,000/20,000,000 pool XP. The old model priced only fish catches and missed the scoped junk checkpoint. [Fishing evidence](./fishing-areas.md).',
  'fire-god-dungeon-guide:wasteful-ring': 'Combat checkpoint, Auto Eat III, 990 HP against Ragnar. The banked-ring control gave 396 HP for both virtual sets; wearing it on import gave 445.5 HP for both. The virtual swap was ignored. [Conditional gear](./conditional-gear.md).',
  'township-training-leveling:town-halls': 'Economy, Spring, 126,035 population and fully efficient Grasslands Halls: the adapter counted 0/1/8 Halls but returned 0% tax and 0 GP/h in all three cases. Missing tax also appeared as zero income. Separate [Township controls](./township-economy.md) measured individual payouts, not future population, repairs or payback.',
  'crafting-training:break-even': 'Economy, Crafting 77, Summoning 55, 31 marks and 25 tablets each for Monkey and Pig. A mastery-1 Red D-hide Body required 3 hides to begin and 2.994 per recurring batch, the same as without the synergy. No tablet debit or usage XP was recorded. [Summoning](./summoning.md).',
};

/** Only compare fingerprints. Never recover measurements, decisions, or prose from a prior report. */
export function evidenceReview() {
  const path = '.agents/references/strategy-audit.md';
  const previous = new Map<string, string>();
  if (existsSync(path)) {
    const report = readFileSync(path, 'utf8');
    for (const m of report.matchAll(/<!-- evidence (\S+) ([0-9a-f]+) -->/g)) previous.set(m[1]!, m[2]!);
  }
  return (claim: Claim, results: Audit['results']) => {
    const prior = before[claim.id];
    if (!prior && !claim.evidence) return [];
    const hash = createHash('sha256');
    for (const variant of claim.variants) {
      const row = results.get(variant)!;
      hash.update(JSON.stringify([variant.label, variant.state, row.result, row.planner, row.comparison, row.lost, row.limits, row.goals]));
    }
    const digest = hash.digest('hex');
    const old = previous.get(claim.id);
    return [
      `<!-- evidence ${claim.id} ${digest} -->`,
      ...(old && old !== digest ? ['**Review evidence:** the measured inputs, choices, limits or values changed since the tracked run.'] : []),
      ...(prior ? [`**Before correction (separate measurement):** ${prior}`] : []),
      ...(claim.evidence ? [`**Evidence:** ${claim.evidence}`] : []),
    ];
  };
}
