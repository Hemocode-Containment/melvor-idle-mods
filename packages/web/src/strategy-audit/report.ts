import { evidenceReview } from './evidence.ts';
import type { Source } from './inventory.ts';
import type { Audit, Measurement } from './measure.ts';
import type { Claim, Observation, Variant } from './model.ts';

const categories = {
  safety: 'Safety: do not treat a manual or incomplete clear as idle-safe',
  invalid: 'Access and invalid recommendations',
  cost: 'Time, output and resource differences',
  coverage: 'Methods or transitions the estimator cannot price',
  evidence: 'Results blocked on independent evidence',
  inconclusive: 'Pending or cutoff comparisons: no winner',
};

type Issue = NonNullable<Observation['issue']>;

function link(id: string) {
  return `[${id}](#${id.replace(':', '--')})`;
}

function trialText(variant: Variant, row: Measurement) {
  const { label, state } = variant;
  const setup = [state.base, state.changes, state.manual === false && 'strict idle configuration'].filter(Boolean).join('; ');
  const lines = [`- **${label}** ([state ${row.scenario}](#state-${row.scenario}); ${setup}). ${row.result.replaceAll('\n', '\n  ')}`];
  if (row.lost) lines.push(`  - **Reconstruction loss:** ${row.lost} Do not use this as a reproduction.`);
  lines.push(`  - **Planner:** ${row.planner}`);
  if (row.goals.length) lines.push(`  - Separate analysis: ${row.goals.join('; ')}.`);
  if (row.comparison) lines.push(`  - ${row.comparison}`);
  if (row.issue || row.reason) lines.push(`  - **${row.issue ?? 'Limit'}:** ${row.reason ?? 'See the measured difference above.'}`);
  if (row.limits.length) lines.push(`  - **Limits:** ${row.limits.join('; ')}. Treat dependent choices as partial observations, not winners.`);
  return lines.join('\n');
}

function findings(claims: Claim[], results: Audit['results']) {
  const groups: Record<Issue, Map<string, string>> = {
    safety: new Map(), invalid: new Map(), cost: new Map(), coverage: new Map(), evidence: new Map(), inconclusive: new Map(),
  };
  for (const claim of claims) {
    for (const variant of claim.variants) {
      const row = results.get(variant)!;
      const blocked = row.limits.filter(limit => limit.startsWith('Cape blocked:'));
      const unfinished = row.limits.filter(limit => !limit.startsWith('Cape blocked:'));
      if (blocked.length) groups.evidence.set(claim.id, blocked.join('; '));
      if (unfinished.length) groups.inconclusive.set(claim.id, unfinished.join('; '));
      if (row.lost) groups.invalid.set(claim.id, row.lost);
      if (row.cost && !row.lost && !groups.cost.has(claim.id)) groups.cost.set(claim.id, row.cost);
      if (row.issue && !groups[row.issue].has(claim.id)) {
        groups[row.issue].set(claim.id, `${variant.label}: ${row.reason ?? row.comparison ?? row.result}`);
      }
    }
    if (claim.blocker && !groups.coverage.has(claim.id)) groups.coverage.set(claim.id, claim.blocker);
  }
  const lines: string[] = [];
  for (const kind of Object.keys(groups) as Issue[]) {
    const group = groups[kind];
    if (!group.size) continue;
    lines.push(`### ${categories[kind]} (${group.size} claims)`);
    const byReason = new Map<string, string[]>();
    for (const [id, reason] of group) {
      const list = byReason.get(reason) ?? [];
      list.push(link(id));
      byReason.set(reason, list);
    }
    lines.push([...byReason].map(([reason, ids]) => `- ${reason} ${ids.join(', ')}`).join('\n'));
  }
  return lines;
}

export function render(sources: Source[], claims: Claim[], { results, states }: Audit) {
  const notes = sources.flatMap(s => s.notes);
  const review = evidenceReview();
  const annotations = new Map(claims.map(claim => [claim, review(claim, results)]));
  const selected = new Set(claims);
  const full = notes.reduce((total, note) => total + note.claims.length, 0) === claims.length;
  const applicable = sources.filter(s => s.notes.some(n => n.claims.length));
  const runnable = claims.filter(c => c.variants.length);
  const lines = [
    '# Player strategy audit',
    `**${full ? 'Full audit' : 'Selected case'}** · ${sources.length} pinned published sources (${applicable.length} with claims, ${sources.length - applicable.length} excluded in full), ${notes.length} local notes validated. ${claims.length} claims in this run: ${runnable.length} exercised, ${claims.length - runnable.length} blocked without a runnable comparison. ${results.size} variant runs across ${states.length} distinct overview inputs.`,
    'These are local runs of the web algorithm, not browser observations or in-game safety guarantees. [Frozen player guides](./strategies/INDEX.md) provide hypotheses, not [v1.3.1 mechanics evidence](./INDEX.md). Aliases count once. The 40 unpublished edit links are outside the denominator.',
    '## Findings by player decision',
    '**Do not rely on aggregate Cape or supplied-route timings that depend on unresolved inputs.** In [Raw Salmon controls](./fishing-thresholds.md), mastery 50 moved three percentage points from junk to specials. Mastery 65 or the 25% pool checkpoint removed junk starting with the next action. These trials did not test additional special chance modifiers or natural frequencies. [Township](./township-economy.md) controls measured individual payouts at known Hall efficiencies, not long-term income under changing population and repairs. [Mining](./mining-gloves.md) Copper controls separate ore doubling from gem doubling and show one guaranteed normal roll with charged Gem Gloves. The numbers below describe the estimator, not independent validation of all mechanics.',
    '[Standard HP controls](./hp-observations.md) support applying the shield before Zon, rounding down, and a 10 HP minimum. Auto Eat III triggered at or below its threshold for whole HP. These controls do not establish hidden-level effects or [encounter safety](./combat-and-drops-mechanics.md). [Shrimp controls](./cooking-thresholds.md) measured the ordinary and Pig + Mole success caps and the last Cooking Gloves charge. A capped display alone does not reveal excess raw chance needed to price a negative modifier.',
    'In the [Agility controls](./non-combat-skills-completion.md#agility-course-gap-and-pillar-of-combat), filling the first gap reactivated later obstacles and the Pillar of Combat. The controls did not measure rebuilding costs, so do not rank rebuilds across a gap. [Secret Area](./fishing-areas.md) acquisition time is not established by owning or discovering a Bottle: verify the read action, then measure the route including that unlock.',
    'Mining extra-gem projections must account for the chance cap, off-item modifiers, and gem doubling. Rock mastery changes ore doubling, not gem doubling, in the Copper controls.',
    'Each link leads to the setup, alternatives, code path, and measured limits. A claim may affect more than one decision. The first flagged variant identifies each issue; the ledger retains all controls.',
    `**Separate before/after measurements:** ${claims.filter(c => annotations.get(c)!.some(line => line.startsWith('**Before correction'))).map(c => link(c.id)).join(', ') || 'none for this selection'}.`,
    ...findings(claims, results),
    '## Reading the comparisons',
    'Run `npm run --silent audit:strategies` with Node 22.18+ at the repository root. Append ` -- --case fishing-training:salmon` to select a claim and all its variants. The runner reads only the tracked [synthetic checkpoints](../../fixtures/saves/) and [catalog](../../packages/web/static/catalog.json.gz.b64). Unlisted values stay at the named [checkpoint defaults](../../packages/web/src/save/checkpoints/recipes.ts). A conditional setup is not a reproduction of missing guide inputs.',
    'The [web overview](../../packages/web/src/worker/sim.worker.ts) starts its 59-second work budget before reconstruction. Full fidelity, 24 h/day, manual boss clears allowed and both metrics set to net time saved unless noted. [Dashboard](../../packages/web/src/ui/views.ts) results include the Cape projection, roadmap, mastery, current-stock routes, items, GP, combat, monsters, pets and bank. Level 120 projects base-game methods only. Max is a separate core calculation, not an overview recommendation.',
    'A partial or notRun phase is budget-sensitive, not a rejection. Pending work is not a cutoff; a blocker is a missing prerequisite or evidence, not a completed zero-hour route. Separate jobs get independent budgets. A settled skill target can be visible even when other targets were not searched. A focused next stretch is not a route to the target. A direct forced action is not a planner pick. Compare recurring GP after inputs, not liquidation of saved stock. Do not add overlapping active and passive hours, compare averages to guarantees, or interpret a historical difference as a regression test.',
    '## Source ledger',
  ];
  for (const source of sources) {
    if (!full && !source.notes.some(n => n.claims.some(c => selected.has(c)))) continue;
    lines.push(`### [${source.page.replaceAll('_', ' ')} · revision ${source.revision}](${source.url})`);
    for (const note of source.notes) {
      const included = note.claims.filter(c => selected.has(c));
      if (!full && !included.length) continue;
      lines.push(`[${note.stem}](./strategies/${note.stem}.md). ${note.version}`);
      for (const claim of included) {
        lines.push(`<a id="${claim.id.replace(':', '--')}"></a>\n\n#### ${claim.id}`,
          `**${claim.section}.** ${claim.claim}`, `**Inputs:** ${claim.assumptions}`,
          `**Output:** ${claim.output}. **Code:** ${claim.code}`);
        lines.push(...annotations.get(claim)!);
        if (claim.related?.length) lines.push(`Shared comparisons: ${claim.related.map(id => full ? link(id) : id).join(', ')}.`);
        if (claim.blocker) lines.push(`**Not modeled:** ${claim.blocker}`);
        for (const variant of claim.variants) {
          const row = results.get(variant);
          if (!row) throw Error(`${claim.id}: unexecuted ${variant.label}`);
          lines.push(trialText(variant, row));
        }
      }
      if (full && note.exclusions?.length) lines.push(note.exclusions.map(e => `- **Excluded: ${e.section}.** ${e.reason}`).join('\n'));
    }
  }
  if (states.length) lines.push('## Shared overview results', ...states.map((text, i) => `### State ${i + 1}\n\n${text}`));
  return lines.join('\n\n') + '\n';
}
