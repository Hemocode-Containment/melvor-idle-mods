import { strict as assert } from 'node:assert';
import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';
import { startingXp } from './scenarios.ts';
import type { CapeRoute, SkillMasteryPlan } from '../../../estimator-core/src/types.ts';
import type { CurrentMethod, Quantities } from '../../../estimator-core/src/current-method-model.ts';
import { finishSupplySearch } from '../../../estimator-core/src/current-methods.ts';
import { createSearchBudget, runSearchBudget } from '../../../estimator-core/src/search-budget.ts';
import { SIMULATION_WORK_LIMIT_MS } from '../worker/protocol.ts';
import { agilityCourseRate } from '../../../estimator-core/src/agility.ts';
import { computeItemUnitHours, emptySimModifiers, rawActionIntervalMs, simulateSkillMastery } from '../../../estimator-core/src/mastery-sim.ts';
import { markDiscoveryChancePct, markEquippedModifier, masteryFormulaCounts, masteryTokenPoolXpPerAction, summoningTabletUseXp, xpForLevel } from '../../../estimator-core/src/rates.ts';
import { collectActiveModifiers, collectTrackedExpansionConsumables } from '../save/modifiers.ts';

const agility = 'melvorD:Agility';
const astrology = 'melvorD:Astrology';
const summoning = 'melvorD:Summoning';
const woodcutting = 'melvorD:Woodcutting';
const herblore = 'melvorD:Herblore';
const cartography = 'melvorAoD:Cartography';
const archaeology = 'melvorAoD:Archaeology';
const realm = 'melvorD:Melvor';
const fresh: State = { base: 'fresh' };
const economy: State = { base: 'economy' };
const agLevel = 'agility-training-leveling';
const agMaster = 'agility-training-mastery';
const sum = 'summoning-training';
const astro = 'astrology-training';
const cart = 'cartography-training';
const arch = 'archaeology-training';
const bankCode = 'advice/bank-slot.ts computeBankSlotAdvice';
const skillCode = 'current-skill-methods.ts currentSkillMethods; skillcape-routes.ts';
const masterCode = 'mastery-sim.ts simulateSkillMastery; rates.ts masteryTokenPoolXpPerAction';
const skillEvidence = 'non-combat-skills-completion.md; skill-and-mastery-formulas.md';
const bankEvidence = 'bank-and-progression.md';
const idFor = (name: string) => name.includes(':') ? name : `melvorF:${name}`;
const short = (id: string) => id.split(':').at(-1)!;
const meetsLevel = (xp: number, level: number) => level <= 1 || xp > xpForLevel(level);
const fmt = (v: number, digits = 2) => {
  assert(Number.isFinite(v), 'nonfinite audit quantity');
  return String(Number(v.toFixed(digits)));
};
const amounts = (entries: Quantities) => Object.entries(entries).map(([id, n]) => `${short(id)} × ${fmt(n, 5)}`).join(', ') || 'none';
const variant = (state: State, measure: Variant['measure'], label = state.changes ?? state.base): Variant => ({ state, label, measure });

interface Setup {
  levels?: Record<string, number>;
  course?: string[];
  pillar?: string[];
  obstacleMastery?: number;
  builds?: number;
  pool?: number;
  mastery?: Record<string, Record<string, number>>;
  marks?: Record<string, number>;
  gear?: Record<string, string>;
  potion?: [string, string];
  stock?: Record<string, number>;
  stars?: Record<string, [number[], number[]]>;
  pets?: string[];
  hardcore?: boolean;
}

/** Each state starts from a decoded checkpoint, with no snapshot or planner edits. Courses are already paid for. */
function setup(changes: string, input: Setup, base: State['base'] = 'economy'): State {
  const course = input.course?.map(idFor) ?? [];
  const levels = Object.entries(input.levels ?? {}).map(([name, level]) => [name.includes(':') ? name : `melvorD:${name}`, level] as const);
  const gear = Object.entries(input.gear ?? {});
  const details = [changes, input.hardcore && 'Hardcore', levels.map(([id, l]) => `${short(id)} ${l}`).join(', '),
    course.length && `paid course ${course.map(short).join(' → ')}; M${input.obstacleMastery ?? 50}, ${input.builds ?? 1} build(s) each`,
    input.pillar?.map(short).join(' + '), input.pool !== undefined && `Agility pool ${input.pool}%`,
    ...Object.entries(input.mastery ?? {}).map(([id, values]) => `${short(id)} mastery: ${amounts(values)}`),
    ...gear.map(([slot, item]) => `${slot}: ${short(item)}`), input.potion && `active ${short(input.potion[1])}, one charge`,
    input.marks && `marks ${amounts(input.marks)}; tablet discovered for counts >1`, input.stock && `bank ${amounts(input.stock)}`,
    ...Object.entries(input.stars ?? {}).map(([id, ranks]) => `${short(id)} ranks ${ranks[0].join('/')}, unique ${ranks[1].join('/')}`),
    input.pets?.join(', ')].filter(Boolean).join('; ');
  return {
    base, changes: details,
    prepare(save, catalog) {
      if (input.hardcore) save.header.gameMode = save.gameMode = 'melvorF:Hardcore';
      for (const [id, level] of levels) save.skills[id]!.xp = startingXp(level);
      const ag = save.skills[agility]!;
      if (course.length) {
        const { courses, obstacleBuildCount } = ag.skillSpecific as { courses: Record<string, { builtObstacles: Record<number, string>; builtPillars: Record<number, string> }>; obstacleBuildCount: Record<string, number> };
        course.forEach((id, i) => {
          const o = catalog.data.agilityObstacles.find(o => o.base.id === id)?.base;
          assert(o || catalog.allAgilityObstacleModifiers?.[id], `unknown obstacle ${id}`);
          if (o) {
            assert.equal(o.category, i, id);
            assert(meetsLevel(ag.xp, o.level), id);
            for (const req of o.skillReqs ?? []) assert(meetsLevel(save.skills[req.skillId]!.xp, req.level), `${id} needs ${req.skillId} ${req.level}`);
          }
          courses[realm]!.builtObstacles[i] = id;
          obstacleBuildCount[id] = input.builds ?? 1;
          ag.mastery!.actionMastery[id] = startingXp(input.obstacleMastery ?? 50);
        });
        input.pillar?.forEach((id, i) => { courses[realm]!.builtPillars[i] = id; });
      }
      if (input.pool !== undefined) ag.mastery!.masteryPool[realm] = catalog.skillTemplates.find(s => s.id === agility)!.baseMasteryPoolCap! * input.pool / 100;
      for (const [skill, entries] of Object.entries(input.mastery ?? {})) {
        for (const [id, level] of Object.entries(entries)) save.skills[skill]!.mastery!.actionMastery[idFor(id)] = startingXp(level);
      }
      for (const [recipe, [standard, unique]] of Object.entries(input.stars ?? {})) {
        const actions = save.skills[astrology]!.skillSpecific!.actions as { recipe: string; standardModsBought: number[]; uniqueModsBought: number[] }[];
        const action = actions.find(a => a.recipe === idFor(recipe))!;
        const star = catalog.astrologyTemplates.find(a => a.id === action.recipe)!;
        assert(meetsLevel(save.skills[astrology]!.xp, star.level), action.recipe);
        for (const [i, n] of [...standard, ...unique].entries()) {
          const slot = [...star.standardModifiers, ...star.uniqueModifiers][i]!;
          assert(n <= slot.maxCount && (!n || meetsLevel(save.skills[astrology]!.mastery!.actionMastery[action.recipe]!, slot.unlockMasteryLevel)), action.recipe);
        }
        action.standardModsBought = [...standard];
        action.uniqueModsBought = [...unique];
      }
      const discover = (id: string, quantity = 1) => { save.stats.items[id] = { ...save.stats.items[id], TimesFound: quantity }; };
      if (input.marks) {
        const marks = save.skills[summoning]!.skillSpecific!.marksUnlocked as Record<string, number>;
        for (const [name, count] of Object.entries(input.marks)) {
          const mark = catalog.summoningTemplates.find(t => t.id === idFor(name))!;
          assert(meetsLevel(save.skills[summoning]!.xp, mark.level), name);
          marks[mark.id] = count;
          if (count > 1) discover(mark.productItemId!);
        }
      }
      for (const [id, quantity] of Object.entries(input.stock ?? {})) {
        save.bank.tabs[0]![id] = quantity;
        discover(id, quantity);
      }
      for (const [name, item] of gear) {
        const player = save.combat.player;
        const slot = player.equipmentSets[player.equipmentSet]!.equipment.find(e => e.slot === `melvorD:${name}`)!;
        assert(!slot.equipped && catalog.allItemModifiers?.[item], `invalid ${name} or ${item}`);
        Object.assign(slot, { equipped: true, item, quantity: 1 });
        discover(item);
      }
      if (input.potion) {
        const [skill, item] = input.potion;
        save.potions.active[skill] = { item, charges: 1 };
        discover(item);
      }
      if (input.pets) save.pets.push(...input.pets);
      if (gear.length) {
        const active = collectActiveModifiers(save, catalog);
        const tracked = collectTrackedExpansionConsumables(save, catalog);
        for (const [slot, id] of gear) {
          const isTrackedConsumable = slot === 'Consumable' && /^(melvorAoD|melvorTotH|melvorItA):/.test(id) &&
            tracked.some(entry => entry.itemId === id);
          assert(isTrackedConsumable || active.some(m => m.source.startsWith(`equipment:melvorD:${slot}:${id}:`)), `inactive ${id}`);
        }
      }
    },
    verify(snapshot, save) {
      assert.equal(snapshot.isHardcore, !!input.hardcore);
      for (const [id, level] of levels) {
        assert.equal(save.skills[id]!.xp, startingXp(level));
        if (id.startsWith('melvorD:')) assert.equal(snapshot.skills[id]!.xp, save.skills[id]!.xp, id);
      }
      for (const [slot, id] of gear) {
        const player = save.combat.player;
        assert(player.equipmentSets[player.equipmentSet]!.equipment.some(e => e.equipped && e.slot === `melvorD:${slot}` && e.item === id));
        if (snapshot.items[id]) assert(snapshot.items[id].equipped, id);
      }
      for (const [id, quantity] of Object.entries(input.stock ?? {})) assert.equal(snapshot.items[id]?.bankQty, quantity, id);
      for (const [id, n] of Object.entries(input.marks ?? {})) assert.equal(snapshot.summoningMarkCounts[idFor(id)], n, id);
      if (input.pool !== undefined) assert.equal(snapshot.skills[agility]!.masteryPoolXp, snapshot.skills[agility]!.baseMasteryPoolCap * input.pool / 100);
      for (const [skill, actions] of Object.entries(input.mastery ?? {})) for (const [name, l] of Object.entries(actions)) {
        const action = snapshot.skills[skill]!.masteryActions.find(a => a.id === idFor(name));
        if (action) assert.equal(action.masteryLevel, l, name);
        else assert.equal(save.skills[skill]!.mastery!.actionMastery[idFor(name)], startingXp(l));
      }
      for (const id of course.filter(id => id.startsWith('melvorF:'))) {
        assert(snapshot.agilityBuiltObstacleIds.includes(id), id);
        assert.equal(snapshot.skills[agility]!.masteryActions.find(a => a.id === id)!.masteryLevel, input.mastery?.[agility]?.[short(id)] ?? input.obstacleMastery ?? 50);
      }
      if (input.pillar?.length === 1) assert.equal(snapshot.agilityBuiltPillarId, input.pillar[0]);
      if (input.potion && snapshot.activePotions?.[input.potion[0]]?.itemId !== input.potion[1]) return `Active ${input.potion[1]} absent from snapshot upkeep.`;
      const lost = course.filter(id => !snapshot.agilityBuiltObstacleIds.includes(id));
      if (lost.length) return `Built obstacles omitted from action list: ${lost.map(short).join(', ')}. Their active modifiers are separate.`;
    },
  };
}

function describeRoute(route?: CapeRoute): string {
  if (!route) return 'no route returned';
  const steps = route.steps.filter(s => s.kind === 'train');
  return `${route.blockedBy ? `blocked: ${route.blockedBy}; prefix` : 'route'} ${fmt(route.elapsedHours)} h (${fmt(route.trainingHours)} training, ${fmt(route.prepHours)} prep): ${steps.map(s => `${s.action} → ${s.toLevel ?? '?'}`).join(', ') || 'no training step'}`;
}
function routes(c: Context, id: string, level: 99 | 120 = 99): string {
  const row = c.timed.skills.find(s => s.skillId === id);
  const target = row?.targets.find(t => t.level === level);
  const focused = c.focused.skillcapes?.skills.find(s => s.skillId === id)?.targets.find(t => t.level === level);
  const show = (t: typeof target) => t?.reached ? 'already reached' : describeRoute(t?.currentStock ?? t?.fastest);
  return `${short(id)} ${level} timed ${c.timed.phases.routes}${row?.summaryStopped ? ' (stopped)' : ''}: ${show(target)}${focused ? `; focused: ${show(focused)}` : ''}`;
}
function masteryPlan(p: SkillMasteryPlan | undefined): string {
  return p ? `${p.nextActionSummary}; ${p.supplyWarning ? `time unavailable: ${p.supplyWarning}` : `${fmt(p.totalActiveHours)} active h, ${fmt(p.totalGatherHours)} gather h`}; pool: ${p.poolSummary}` : 'no plan returned';
}
function masteryAdvice(c: Context, id: string): string {
  const plan = c.timed.plan.skillMasteryPlans.find(p => p.skillId === id);
  const focus = c.focused.skillMasteryPlans?.find(p => p.skillId === id);
  return `Mastery: ${masteryPlan(plan)}${focus ? `; focused: ${masteryPlan(focus)}` : ''}`;
}
function bank(c: Context, match: RegExp): string {
  const describe = (b: Context['bank']) => {
    const rows = [...b.tokenSources, ...b.completedSources].filter(r => match.test(r.id) || match.test(r.label));
    return `next ${b.recommended.label}; ${b.current.modifierBankSlots} modifier slots; ${rows.map(r => {
      const time = r.claimed ? 'claimed' : r.claimableNow ? 'ready' : r.hoursEstimate === undefined ? 'unpriced' : `${fmt(r.hoursEstimate)} h`;
      return `${short(r.id)} +${r.slotsGranted} ${time} (${r.progressLabel})`;
    }).join('; ') || 'no matching source'}`;
  };
  return `Bank: ${describe(c.bank)}${c.focusedBank ? `; focused: ${describe(c.focusedBank)}` : ''}`;
}
function gp(c: Context): string {
  const describe = (g: typeof c.timed.plan.gpComparison) => {
    const pick = g?.rows.find(r => r.skillId === agility)?.direct ?? g?.rows.find(r => r.skillId === agility)?.best;
    return `${g?.searchStopped ? 'partial; ' : ''}${pick ? `${pick.name} ${fmt(pick.gpPerHour)} GP/h` : 'no Agility pick'}; overall ${g?.active?.name ?? 'none'}`;
  };
  return `GP: ${describe(c.timed.plan.gpComparison)}${c.focused.gpComparison ? `; focused: ${describe(c.focused.gpComparison)}` : ''}`;
}
function supply(c: Context, m: CurrentMethod, skill: string, discrete = false): string {
  const stock = discrete ? Object.fromEntries(Object.values(c.snapshot.items).filter(i => i.bankQty > 0).map(i => [i.id, i.bankQty])) : undefined;
  const plans = finishSupplySearch(runSearchBudget(createSearchBudget(SIMULATION_WORK_LIMIT_MS), c.methods.solve(m, { stock, discrete, manual: !m.idleSafe })));
  const best = plans.reduce<typeof plans[number] | undefined>((a, p) => !a || p.batchHours < a.batchHours ? p : a, undefined);
  return `${discrete ? 'saved stock' : 'self-supply'}: ${best ? `${fmt(best.activeHours * 3600)} active + ${fmt(best.passiveHours * 3600)} passive s, ${fmt(best.xp[skill] ?? 0)} XP incl. prep, ${fmt(best.startingGp)} GP up front${best.startingGp > c.snapshot.gp ? ' (short)' : ''}, ${best.idleSafe ? 'idle' : 'manual'}` : 'no resolved input path'}`;
}

function order(c: Context, skillId: string, groups: [string, string[]][]): string {
  const skill = c.snapshot.skills[skillId]!;
  const mods = emptySimModifiers();
  const unitHours = computeItemUnitHours(c.snapshot, mods);
  return groups.map(([label, forcedOrder]) => {
    for (const id of forcedOrder) assert(skill.masteryActions.some(a => a.id === id && a.levelReq <= skill.level), id);
    const sim = simulateSkillMastery({ snapshot: c.snapshot, skill, mods, unitHours, stopAtAllBase99: true, forcedOrder });
    return `${label}: ${sim.reachedTarget ? 'all base M99' : 'unfinished'}, ${masteryPlan(sim.plan)}`;
  }).join('; ');
}

const earlyCourse = ['CargoNet', 'BalanceBeam', 'PitJump', 'GapJump', 'TreeClimb', 'RaftDrifting', 'HeatTrap', 'TreeHang'];
const course80 = ['CargoNet', 'BalanceBeam', 'BalanceSeesaw', 'GapJump', 'MountainClimb', 'TreeBalance', 'HeatTrap', 'TreeHang', 'IceJump'];
const course90 = [...course80.slice(0, 7), 'SpikeJump', 'IceJump', 'BoulderMove'];
const prereqs = { Farming: 60, Woodcutting: 80, Firemaking: 80, Defence: 70, Prayer: 70, Cooking: 60, Mining: 60, Slayer: 60, Thieving: 60 };
const latePrereqs = { ...prereqs, Woodcutting: 99, Firemaking: 99 };
const stages = [
  ...[1, 10, 20, 30, 40, 50, 60, 70].map((level, i) => setup(`level ${level}, paid guide course`, { levels: { ...prereqs, Agility: level }, course: earlyCourse.slice(0, i + 1) })),
  setup('80 before swaps', { levels: { ...prereqs, Agility: 80 }, course: [...earlyCourse, 'IceJump'] }),
  setup('80 after swaps', { levels: { ...prereqs, Agility: 80 }, course: course80 }),
  setup('90 before Spike Jump', { levels: { ...latePrereqs, Agility: 90 }, course: [...course80, 'BoulderMove'] }),
  setup('90 after Spike Jump', { levels: { ...latePrereqs, Agility: 90 }, course: course90 }),
];
const agM90 = setup('level 99 guide course, all built obstacles at M90 and 95% pool', { levels: { ...latePrereqs, Agility: 99 }, course: course90, obstacleMastery: 90, pool: 95 });
const agM99 = setup('level 99 guide course, all built obstacles at M99 and 95% pool', { levels: { ...latePrereqs, Agility: 99 }, course: course90, obstacleMastery: 99, pool: 95 });

function courseRates(c: Context): Observation {
  const skill = c.snapshot.skills[agility]!;
  const method = c.methods.forSkill(agility).find(m => m.id.endsWith(':built-course'));
  const options = c.snapshot.agilityCatalog!.obstacles.filter(o => ['melvorF:BalanceSeesaw', 'melvorF:MountainClimb', 'melvorF:TreeBalance', 'melvorF:IceJump', 'melvorF:SpikeJump', 'melvorF:BoulderMove'].includes(o.id));
  return {
    result: method ? `${fmt(method.hours * 3600)} s/lap, ${fmt((method.xp[agility] ?? 0) / method.hours)} XP/h, ${fmt(method.gp / method.hours)} gross GP/h; recurring inputs ${amounts(method.inputs)}. Current Agility XP modifier ${fmt(skill.xpModPct)}%, interval ${fmt(skill.intervalModPct)}%.` : 'No eligible built course returned.',
    planner: `${routes(c, agility)}; ${gp(c)}; ${masteryAdvice(c, agility)}`,
    comparison: `Quoted prices, not costs already paid: ${options.map(o => `${o.name} ${o.level <= skill.level && (o.skillReqs ?? []).every(r => (c.snapshot.skills[r.skillId]?.level ?? 0) >= r.level) ? 'level-eligible' : 'level-locked'}, ${o.liveGpCost} GP, ${o.liveScCost ?? 0} SC, ${amounts(Object.fromEntries(o.liveItemCosts.map(i => [i.itemId, i.quantity])))}`).join('; ')}. Affordability and required consecutive tiers are separate. Each previous build discounts item costs 4 percentage points up to 40%; GP and SC are separate. No refunds. Standalone built-course gross GP ${fmt(agilityCourseRate(c.snapshot, emptySimModifiers(), { kind: 'built' }))}/h.`,
    issue: 'coverage',
    reason: 'Built-course-only index does not replay sequential construction, M99 penalty transitions or stock consumption. Compare levels separately, not summed projected times.',
  };
}
function agMastery(c: Context): Observation {
  const skill = c.snapshot.skills[agility]!;
  const actions = skill.masteryActions.filter(a => c.snapshot.agilityBuiltObstacleIds.includes(a.id));
  const formula = masteryFormulaCounts(skill);
  const tokenXp = masteryTokenPoolXpPerAction({ realmUnlockedActions: formula.unlockedActions, offItemChancePct: c.snapshot.globalModifiers.offItemChancePct, baseMasteryPoolCap: skill.baseMasteryPoolCap, flatMasteryTokens: c.snapshot.globalModifiers.flatMasteryTokens });
  const lap = actions.reduce((n, a) => n + rawActionIntervalMs(skill, a, emptySimModifiers(), c.snapshot.globalModifiers.halveSkillInterval) / 1000, 0);
  return {
    result: `${fmt(lap)} s/lap, ${actions.length} token rolls/lap; expected ${fmt(tokenXp * actions.length * 3600 / lap / skill.baseMasteryPoolCap * 100, 4)}% of base pool/h from tokens only. Ordinary pool income is additional. Guide figures 2.5–3.4% and ~6.7% require its unspecified late-game setup.`,
    planner: masteryAdvice(c, agility),
    comparison: `Single-action diagnostic, forced to 99 each: ${order(c, agility, [['fast slots', ['melvorF:MountainClimb', 'melvorF:TreeBalance']], ['global mastery slot', ['melvorF:TreeClimb', 'melvorF:RaftDrifting']]])}. This is not a legal full-course order or the guide's pool-to-90 strategy.`,
    issue: 'coverage', reason: 'Base-only mastery simulator does not enforce consecutive tiers, rebuilding costs or replay guide pool spending and shortening; no full-course winner inferred.',
  };
}
const penaltyCourse = ['CargoNet', 'RopeJump', 'PitJump', 'GapJump', 'CliffBalance', 'TreeHop', 'WaterTrap', 'SpikeJump', 'CaveMaze', 'BoulderMove'].map(idFor);
function penaltyState(level: 98 | 99, gap = false): State {
  const agilityXp = startingXp(99);
  const xp = startingXp(level);
  return {
    base: 'combat',
    changes: `Combat checkpoint with Agility XP ${agilityXp} and paid specified ten-tier Melvor course, Generosity pillar, build counts 1. Pit Jump, Cliff Balance, Cave Maze mastery XP ${xp} (M${level}); other obstacle mastery inherited. ${gap ? 'Delete tier-2 Rope Jump to create an invalid course gap.' : 'Consecutive slots 0–9.'} The checkpoint retains its original other-skill levels and inventory; historical construction prerequisites are not asserted.`,
    prepare(save) {
      const skill = save.skills[agility]!;
      skill.xp = agilityXp;
      const specific = skill.skillSpecific as { courses: Record<string, { builtObstacles: Record<number, string>; builtPillars: Record<number, string> }>; obstacleBuildCount: Record<string, number> };
      const course = specific.courses[realm]!;
      course.builtObstacles = Object.fromEntries(penaltyCourse.map((id, index) => [index, id]));
      if (gap) delete course.builtObstacles[1];
      course.builtPillars = { 0: 'melvorF:PillarofGenerosity' };
      for (const id of penaltyCourse) specific.obstacleBuildCount[id] = 1;
      for (const id of ['melvorF:PitJump', 'melvorF:CliffBalance', 'melvorF:CaveMaze']) skill.mastery!.actionMastery[id] = xp;
    },
    verify(snapshot, save) {
      assert.equal(snapshot.skills[agility]!.xp, agilityXp);
      assert.equal(snapshot.skills[agility]!.level, 99);
      const specific = save.skills[agility]!.skillSpecific as { courses: Record<string, { builtObstacles: Record<number, string>; builtPillars: Record<number, string> }>; obstacleBuildCount: Record<string, number> };
      const course = specific.courses[realm]!;
      assert.equal(Object.keys(course.builtObstacles).length, gap ? 9 : 10);
      assert.equal(course.builtObstacles[1], gap ? undefined : 'melvorF:RopeJump');
      assert.equal(course.builtPillars[0], 'melvorF:PillarofGenerosity');
      for (const id of penaltyCourse) assert.equal(specific.obstacleBuildCount[id], 1);
      for (const id of ['melvorF:PitJump', 'melvorF:CliffBalance', 'melvorF:CaveMaze']) {
        assert.equal(save.skills[agility]!.mastery!.actionMastery[id], xp);
        assert.equal(snapshot.skills[agility]!.masteryActions.find(a => a.id === id)?.masteryLevel, level);
      }
    },
  };
}
function penalties(c: Context): Observation {
  const skill = c.snapshot.skills[agility]!;
  const relevant = collectActiveModifiers(c.save, c.catalog).filter(e =>
    e.source.startsWith('agility:') && ['melvorD:skillXP', 'melvorD:currencyGain', 'melvorD:flatPrayerPointCost'].includes(e.effect.modifierId));
  const built = c.methods.forSkill(agility).find(m => m.id.endsWith(':built-course'));
  return {
    result: `Agility XP modifier ${fmt(skill.xpModPct)}%; global GP modifier ${fmt(c.snapshot.globalModifiers.currencyGainPct)}%; obstacle modifier sources ${relevant.map(e => `${e.source}: ${short(e.effect.modifierId)} ${e.effect.value}${e.effect.skillId ? ` (${short(e.effect.skillId)})` : ''}`).join('; ')}. The collected list is raw adapter input; it is not evidence that the game applied M99 negative-halving.`,
    planner: `${routes(c, agility)}; ${gp(c)}; ${masteryAdvice(c, agility)}`,
    comparison: `Built lap ${built ? `${fmt(built.hours * 3600)} s, ${fmt((built.xp[agility] ?? 0) / built.hours)} Agility XP/h, ${fmt(built.gp / built.hours)} GP/h; obstacles ${built.setup.join(', ')}` : 'not generated'}. Negative Cliff Balance prayer cost versus beneficial Cave Maze prayer effect must be checked separately from Pit Jump XP and global GP. A gap course is intentionally invalid, so a generated lap is not proof of player eligibility.`,
    issue: 'evidence', reason: 'Compare 98/99 and gap with independent game mechanics evidence. Raw modifiers in save reconstruction do not themselves demonstrate that source-specific halving or course legality is honored.',
  };
}
const agGuide: Claim[] = [
  { id: `${agLevel}:base-course`, section: 'Base Game: fill the course, then swap the slow obstacles',
    claim: 'Fill the course through 90; replace Pit Jump, Tree Climb and Raft Drifting at 80 and Tree Hang at 90.',
    assumptions: 'Paid courses; M50, requirements already met; before/after swaps use identical skill levels and pool.', output: 'Built course XP/h, GP/h, costs, mastery and visible route',
    code: `current-skill-methods.ts agilityMethods; ${skillCode}`, phases: ['routes', 'gp'], variants: stages.map(s => variant(s, courseRates)), evidence: skillEvidence },
  { id: `${agLevel}:build-costs`, section: 'Base Game: fill the course, then swap the slow obstacles',
    claim: 'Course has material, GP and Slayer Coin costs and repeated builds can lower item cost.',
    assumptions: 'Level 80, M80, zero pool; compare zero and ten previous builds.', output: 'Live build prices and bank recommendation',
    code: `game-adapter.ts getObstacleBuildCosts; ${bankCode}`, phases: ['routes', 'bank'],
    variants: [0, 10].map(builds => variant(setup(`${builds} previous builds`, { levels: { ...prereqs, Agility: 80 }, course: course80, obstacleMastery: 80, builds, pool: 0 }), courseRates)),
    evidence: `${skillEvidence}; ${bankEvidence}` },
  { id: `${agLevel}:xp-gp`, section: 'Leveling boosters: XP, time and GP',
    claim: 'Trade global XP for GP using Book of Scholars or Fine Coinpurse; interval and GP equipment change courses.',
    assumptions: 'Same conditional paid level 90 course, M50; same shield slot, no acquisition credited.', output: 'Built course XP/h and GP/h and normal visible recommendations',
    code: `agility.ts agilityCourseRate; ${skillCode}`, phases: ['routes', 'gp', 'bank'],
    variants: [
      setup('no shield', { levels: { ...latePrereqs, Agility: 90 }, course: course90 }),
      setup('Book of Scholars', { levels: { ...latePrereqs, Agility: 90 }, course: course90, gear: { Shield: 'melvorF:Book_Of_Scholars' } }),
      setup('Fine Coinpurse', { levels: { ...latePrereqs, Agility: 90 }, course: course90, gear: { Shield: 'melvorF:Fine_Coinpurse' } }),
      setup('Aorpheats ring', { levels: { ...latePrereqs, Agility: 90 }, course: course90, gear: { Ring: 'melvorD:Aorpheats_Signet_Ring' } }),
      setup('Performance Enhancing IV, Herblore 62 recipe M90', { levels: { ...latePrereqs, Agility: 90, Herblore: 62 }, course: course90, mastery: { [herblore]: { Performance_Enhancing_Potion: 90 } }, potion: [agility, 'melvorF:Performance_Enhancing_Potion_IV'] }),
    ].map(s => variant(s, courseRates)), evidence: `${skillEvidence}; gp-modifiers.md; potion-consumption.md`,
    blocker: 'Expansion obstacles, capes and Eagle are not base course actions; production and ownership of their consumables are not free.' },
  { id: `${agLevel}:pillar-bank`, section: 'Leveling boosters: XP, time and GP',
    claim: 'Pillar of Generosity gives global GP and bank capacity, but selecting it displaces another active pillar.',
    assumptions: 'Level 99 and full paid course, identical M50 setup; compare no pillar, paid Skilling pillar and paid Generosity pillar. Acquisition and previous build sunk costs are not included.',
    output: 'Bank capacity, source readiness, built-course XP/GP and visible recommendations', code: `agility.ts agilityCourseRate; ${bankCode}`, phases: ['routes', 'gp', 'bank'],
    variants: [
      setup('no pillar', { levels: { ...latePrereqs, Agility: 99 }, course: course90 }),
      setup('already paid Pillar of Skilling', { levels: { ...latePrereqs, Agility: 99 }, course: course90, pillar: ['melvorF:PillarofSkilling'] }),
      setup('already paid Pillar of Generosity', { levels: { ...latePrereqs, Agility: 99 }, course: course90, pillar: ['melvorF:PillarofGenerosity'] }),
    ].map(s => variant(s, c => { const result = courseRates(c); return { ...result, comparison: `${result.comparison} ${bank(c, /PillarofGenerosity|ElitePillarOfEndowment/)}` }; })),
    blocker: 'Elite Endowment versus Expertise requires the unmodeled ToTH 15-tier course, and Abyssal Sloth requires an unmodeled Abyssal course. No free pillar switch or claimed acquisition time.', evidence: `${skillEvidence}; ${bankEvidence}` },
  { id: `${agLevel}:toth-course`, section: 'Throne of the Herald: levels 100–118; Level 118–120 alternatives',
    claim: 'Build Forest Maze, Forest Jog, Cave Trap and Freezing Climb, then choose Mountain Trail for XP, Waterfall Crossing for combat or Lava Trail for pillar access.',
    assumptions: 'Other-skill prerequisites, build GP/SC and materials are charged.', output: 'Level 100–120 route, mastery and combat safety',
    code: skillCode, phases: ['routes', 'bank'], variants: [],
    blocker: 'Committed catalog only has base-game obstacles, no ToTH course action, build requirements or simulated 100–120 lap; virtual Agility level is capped at 99. Captured modifier effects alone cannot produce the missing route or safety estimate.',
    evidence: 'completion-speedups-and-unlocks.md; non-combat-skills-completion.md' },
];
const agMasterClaims: Claim[] = [
  { id: `${agMaster}:penalties`, section: 'Reduce interval to earn Mastery Tokens faster',
    claim: 'Obstacle mastery 99 halves negative obstacle modifiers; courses require consecutive tiers.',
    assumptions: 'Three paired combat-checkpoint states reproduce the requested M98/M99 controls and invalid missing tier 2, without claiming unmodeled historical construction prerequisites.',
    output: 'Agility XP, GP modifier, raw prayer-source effects, built-lap eligibility and visible choices',
    code: `save/modifiers.ts collectActiveModifiers; current-skill-methods.ts agilityMethods; ${skillCode}`, phases: ['routes', 'gp'],
    variants: [variant(penaltyState(98), penalties), variant(penaltyState(99), penalties), variant(penaltyState(99, true), penalties)],
    evidence: skillEvidence },
  { id: `${agMaster}:tokens`, section: 'Reduce interval to earn Mastery Tokens faster',
    claim: 'Run fast obstacles and spend pool on slow ones, first to M90 and then M99; shorten the course after expansion tiers are complete.',
    assumptions: 'Paid level-99 guide course with 95% pool; compare obstacles currently at M90 and M99.', output: 'Token pool rate and action-level mastery diagnostics',
    code: masterCode, phases: ['routes'], variants: [variant(agM90, agMastery), variant(agM99, agMastery)], evidence: skillEvidence },
  { id: `${agMaster}:direct`, section: 'Direct mastery bonuses instead of token throughput',
    claim: 'Compare Traps Potion, Eagle + Devil and Tree Climb against interval/token throughput.',
    assumptions: 'Same legal full course; guide estimates about +20% mastery but supplies no separate build.', output: 'Supplied full-course mastery and token rates', code: masterCode, phases: ['routes'], variants: [],
    blocker: 'Guide omits complete direct-mastery build; ToTH synergy and recipes are absent from the base catalog. The base mastery simulator does not simulate course cadence or pool-to-90 order. An invented +20% modifier would not reproduce the recipe, charges or opportunity cost.', evidence: `${skillEvidence}; summoning.md` },
];

const summonStock = { 'melvorD:Normal_Logs': 500, 'melvorF:Summoning_Shard_Green': 500 };
const summonEarly = setup('Summoning 5; Ent first mark, one mark before tablet discovery', {
  levels: { Summoning: 5 }, marks: { Ent: 1 }, stock: summonStock,
}, 'fresh');
const summonEquipped = setup('Summoning 5; Ent mark level 2 and existing tablets', {
  levels: { Summoning: 5 }, marks: { Ent: 6 }, stock: { ...summonStock, 'melvorF:Summoning_Familiar_Ent': 500 },
  gear: { Summon1: 'melvorF:Summoning_Familiar_Ent' },
}, 'fresh');
const summonPair = setup('Summoning 25 and Fishing/Cooking 60, Pig+Octopus marks 6, tablet stock', {
  levels: { Summoning: 25, Fishing: 60, Cooking: 60 }, marks: { Pig: 6, Octopus: 6 },
  stock: { 'melvorF:Summoning_Familiar_Pig': 2000, 'melvorF:Summoning_Familiar_Octopus': 2000 },
}, 'fresh');
const summonNoPair = setup('Summoning 25 and Fishing/Cooking 60, Pig and Octopus marks 1', {
  levels: { Summoning: 25, Fishing: 60, Cooking: 60 }, marks: { Pig: 1, Octopus: 1 },
}, 'fresh');
const summonCraft = setup('Summoning 90 and Ent/Devil marks at 6, stocked ingredients', {
  levels: { Summoning: 90, Woodcutting: 60, Firemaking: 90 }, marks: { Ent: 6, Devil: 6 },
  stock: { 'melvorD:Normal_Logs': 2000, 'melvorF:Summoning_Shard_Green': 1000, 'melvorF:Summoning_Shard_Silver': 1000, 'melvorF:Summoning_Shard_Black': 1000 },
}, 'economy');

function summonMarks(c: Context): Observation {
  const mark = c.snapshot.summoningMarks!.find(m => m.id === 'melvorF:Ent')!;
  const methods = c.methods.forSkill(woodcutting).filter(m => m.skillPetRolls?.some(r => r.skillId === woodcutting));
  const method = methods.find(m => m.id.includes('Normal')) ?? methods[0];
  assert(method);
  const roll = method.skillPetRolls!.find(r => r.skillId === woodcutting)!;
  const seconds = roll.intervalMs / 1000;
  const unarmed = Math.min(1, markDiscoveryChancePct(markEquippedModifier(false, false), roll.intervalMs, mark.tier) / 100);
  const armed = Math.min(1, markDiscoveryChancePct(markEquippedModifier(false, true), roll.intervalMs, mark.tier) / 100);
  const recipes = c.methods.forSkill(summoning).filter(m => m.id.includes(':melvorF:Ent:'));
  const normal = recipes.find(m => Object.keys(m.inputs).includes('melvorD:Normal_Logs'));
  return {
    result: `Ent ${mark.count} marks, tablet ${mark.tabletDiscovered ? 'discovered' : 'not yet discovered'}; ${method.name} ${fmt(seconds)} s raw action; expected ${fmt(method.hours / unarmed * 60)} min/mark without familiar versus ${fmt(method.hours / armed * 60)} min equipped, active cycle only. Guide's tier-1 20/10 min are older estimates; v1.3.1 equipped multiplier is 2.5, not 2. Tablet-use XP at Ent level 1 is ${fmt(summoningTabletUseXp(1, roll.intervalMs))}/tablet before skill XP modifiers.`,
    planner: `${routes(c, summoning)}; pet scan ${c.timed.phases.pets}; ${c.timed.plan.petFarms?.active?.petName ?? 'no active pet pick'}`,
    comparison: normal ? `One Ent craft: ${fmt(normal.xp[summoning] ?? 0)} XP, ${amounts(normal.inputs)} consumed expected, ${amounts(normal.outputs)} produced; ${supply(c, normal, summoning)}; ${supply(c, normal, summoning, true)}. Stock run does not credit free recurring stock. First mark alone does not unlock further drops until a batch has actually been crafted.` : 'No Ent recipe returned; unknown or locked ingredients are not free.',
    issue: 'evidence', reason: 'The average is not guaranteed and excludes respawn/downtime beyond this actual method; equipped case requires charges and sourcing.',
  };
}
function summonTraining(c: Context): Observation {
  const paired = c.methods.forSkill('melvorD:Fishing').filter(m => m.id.endsWith(':pig-octopus'));
  const pig = paired.find(m => m.name.includes('Lobster')) ?? paired[0];
  const pairUnlocked = (c.snapshot.unlockedSummoningSynergies ?? []).includes('melvorF:Octopus|melvorF:Pig');
  const craft = c.methods.forSkill(summoning).find(m => m.id.includes(':melvorF:Pig:'));
  const direct = pig && c.methods.forSkill('melvorD:Fishing').find(m => m.id === pig.id.replace(':pig-octopus', ''));
  return {
    result: `Pig+Octopus unlocked ${pairUnlocked}; ${pig ? `${pig.name}: ${fmt((pig.xp[summoning] ?? 0) / pig.hours)} Summoning XP/h, ${fmt((pig.xp['melvorD:Fishing'] ?? 0) / pig.hours)} Fishing XP/h, per action ${amounts(pig.inputs)} and ${amounts(pig.outputs)}.` : 'no eligible Pig+Octopus method generated.'}${direct ? ` Same fish alone: ${fmt((direct.xp['melvorD:Fishing'] ?? 0) / direct.hours)} Fishing XP/h, ${amounts(direct.inputs)}.` : ''}`,
    planner: `${routes(c, summoning)}; ${routes(c, 'melvorD:Fishing')}`,
    comparison: `${pig ? `${supply(c, pig, summoning)}; ${supply(c, pig, summoning, true)}.` : 'Unlocking both marks and crafting tablets are prerequisites, not assumed.'} ${craft ? `Pig craft ${fmt((craft.xp[summoning] ?? 0) / craft.hours)} gross XP/h, ${amounts(craft.inputs)} → ${amounts(craft.outputs)} per batch; ${supply(c, craft, summoning)}.` : 'Pig craft unavailable.'} Batch XP/h and supplied XP/h are not interchangeable.`,
    issue: 'coverage', reason: 'Compare skill XP on same action plus tablet upkeep. Current indexed usage options only implement some synergies; no claim that all pairs or combat usage are covered.',
  };
}
function summonRecipes(c: Context): Observation {
  const matches = c.methods.forSkill(summoning).filter(m => m.id.includes(':melvorF:Ent:') || m.id.includes(':melvorF:Devil:'));
  const selected = ['melvorD:Normal_Logs', 'melvorD:Redwood_Logs'].flatMap(item => {
    const m = matches.find(m => Object.hasOwn(m.inputs, item));
    return m ? [m] : [];
  });
  return {
    result: selected.map(m => `${m.name}: ${fmt(m.hours * 3600)} s/craft, ${fmt((m.xp[summoning] ?? 0) / m.hours)} XP/h; ${amounts(m.inputs)} → ${amounts(m.outputs)}; ${supply(c, m, summoning)}; ${supply(c, m, summoning, true)}`).join('; ') || 'No eligible recipe.',
    planner: `${routes(c, summoning)}; ${masteryAdvice(c, summoning)}`,
    comparison: 'One non-shard option is selected per craft; fixed shards and currency remain. Ingredient gathering, initial GP and resource preservation are distinct. Devil + Fox is not an output booster: its +100% skill and mastery XP trades away 1,000 base tablets, but Fox/synergy is not in the base method catalog.',
  };
}
const summonClaims: Claim[] = [
  { id: `${sum}:marks`, section: 'Unlock marks and make the first batch',
    claim: 'Unlock a mark, craft once before later marks, and equip its familiar while finding later marks.',
    assumptions: 'Ent tier-1 source Woodcutting, before/after first craft; active method only, equipment already supplied.', output: 'Mark probability, first craft, supply and pet choice',
    code: `rates.ts markDiscoveryChancePct; pets-sim.ts markFarm; ${skillCode}`, phases: ['pets', 'routes'],
    variants: [variant(summonEarly, summonMarks), variant(summonEquipped, summonMarks)], evidence: 'non-combat-skills-completion.md; summoning.md' },
  { id: `${sum}:usage`, section: 'Spend tablets on their source skill for XP',
    claim: 'Use tablets in the source activity and unlock synergies early rather than relying solely on craft XP.',
    assumptions: 'Conditional Summoning 25, Fishing/Cooking 60; same fish and mark thresholds 1 versus 6, with one finite 2,000-tablet stock variant.', output: 'Tablet-use XP and cost, same-fish comparison and craft alternative',
    code: `current-gp-activities.ts pigOctopusMethods; rates.ts summoningTabletUseXp; ${skillCode}`, phases: ['routes'],
    variants: [variant(summonNoPair, summonTraining), variant(summonPair, summonTraining)], evidence: 'summoning.md; non-combat-skills-completion.md' },
  { id: `${sum}:craft`, section: 'Crafting boosters and the Devil + Fox tradeoff',
    claim: 'Compare tablet recipes and output/XP boosters; Devil + Fox trades output for XP.',
    assumptions: 'Ent and Devil unlocked with supplied shards/logs; recipe choices compared under the same checkpoint.', output: 'Recipe XP/h, outputs, ingredient, upfront GP and active/passive supply',
    code: `current-skill-methods.ts currentSummoningMethods; ${skillCode}`, phases: ['routes'],
    variants: [variant(summonCraft, summonRecipes)], evidence: 'summoning.md; potion-consumption.md',
    blocker: 'Captured base catalog lacks the expansion Fox synergy, Summoner Altar, and several expansion recipes; no measured +100% XP/−1000 output setup can be asserted.' },
];

const starStages = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95].map(level =>
  setup(`Astrology ${level}, compare all unlocked constellations`, { levels: { Astrology: level } }, 'fresh'));
const star80 = setup('Astrology 70; Ko M80 detour, no purchased upgrades', {
  levels: { Astrology: 70 }, mastery: { [astrology]: { Ko: 80 } },
}, 'fresh');
const star99 = setup('Astrology 95; Deedree and Qimican at M80', {
  levels: { Astrology: 95 }, mastery: { [astrology]: { Deedree: 80, Qimican: 80 } },
}, 'fresh');
const stardustPotion = setup('Astrology 70, Herblore 47, potion recipe M90; already brewed one charge', {
  levels: { Astrology: 70, Herblore: 47 }, mastery: { [herblore]: { Secret_Stardust_Potion: 90 } },
  potion: [astrology, 'melvorF:Secret_Stardust_Potion_IV'],
}, 'fresh');

function starRates(c: Context): Observation {
  const skill = c.snapshot.skills[astrology]!;
  const methods = c.methods.forSkill(astrology).filter(m => m.id.startsWith(`skill:${astrology}:`));
  const ranked = [...methods].sort((a, b) => (b.xp[astrology] ?? 0) / b.hours - (a.xp[astrology] ?? 0) / a.hours);
  const top = ranked[0];
  const preceding = ranked[1];
  return {
    result: `Astrology ${skill.level}: eligible ${methods.length}; ${[top, preceding].filter((m): m is CurrentMethod => !!m).map(m => `${m.name} ${fmt((m.xp[astrology] ?? 0) / m.hours)} XP/h, ${fmt(m.hours * 3600)} s, ${amounts(m.outputs)} per action, inputs ${amounts(m.inputs)}`).join('; ') || 'none'}. Current mastery ${skill.masteryActions.filter(a => a.masteryLevel > 1).map(a => `${a.name} ${a.masteryLevel}`).join(', ') || 'all 1'}.`,
    planner: `${routes(c, astrology)}; ${masteryAdvice(c, astrology)}; ${bank(c, /Rosaniya/)}`,
    comparison: `${top ? `${supply(c, top, astrology)}; ${supply(c, top, astrology, true)}.` : ''} These are at the present checkpoint, not a summed 1–99 route. Stardust and Golden Stardust are products; potion replacement and ingredients must be sourced.`,
    issue: 'coverage', reason: 'The action catalog includes base constellations only; ToTH 100–120 constellation actions and route progression are absent, even if their purchased modifiers are captured.',
  };
}
function starDetour(c: Context): Observation {
  const skill = c.snapshot.skills[astrology]!;
  const a = skill.masteryActions.find(a => a.id === 'melvorF:Ko') ?? skill.masteryActions[0]!;
  const star = c.snapshot.astrologyConstellations?.find(x => x.id === a.id);
  const slots = star?.slots.map(s => `${s.kind} ${s.index} unlock M${s.unlockMasteryLevel}, ${s.bought}/${s.maxCount}`).join('; ') ?? 'no constellation slot data';
  return {
    result: `${a.name} M${a.masteryLevel}, ${slots}. Five slots unlock by M80, but each rank still costs Stardust or Golden Stardust; M99 opens the sixth.`,
    planner: `${routes(c, astrology)}; ${masteryAdvice(c, astrology)}; ${bank(c, /Rosaniya/)}`,
    comparison: `Same-state direct mastery diagnostic, each forced action reaches M99: ${order(c, astrology, [['Ko first', ['melvorF:Ko']], ['Deedree first', ['melvorF:Deedree']]])}. It cannot stop at M80 or automatically buy modifiers; it is not the guide's five-slot detour.`,
    issue: 'coverage', reason: 'A benefit of an M80 detour depends on which upgrades are bought and future activities; no hard-coded detour duration or assumed purchase.',
  };
}
const astroClaims: Claim[] = [
  { id: `${astro}:leveling`, section: 'Highest unlocked constellation for skill levels',
    claim: 'Use the highest unlocked constellation as Astrology level rises, compare skill-XP and interval gear and Variel upgrades.',
    assumptions: 'One real checkpoint per base unlock; compare all eligible choices at the same level. Guide also quotes 99→120 and ToTH options.', output: 'Current XP/h, Stardust products and player-facing 99 route',
    code: `current-skill-methods.ts Astrology; ${skillCode}`, phases: ['routes', 'bank'], variants: starStages.map(s => variant(s, starRates)),
    blocker: 'ToTH constellation actions, post-99 XP and the exact combined Star Gazing set effects/acquisition are not replayed. Variel and Rosaniya purchased modifiers can contribute to Melvor snapshot but not generate their missing action rates.',
    evidence: 'astrology-constellations.md; completion-speedups-and-unlocks.md' },
  { id: `${astro}:mastery-80`, section: 'Mastery 80 detour for cross-skill bonuses',
    claim: 'Stay to M80 before moving if five newly available slots are worth slower leveling.',
    assumptions: 'Ko at M80; unbought slots do not apply. Same-state forced M99 is only a component diagnostic.', output: 'Slot thresholds, mastery and leveling choices',
    code: `${masterCode}; unlocks.ts Astrology`, phases: ['routes', 'bank'], variants: [variant(star80, starDetour), variant(star99, starDetour)],
    evidence: 'astrology-constellations.md; bank-and-progression.md' },
  { id: `${astro}:potion`, section: 'Secret Stardust Potion: trade dust for speed',
    claim: 'Use Secret Stardust Potion IV for interval, making it with high preservation/doubling and optional Alchemist Bag.',
    assumptions: 'Level 70 Astrology, Herblore 47 and recipe M90; one pre-brewed charge; compare no potion with active IV.', output: 'Actual XP/h and replacement supply, Stardust production',
    code: `current-skilling-upkeep.ts; ${skillCode}`, phases: ['routes'],
    variants: [variant(starStages[7]!, starRates), variant(stardustPotion, starRates)],
    blocker: 'No source break-even preservation or Stardust budget is provided. Tier-IV production and bag ownership must be priced; an unresolved supply path is not a free potion.',
    evidence: 'potion-consumption.md; astrology-constellations.md' },
];

const sharedGear = [
  setup('Astrology 70 shared baseline', { levels: { Astrology: 70 } }, 'fresh'),
  setup('Astrology 70 with already obtained Candelabra', { levels: { Astrology: 70 }, gear: { Consumable: 'melvorAoD:Candelabra_Lit' } }, 'fresh'),
  setup('Astrology 70 with already obtained Golem Gloves', { levels: { Astrology: 70 }, gear: { Gloves: 'melvorItA:Golem_Gloves' } }, 'fresh'),
  setup('Astrology 70 with already obtained Zon', { levels: { Astrology: 70 }, pets: ['melvorItA:Zon'] }, 'fresh'),
];
const rosBefore = setup('Astrology 110, Rosaniya M59 and 50 Golden Stardust', {
  levels: { Astrology: 110 }, mastery: { [astrology]: { 'melvorTotH:Rosaniya': 59 } }, stock: { 'melvorF:Golden_Stardust': 50 },
}, 'fresh');
const rosReady = setup('Astrology 110, Rosaniya M60 and 50 Golden Stardust', {
  levels: { Astrology: 110 }, mastery: { [astrology]: { 'melvorTotH:Rosaniya': 60 } }, stock: { 'melvorF:Golden_Stardust': 50 },
}, 'fresh');
const rosBought = setup('Astrology 110, Rosaniya M60; first +10 bank rank bought with prior 50 Golden Stardust', {
  levels: { Astrology: 110 }, mastery: { [astrology]: { 'melvorTotH:Rosaniya': 60 } },
  stars: { 'melvorTotH:Rosaniya': [[0, 0, 0], [0, 1, 0]] },
}, 'fresh');

function atlasHexState(count: number): State {
  return {
    base: 'fresh', changes: `Conditional Atlas Melvor map: first ${count} existing hexes already at 864 surveys each, remaining at zero; no bonus claimed; survey time is not free.`,
    prepare(save) {
      const entry = save.skills[cartography]!.skillSpecific!.worldMaps as Record<string, { hexes: Record<string, Record<string, number>> }>;
      const map = entry['melvorAoD:Melvor']!;
      let n = 0;
      for (const col of Object.values(map.hexes)) for (const key of Object.keys(col)) col[key] = n++ < count ? 864 : 0;
      assert(n >= count);
    },
    verify(_snapshot, save) {
      const maps = save.skills[cartography]!.skillSpecific!.worldMaps as Record<string, { hexes: Record<string, Record<string, number>> }>;
      assert.equal(Object.values(maps['melvorAoD:Melvor']!.hexes).flatMap(col => Object.values(col)).filter(n => n >= 864).length, count);
    },
  };
}
function atlasBank(c: Context): Observation {
  return {
    result: bank(c, /cartography-|museum-|AoD11|AoD17|AoD18/),
    planner: `Bank ${c.bank.recommended.label}; next shop ${c.bank.nextShopSlot.available ? `${c.bank.nextShopSlot.costGp} GP` : 'unavailable'}. ${routes(c, woodcutting)}; ${routes(c, 'melvorD:Fishing')}`,
    comparison: 'Hex milestones give 5/10/25/15/45 tokens at 100/200/300/500/750 mastered hexes; Museum gives 78 across its token milestones. Bank estimates for uncompleted hexes, donations and POIs are fixed heuristics, not measured survey, travel or excavation rates. The 944-hex −3% interval is a separate reward, not an extra bank-token milestone.',
    issue: 'coverage', reason: 'Actual Cartography travel, finite survey XP, one-time POIs, Archaeology excavation, artefacts and map refinement are not represented as current skill methods; prerequisite or sunk survey work is not counted by these instantaneous checkpoint comparisons.',
  };
}
function rosBank(c: Context): Observation {
  return {
    result: bank(c, /Rosaniya|PillarofGenerosity|ElitePillarOfEndowment|SlothObelisk/),
    planner: `${routes(c, astrology)}; ${routes(c, agility)}`,
    comparison: 'Rosaniya requires Astrology 110, M60 and Golden Stardust 50/100/200/400/800 for successive +10-slot ranks. Generosity gives +10 and competes with another base pillar; Endowment gives +50 and competes with Elite Expertise. Sloth is an Abyssal pillar, AP priced. Bank ranking uses heuristics and cannot price loss of other active pillar bonuses or full acquisition.',
    issue: 'coverage', reason: 'Expansion constellation and pillar acquisition are absent from base action planning; a +10 rank after spending its dust is not free.',
  };
}
const bankClaims: Claim[] = [
  { id: `${astro}:rosaniya-bank`, section: 'Highest unlocked constellation for skill levels; Mastery 80 detour for cross-skill bonuses',
    claim: 'Rosaniya mastery and upgrades unlock valuable cross-skill benefits; its M60 unique slot can add bank space.',
    assumptions: 'Explicit conditional Astrology 110/M59 or M60 and 50 Golden Stardust, versus first rank already purchased; no paid training time inferred.',
    output: 'Bank next source and Rosaniya readiness; visible Astrology and Agility routes', code: bankCode, phases: ['bank', 'routes'],
    variants: [variant(rosBefore, rosBank), variant(rosReady, rosBank), variant(rosBought, rosBank)], evidence: bankEvidence },
  { id: `${cart}:bank`, section: 'Reach 120, then master all 944 hexes',
    claim: 'Full hex mastery provides a shared interval bonus and intermediate bank tokens.',
    assumptions: 'Already completed 99 versus 100 real map hexes, no bonus claimed; 864 surveys per mastered hex. No claim that the acquisition is instantaneous.',
    output: 'Bank token readiness and normal bank recommendation', code: bankCode, phases: ['bank', 'routes'],
    variants: [variant(atlasHexState(99), atlasBank), variant(atlasHexState(100), atlasBank)], evidence: bankEvidence },
];
const abyssBlock = 'Into the Abyss action and progression catalogs are not modeled in the Base Cape estimator; cannot compute AXP, AP costs, Abyssal mastery, skill-tree unlocks, charges or the sequence. Current Melvor component probes show shared effects only, not Abyssal rates.';
const atlasBlock = 'Atlas survey and excavation actions, maps, map exhaustion, tool levels, artefact drop chances and movement are not in the base skill methods. Banking estimates are heuristic and cannot replace a replay of the guide path.';
function expansionClaim(stem: string, slug: string, section: string, claim: string, blocker: string, variants: Variant[] = []): Claim {
  return { id: `${stem}:${slug}`, section, claim, assumptions: 'Guide setup is conditional on owning the expansion, prerequisites and mode; not a universal base-game route.',
    output: 'Supported visible base-effect and bank comparisons or explicit unsupported transition',
    code: `save/modifiers.ts collectActiveModifiers; ${skillCode}; ${bankCode}`, phases: ['routes', 'bank'], variants, blocker,
    evidence: `${skillEvidence}; ${bankEvidence}` };
}
const abyssAg = 'agility-abyssal-training';
const abyssSum = 'summoning-abyssal-training';
const abyssAstro = 'astrology-abyssal-training';
const abyssHarvest = 'harvesting-abyssal-training';
const abyssAgClaims: Claim[] = [
  expansionClaim(abyssAg, 'equipment', 'Equipment for faster Abyssal courses',
    'Compare Performance Enhancing IV, Eagle, Stamina Pouch, Hourglass orientation and shared interval equipment.', `${abyssBlock} Eagle, Stamina Pouch and Hourglass compete for specific slots; guide gives no complete course or acquisition costs.`,
    sharedGear.map(s => variant(s, starRates))),
  expansionClaim(abyssAg, 'tree', 'Agility XP or shared Abyssal XP',
    'Compare Tier 4-1 and 9-2 Agility speed/XP versus 4-2 and 9-3 global AXP; account for 2-2 maximum-hit penalty.', `${abyssBlock} The parser captures Abyssal courses but the modifier adapter applies only Melvor course; realm-scoped AXP cannot be credited to a Melvor goal. Sloth Obelisk bank is displayed where available.`, [variant(economy, rosBank)]),
];
const abyssSumClaims: Claim[] = [
  expansionClaim(abyssSum, 'craft', 'Make tablets early with cheap secondary ingredients',
    'Craft high-level Abyssal tablets using accessible secondaries; compare production setups and Monkey+Fox or Octopus+Fox.', `${abyssBlock} The fixed base catalog has no Abyssal recipe or Fox pairing; 0.9 s, 50 tablets, 80% preservation and 52% doubling lack the full prerequisite build.`, [variant(summonCraft, summonRecipes)]),
  expansionClaim(abyssSum, 'use', 'Use high-level tablets on short actions',
    'Use high-level tablets on short actions, e.g. Abyssal Salamander + Pig Smithing near 0.5 s.', `${abyssBlock} Abyssal use XP differs from Melvor use XP; unknown synergy, exact interval, upkeep and multipliers preclude reproducing 100M AXP/h.`, [variant(summonPair, summonTraining)]),
];
const abyssAstroClaims: Claim[] = [
  expansionClaim(abyssAstro, 'rush', 'Rush Abyssal level 60 and unlock the skill tree',
    'Study highest unlocked Abyssal constellation and follow the stated A/B/C/D node order; compare −71% base, −78% final interval and AXP gear.', `${abyssBlock} Tree allocations and realm gates cannot be evaluated; guide timings ignore 50 ms ticks and cannot be used as measured intervals.`,
    sharedGear.map(s => variant(s, starRates))),
  expansionClaim(abyssAstro, 'mastery', 'Finish constellation mastery and buy modifiers',
    'After A60, train constellations to M99, reserve dust until 50% pool, and compare Corrupted Light or Agility 6-2.', `${abyssBlock} Abyssal slot and skill gates, Stardust, and pool price are absent; quoted 12,750/12,112 dust are guide estimates, not measured production.`, [variant(star80, starDetour)]),
];
const harvestClaims: Claim[] = [
  expansionClaim(abyssHarvest, 'rotation', 'Rotate veins without training other skills',
    'Rotate highest available veins under M90 to maintain ≥80% intensity; train to 60 while maintaining production.', `${abyssBlock} Harvesting vein decay, action success and intensity are not modeled; cannot replay the 80% threshold or level-90 permanence.`),
  expansionClaim(abyssHarvest, 'low-attention', 'Lower-attention variant',
    'Stay at each vein to M90 and 100% intensity and spend pool above 95% on the next.', `${abyssBlock} Different attention and decay policies require dynamic state and pool accounting; no comparable rate is supplied.`),
  expansionClaim(abyssHarvest, 'boosts', 'Comprehensive gear and boost options',
    'Compare Harvesting potion, Golem+Abyssal Bear, interval and AXP boosts, including Golem Gloves tradeoff.', `${abyssBlock} No legal modeled Harvesting gear/synergy or rate exists. The shared Golem Gloves +6% non-combat interval can still affect base goals.`,
    sharedGear.map(s => variant(s, starRates))),
];

function atlasChoices(c: Context): Observation {
  const redwood = c.methods.producing('melvorD:Redwood_Logs').filter(m => m.leadSkillIds.includes(woodcutting));
  const best = redwood.reduce<CurrentMethod | undefined>((a, m) => !a || (m.outputs['melvorD:Redwood_Logs'] ?? 0) / m.hours > (a.outputs['melvorD:Redwood_Logs'] ?? 0) / a.hours ? m : a, undefined);
  const cursed = c.methods.producing('melvorAoD:Cursed_Logs');
  const pois = ['OldVillage', 'FishermansEnclave', 'OldMine', 'AbandonedVeinMine', 'Monolith', 'EdgeOfDarkness', 'PinkKraken', 'WesternLighthouse', 'SouthernLighthouse', 'WatchfulShip', 'SadgeKraken', 'SeaNoodle', 'CapitalCityLighthouse', 'PushySailor'];
  const maps = c.save.skills[cartography]!.skillSpecific!.worldMaps as Record<string, { pois: Record<string, { discovered?: boolean; surveyOrder?: number; discoveryMovesLeft?: number }> }>;
  const current = maps['melvorAoD:Melvor']!.pois;
  return {
    result: `POIs: ${pois.map(name => { const id = `melvorAoD:${name}`; const p = current[id]; const meta = c.catalog.cartographyPois[id]; return `${name} ${p?.discovered ? 'discovered' : p?.surveyOrder !== undefined && p.surveyOrder !== 65535 ? 'surveyed, undiscovered' : 'not recorded as surveyed'}${meta ? ` (catalog q=${meta.q}, r=${meta.r})` : ''}`; }).join('; ')}. Save coordinates are catalog axial q/r, not necessarily the guide's displayed coordinates.`,
    planner: `${bank(c, /cartography-|museum-|AoD11|AoD17|AoD18/)}; ${routes(c, woodcutting)}; ${routes(c, 'melvorD:Fishing')}`,
    comparison: `${best ? `${best.name} ${fmt((best.outputs['melvorD:Redwood_Logs'] ?? 0) / best.hours)} Redwood logs/h, ${supply(c, best, woodcutting)}.` : 'No currently eligible Redwood producer.'} ${cursed.length ? `${cursed.length} Cursed Log producer(s) indexed.` : 'No Cursed Log producer indexed.'} Ship requirements (28,000 Redwood, 12,000 Cursed and crystals) and combat/Timber routes are not automatically supplied by this comparison.`,
    issue: 'coverage', reason: atlasBlock,
  };
}
const cartClaims: Claim[] = [
  expansionClaim(cart, 'setup', 'Set up the example survey route',
    'Compare interval and XP gear for finite survey XP, Cartography 120, Nysa and cap-sensitive leveling.', `${atlasBlock} Adventure and Ancient Relics cap management cannot be evaluated as Standard rates.`, sharedGear.map(s => variant(s, starRates))),
  expansionClaim(cart, 'early-unlocks', 'Early speed unlocks: Old Spyglass and Cartographer’s Enhancement',
    'Survey Port, open Old Village and Monuments, find Old Spyglass at Coral Wreckage and consider map refinement or Cartographer’s Enhancement.', `${atlasBlock} Guide time estimates include uncertain artifact values and unfinished maps, with separate GP and paper costs; they are not fabricated as planner results.`, [variant(economy, atlasChoices)]),
  expansionClaim(cart, 'temporary', 'Bank eight temporary interval bonuses',
    'Survey eight one-time POIs but defer discovery to preserve −2% survey interval for ten moves each; discover Fisherman’s Enclave and mines.', `${atlasBlock} POI discovery and save state are observable, but the adapter models only the occupied discovered POI, not temporary travel-duration bonuses. See fishing-areas.md: Shallow Shores itself has no POI gate; Fisherman’s Enclave opens its own fishing area.`, [variant(fresh, atlasChoices)]),
  expansionClaim(cart, 'ships', 'Optional late ship upgrades: compare combat and Woodcutting',
    'Compare combat chart/witch task with Cursed Tree Woodcutting and the roughly 35-hour ship-upgrade break-even.', `${atlasBlock} Combat detour, excavation, Cursed Tree acquisition, SC and Refined Pure Crystal cannot be priced as a single path. Quoted 9.5/25.4 h Woodcutting are guide examples, not the current saved rates.`, [variant(economy, atlasChoices)]),
  expansionClaim(cart, 'reveal', 'Reveal the full map without spending the interval boosts on travel',
    'Get travel discounts, discover eight saved POIs without extra movement, then auto-survey using stated restart points.', `${atlasBlock} Finite hex grid and one-time buff timing require modeled travel and level gates. Guide omitted intermediate path coordinates; catalog q/r cannot simply be treated as displayed coordinates.`, [variant(fresh, atlasChoices)]),
  expansionClaim(cart, 'mastery', 'Reach 120, then master all 944 hexes',
    'Clear high-XP clusters to reach 120, equip the superior cape and then master 944 hexes.', `${atlasBlock} 944-hex effect and intermediate bank milestones are separate; the guide does not publish its full tile-by-tile level grid.`, [variant(atlasHexState(99), atlasBank), variant(atlasHexState(100), atlasBank)]),
];
const archClaims: Claim[] = [
  expansionClaim(arch, 'maps', 'Open dig sites and decide when to upgrade a map',
    'Use free Excellent maps for ordinary finds, refine a specialized map for rare targets or replace exhausted maps.', `${atlasBlock} Exact find probabilities, map use, refining costs, GP and Paper are missing; cannot reproduce a guaranteed find.`, [variant(economy, atlasChoices)]),
  expansionClaim(arch, 'early-sites', 'Train early levels through tools and new sites',
    'Open sites through chart drops, prioritize common and uncommon artefacts and donate unique finds toward milestones.', `${atlasBlock} Individual artefacts and dig-site unlocks cannot be generated from the base catalog. Bank milestones exist but their heuristic donation time is not a measured excavation rate.`, [variant(fresh, atlasBank)]),
  expansionClaim(arch, 'late-targets', 'Late targets, tool tiers and excavation boosts',
    'Follow late site targets and shop tool tiers, compare XP, preservation, doubling and interval gear and Museum milestones.', `${atlasBlock} Archaeology tool tier, map preservation and post-99 XP are not represented. Avoid donating locked artefacts or Giant Clay Pot and Crumbled Artefact needed for outstanding plots and tasks.`, sharedGear.map(s => variant(s, starRates))),
];
export const notes: Note[] = [
  { stem: agLevel, claims: agGuide },
  { stem: agMaster, claims: agMasterClaims },
  { stem: abyssAg, claims: abyssAgClaims },
  { stem: sum, claims: summonClaims },
  { stem: abyssSum, claims: abyssSumClaims },
  { stem: astro, claims: [...astroClaims, bankClaims[0]!] },
  { stem: abyssAstro, claims: abyssAstroClaims },
  { stem: cart, claims: [...cartClaims, bankClaims[1]!] },
  { stem: arch, claims: archClaims },
  { stem: abyssHarvest, claims: harvestClaims },
];
