import { buildVirtualCombatLoadout, evaluateDetailedDungeonClear, evaluateDetailedMonsterFight, type CombatStyle, type DetailedMonsterFightResult, type MeleeSubStyle, type OwnedCombatSupplies } from '../../../estimator-core/src/combat-sim.ts';
import { emptySimModifiers, type SimModifiers } from '../../../estimator-core/src/mastery-sim.ts';
import { startingXp } from './scenarios.ts';
import type { CurrentMethod } from '../../../estimator-core/src/current-method-model.ts';
import type { CombatCatalogSnapshot, CompletionSnapshot, MonsterSnapshot } from '../../../estimator-core/src/types.ts';
import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';

// Levels and gear in the tables are guide inputs, not fitted to simulated outcomes.
type Skill = 'Attack' | 'Ranged' | 'Magic';
type Tier = 1 | 2 | 3;
type Row = [tiers: string, targets: string, xp: number, eta?: string, food?: number[], runes?: Record<string, number>];
type Task = [category: string, xp: number, food?: number];
interface Stage {
  skill: Skill; level: number; end: number; hp: number; gear: string[]; prayers: string[]; rows: Row[];
  optional?: string[]; spell?: string; rc?: number; tasks?: Task[]; suffix?: string; caveat?: string;
}
const words = (s: string) => s.split(' ').filter(Boolean);
const armor = (metal: string, gilded = true) => [
  ...words('Helmet Platebody Platelegs Boots Shield').map(piece => `${metal}_${piece}${gilded ? '_T_G' : ''}`), `${metal}_Gloves`,
];
const god = (name: string) => words('Helmet Platebody Platelegs Boots Gloves').map(piece => `${name}_God_${piece}`);
const leather = (tier: string) => words('Cowl Body Chaps Boots Vambraces').map(piece => `${tier}_Leather_${piece}`.replace(/^_/, ''));
const hide = (color: string) => ['Ice_Helmet', 'Ice_Boots', ...words('Body Chaps Vambraces').map(piece => `${color}_Dhide_${piece}_U`)];
const robes = (tier: string) => words('Hat Robes Bottoms Boots').map(piece => `${tier}_Wizard_${piece}`);
const ancient = [...armor('Dragon').filter(i => /Boots|Gloves/.test(i)), ...words('Helmet Platebody Platelegs Shield').map(piece => `Ancient_${piece}_T_G`)];
const strengthExtras = words('Obsidian_Cape Elite_Amulet_of_Strength');
const reflex = 'Improved_Reflexes Superhuman_Strength';
const ultimate = 'Ultimate_Strength Incredible_Reflexes';
const sharp = 'Hawk_Eye Sharp_Eye';
const eagle = 'Eagle_Eye Sharp_Vision';
const mystic = 'Mystic_Will Mystic_Lore';
const might = 'Mystic_Lore Mystic_Might';
const expert = [...robes('Air_Expert'), 'Paladin_Gloves', 'Skull_Cape'];
const eliteMage = [...expert, 'Elite_Amulet_of_Magic', 'Shaman_Ring'];
const mageExtras = words('Amulet_of_Magic Shaman_Ring');
const silver = 'Silver_Diamond_Ring';
const emerald = ['Silver_Emerald_Ring'];
const melee = (level: number, end: number, hp: number, gear: string[], prayers: string, rows: Row[], tasks?: Task[], optional?: string[]): Stage =>
  ({ skill: 'Attack', level, end, hp, gear, prayers: words(prayers), rows, tasks, optional });
const range = (level: number, end: number, hp: number, gear: string[], prayers: string, rows: Row[], tasks?: Task[], optional?: string[]): Stage =>
  ({ skill: 'Ranged', level, end, hp, gear, prayers: words(prayers), rows, tasks, optional });
const magic = (level: number, end: number, hp: number, rc: number, gear: string[], spell: string, prayers: string, rows: Row[], tasks?: Task[], optional?: string[]): Stage =>
  ({ skill: 'Magic', level, end, hp, rc, gear, spell, prayers: words(prayers), rows, tasks, optional });
const attacks = [
  melee(1, 5, 10, [...armor('Bronze', false), 'Bronze_Dagger'], '', [['123', 'Cow', 5300, '4.5m', [4240, 3260, 2580]]]),
  melee(5, 20, 12, [...armor('Steel', false), 'Steel_Dagger'], 'Burst_of_Strength', [['1', 'Cow', 6750, '36m'], ['23', 'Skeleton', 6950, '35m', [7700, 6150]]]),
  melee(20, 30, 16, [...armor('Mithril'), 'Mithril_Dagger', silver], reflex, [['1', 'Cow', 18700, '28m'], ['2', 'Skeleton', 18700, '28m'], ['3', 'Tentacle', 18700, '28m']], undefined, ['Silver_Ruby_Necklace']),
  melee(30, 40, 22, [...armor('Adamant'), 'Adamant_Dagger', silver], reflex, [['1', 'Tentacle', 23500, '61m'], ['23', 'FrozenArcher', 26500, '54m', [22000, 18000]]], undefined, ['Elite_Amulet_of_Strength']),
  melee(40, 60, 35, [...armor('Rune'), 'Rune_Dagger', silver], 'Ultimate_Strength Improved_Reflexes', [['23', 'Bandit', 36000, '6h30m', [10000, 7620]]], [['Easy', 27500, 4450], ['Normal', 26750, 33000], ['Hard', 16250, 87500]], strengthExtras),
  melee(60, 70, 50, [...armor('Dragon'), 'Dragon_Sword', silver], ultimate, [['23', 'Vampire ElerineArcher Bandit GiantCrab', 45000, '10h18m', [4000, 4000]]], [['Easy', 33000], ['Normal', 37000], ['Hard', 24500]], strengthExtras),
  melee(70, 75, 60, [...ancient, 'Dragon_Claw'], ultimate, [['23', 'HolyArcher', 71500, '6h36m', [8200, 6700]]], [['Easy', 42000], ['Normal', 59000], ['Hard', 48500]]),
  melee(75, 85, 65, [...ancient, 'Ancient_Claw'], 'Chivalry Incredible_Reflexes', [['3', 'HolyArcher', 88500, '23h08m', [17110]]], [['Easy', 46500], ['Normal', 70000], ['Hard', 66500]]),
  melee(85, 99, 75, [...god('Ragnar'), 'Ragnar_Godsword', 'Fire_Cape'], 'Chivalry Piety', [['3', 'FuriousHornedElite', 190000, '51h30m', [71000]]], [['Normal', 94000], ['Hard', 112500], ['Elite', 162000]], ['Elite_Amulet_of_Strength', 'Fighter_Ring']),
];
const aeris = [...god('Aeris'), 'Elite_Amulet_of_Ranged'];
const ranged: Stage[] = [
  range(1, 5, 10, [...leather(''), 'Normal_Longbow', 'Iron_Arrows'], '', [['123', 'Cow', 4800, '5m', [5570, 4200, 3250]]], undefined, emerald),
  range(5, 20, 12, [...leather(''), 'Oak_Longbow', 'Steel_Arrows'], '', [['1', 'Cow', 6100, '40m'], ['23', 'Skeleton', 8100, '30m', [13000, 10250]]]),
  range(20, 30, 17, [...leather('Hard'), 'Willow_Shortbow', 'Mithril_Arrows'], '', [['1', 'Tentacle', 12500, '43m'], ['23', 'BanditTrainee', 13000, '41m']]),
  range(30, 40, 25, [...leather('Hard'), 'Maple_Shortbow', 'Adamant_Arrows'], sharp, [['1', 'BanditTrainee', 20000, '1h11m'], ['2', 'FrozenArcher', 24250, '59m'], ['3', 'Bandit', 25000, '41m (inconsistent in source)']]),
  range(40, 50, 33, [...hide('Green'), 'Ice_Shortbow', 'Rune_Arrows'], sharp, [['1', 'BanditTrainee', 29500], ['23', 'Wizard', 37750, '1h42m', [21500, 16750]]], undefined, ['Amulet_of_Ranged', ...emerald]),
  range(50, 60, 42, [...hide('Blue'), 'Ice_Shortbow', 'Rune_Arrows'], sharp, [['1', 'Bandit', 43500], ['2', 'ElerineArcher', 44000], ['3', 'MasterWizard', 52500]], [['Easy', 30500], ['Normal', 38000]]),
  range(60, 70, 52, [...hide('Red'), 'Red_Dhide_Shield', 'Dragon_Crossbow', 'Emerald_Bolts', 'Elite_Amulet_of_Ranged'], eagle, [['23', 'DarkWizard', 71000, '6h30m', [56000, 45000]]], [['Easy', 38000], ['Normal', 56000]], emerald),
  range(70, 85, 64, [...hide('Black'), 'Black_Dhide_Shield_U', 'Ancient_Crossbow', 'Emerald_Bolts', 'Elite_Amulet_of_Ranged'], eagle, [['23', 'SeethingHornedElite', 113000, '22h18m', [42000, 33500]]], [['Easy', 44000], ['Normal', 72500], ['Hard', 85000]]),
  { ...range(85, 99, 75, [...aeris, 'Ancient_Crossbow', 'Scaled_Shield', 'Diamond_Bolts'], eagle, [['23', 'SeethingHornedElite', 155500, '62h52m', [12500, 10300]]], [['Normal', 92500], ['Hard', 115000], ['Elite', 125000]], ['Deadeye_Ring']), suffix: 'crossbow' },
  { ...range(85, 99, 75, [...aeris, 'Stormsnap', 'Ancient_Arrow'], eagle, [['23', 'SeethingHornedElite', 181500, '53h52m', [20700, 17100]]], [['Normal', 100500], ['Hard', 132500], ['Elite', 150000]], ['Deadeye_Ring']), suffix: 'stormsnap' },
];
const spells: Stage[] = [
  magic(1, 5, 10, 11, [...robes('Air_Acolyte'), 'Staff_of_Air'], 'WindStrike', '', [['12', 'Cow', 6200, '3.5m', undefined, {Air: 1000, Mind: 1000}], ['3', 'Tentacle', 7450, '3m']]),
  { ...magic(5, 9, 12, 17, [...robes('Water_Acolyte'), 'Staff_of_Water'], 'WaterStrike', '', [['1', 'Cow', 9200], ['2', 'Tentacle', 12120]]), caveat: 'Tier II duplicated; no tier III claim.' },
  magic(9, 14, 14, 21, [...robes('Earth_Acolyte'), 'Staff_of_Earth'], 'EarthStrike', '', [['1', 'JuniorFarmer', 11220], ['23', 'Tentacle', 16440, '4m', undefined, {Mind: 1035, Air: 1035, Earth: 1035}]]),
  magic(14, 30, 16, 26, [...robes('Fire_Acolyte'), 'Staff_of_Fire'], 'FireStrike', 'Mystic_Will', [['1', 'SteelKnight', 17370], ['23', 'GiantCrab', 22880, '29.5m', [29760, 29760], {Mind: 1105, Air: 1105, Fire: 1105}]]),
  { ...magic(30, 35, 25, 65, [...robes('Water_Acolyte'), 'Water_Battlestaff', silver], 'WaterBlast', 'Mystic_Will', [['123', 'GiantCrab', 37000, '14.5m', [34200, 25600, 20400]]]), caveat: 'Water Blast combination rune counts conflict between rows.' },
  magic(35, 39, 30, 65, [...robes('Air_Adept'), 'Air_Battlestaff'], 'WindBlast', mystic, [['12', 'GiantCrab', 44000, '14.5m', undefined, {Death: 1020, Air: 1020}], ['3', 'GiantCrab', 37000, '14.5m', undefined, {Death: 1020, Air: 1020}]]),
  magic(39, 43, 34, 65, [...robes('Water_Adept'), 'Water_Battlestaff'], 'WaterBlast', mystic, [['123', 'GiantCrab', 47500, '21m', [10600, 8250, 6550]]]),
  magic(43, 52, 37, 75, [...robes('Air_Adept'), 'Mystic_Air_Staff'], 'WindWave', mystic, [['123', 'GiantCrab', 55000, '1h20m', [9950, 7150, 5900], {Blood: 970, Air: 2905}]], [['Easy', 36500]]),
  magic(52, 65, 45, 84, [...robes('Fire_Adept'), 'Mystic_Fire_Staff', 'Paladin_Gloves', 'Enchanted_Cape'], 'FireWave', mystic, [['23', 'FierceDevil', 67000, '~4h18m', [49400, 38300]]], [['Normal', 52000]], mageExtras),
  magic(65, 70, 55, 85, [...expert, 'Magic_Wand_Elite'], 'WindSurge', might, [['2', 'FierceDevil', 96000], ['3', 'VenomousSnake', 120000, undefined, [132400], {Ancient: 1242, Air: 12420}]], [['Hard', 82000]], ['Book_of_Eli', ...mageExtras]),
  magic(70, 74, 64, 85, [...eliteMage, 'Mystic_Air_Staff'], 'SlicingWinds', might, [['23', 'VenomousSnake', 168000, '2h08m', [145000, 116000], {Ancient: 4285, Air: 11142}]], [['Hard', 131000]]),
  magic(74, 85, 67, 85, [...eliteMage, 'Mystic_Water_Staff'], 'IcicleVolley', might, [['23', 'VenomousSnake', 211500, '10h13m', [111400, 89370], {Ancient: 4010, Water: 10425}]], [['Hard', 143000]]),
  magic(85, 99, 80, 85, [...god('Glacia'), 'Cloudburst_Staff', 'Skull_Cape', 'Elite_Amulet_of_Magic', 'Warlock_Ring'], 'WaterSurge', 'Mystic_Might Mystic_Mastery', [['3', 'VenomousSnake', 352500, '27h44m', [59440], {Ancient: 2280, Air: 15961, Water: 6840}]], [['Elite', 315000, 101000]]),
];
const stages = [...attacks, ...ranged, ...spells];
const combatCode = 'combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab, skillTargetData';
const evidence = 'combat-and-drops-mechanics.md (triangle, idle peak and Slayer); completion-speedups-and-unlocks.md (Auto Eat, gear and dungeon gates)';
const limitations = 'Supplied one-kill decision points, no pets, course, Astrology or potions unless named. No level-up, food replenishment, manual timing or unlock carry between rows. Guide ETAs are not constant-rate predictions.';
const stageName = (s: Stage) => `${s.level}-${s.end}${s.suffix ? `-${s.suffix}` : ''}`;
const stemFor = (s: Stage) => `${s.skill.toLowerCase()}-training`;
const ae = (n: Tier) => `melvorD:Auto_Eat_Tier_${'I'.repeat(n)}`;
const tiers: Tier[] = [1, 2, 3];
const academy = 'AcademiaArcanum';
const pois = ['UnhallowedWasteland', 'DarkWaters', 'BanditHideout', academy];
const fresh: State = {base: 'fresh'};
const economy: State = {base: 'economy'};
const combat: State = {base: 'combat'};
const beginner = tiers.map(t => trainingState('fresh', t));
const middle = tiers.map(t => trainingState('economy', t));
const late = tiers.map(t => trainingState('combat', t));
const early = beginner[0]!;
const mid = middle[2]!;
const high = late[2]!;
const atPoi = pois.map(poi => trainingState('combat', 3, poi));
const preMist = trainingState('combat', 3, undefined, 'before');
const postMist = trainingState('combat', 3, undefined, 'after');
const beforeAncient = trainingState('combat', 3, undefined, 'cave');
const entry = (state: State, label: string, measure: Variant['measure']): Variant => ({state, label, measure});
function stageClaims(s: Stage): Claim[] {
  const controls = s.level < 30 ? beginner : s.level < 60 ? middle : late;
  const source = `${s.skill} ${stageName(s)}`;
  const common = {
    section: `Leveling: ${source}`, output: 'Combat loadouts, skill target and current-stock route; direct XP, food and upkeep per hour',
    assumptions: `HP level ${s.hp}; paired combat levels ${s.level}; ${s.rc ? `RC ${s.rc} for source gear (stocked here); ` : ''}${s.gear.join(', ')}${s.optional ? `; optional ${s.optional.join(', ')}` : ''}; ${[s.spell, ...s.prayers].filter(Boolean).join(' + ') || 'no prayer'}. ${limitations}`,
    code: combatCode, phases: ['roadmap', 'methods', 'routes'] as Claim['phases'], evidence,
  };
  const claim: Claim = {
    ...common, id: `${stemFor(s)}:${stageName(s)}`,
    claim: `${source}: ${s.rows.map(([t, targets, xp, eta, food, runes]) => `AE ${t.split('').join('/')} ${targets} ${xp} XP/h${eta ? ` in ${eta}` : ''}${food ? `; ${food.join('/')} food HP/h` : ''}${runes ? `; ${Object.entries(runes).map(([k,v]) => `${v} ${k}`).join(', ')} runes/h` : ''}`).join('; ')}. ${s.caveat ?? ''}`,
    variants: tiers.filter(t => s.rows.some(([ts]) => ts.includes(String(t)))).map(t => entry(controls[t-1]!, `Auto Eat ${t}`, c => stageObservation(c, s, t))),
    blocker: 'The guide bracket is not a production route goal. The component accepts combat level and HP overrides but does not simulate the guide’s entire changing-level sequence or interruptions.',
  };
  if (s.skill === 'Magic' && s.level >= 35) claim.variants.push(entry(atPoi[3]!, 'Academia Arcanum occupied, AE III', c => stageObservation(c, s, 3)));
  if (!s.tasks) return [claim];
  const task: Claim = {
    ...common, id: `${stemFor(s)}:${stageName(s)}-slayer`, section: `${source}: random Slayer alternatives`,
    claim: `Auto Eat III: ${s.tasks.map(([name,xp,food]) => `${name} ${xp} ${s.skill} XP/h${food ? `, ${food} HP food/h` : ''}`).join('; ')}.${s.skill === 'Magic' && s.level === 85 ? ' HP 82 to idle Elite; 31h02m.' : ''}${s.skill === 'Magic' && s.level === 43 ? ' Powerful wand and gilded Adamant shield, Defence 30.' : ''}${s.skill === 'Attack' && s.level === 40 ? ' Idle HP 34/38/50 for Easy/Normal/Hard.' : ''}`,
    code: `${combatCode}; current-combat-methods.ts: buildSlayerTaskMethods`,
    variants: [entry(controls[2]!, 'Direct uniform-pool fights vs actual random-task methods', c => taskObservation(c, s))],
    blocker: 'Current task routes reselect gear per assignment. A fixed-kit pool check is not that adaptive policy or a claim that task renewals remain funded.',
  };
  return [claim, task];
}
const combatOutput = 'Combat, skill routes, item sources and unlock roadmap';
function caseOf(stem: string, slug: string, section: string, claim: string, assumptions: string, variants: Variant[], blocker?: string): Claim {
  return {id: `${stem}:${slug}`, section, claim, assumptions, variants, blocker, code: combatCode, output: combatOutput, phases: ['roadmap','methods','routes'], evidence};
}
const pair = (label: string, fn: Variant['measure'], states: State[] = [mid, high]) => states.map((state,i) => entry(state, `${label} ${i+1}`, fn));
const manual = 'manual-eating', general = 'combat-guide', herald = 'combat-guide-throne-of-the-herald', abyss = 'combat-guide-into-the-abyss';
const atlas = 'combat-guide-atlas-of-discovery', barrier = 'barrier-guide', attack = 'attack-training', rangeGuide = 'ranged-training', mage = 'magic-training', prayer = 'prayer-training';
const expansionLimits = 'Expansion targets are not the Base Game completion roster. Distinguish active modifier capture from owned-set selection, unlock routing and a priced encounter; a stat descriptor alone is not a runnable loadout.';
const expCode = 'game-adapter.ts: buildCombatPlayer, buildSnapshotFromSave; modifiers.ts: collectActiveModifiers; combat-sim.ts: buildVirtualCombatLoadout; current-combat-methods.ts: currentCombatMethods';
function scope(stem: string, slug: string, section: string, claim: string, names: string, blocker: string, state: State = high): Claim {
  return {...caseOf(stem, slug, section, claim, expansionLimits, [entry(state, 'Base selection vs captured modifiers', c => coverage(c, names))], blocker), code: expCode};
}
const points = 'Combat POIs: Unhallowed Wasteland respawn, Dark Waters melee, Bandit Hideout ranged, Academia Arcanum magic.';
const poiClaim = (stem: string) => ({...caseOf(stem, 'combat-pois', 'Stats and Buffs', points, 'One discovered, occupied POI at a time; the same supplied loadouts against the same targets, no travel or discovery time.', [high, ...atPoi].map((state,i) => entry(state, i ? pois[i-1]! : 'No POI', poiObservation))), code: expCode});
const noBarrier = 'No Barrier HP, familiar-only damage phase, seven-turn 25% regeneration, reflect scaling, excavation or combat-area progression in Base Game candidates. Do not infer idle safety from ordinary DR.';
const gearGate = 'The web adapter can collect expansion stats from active equipment but the Base Game virtual selector does not enumerate these weapons. No time to unlock or XP advantage follows from a captured stat.';
const commonAbyss = 'Golem_Gloves Lost_Ring_of_the_Abyss Abyssal_Enhancer Tier_2_2 Tier_4_2 Tier_9_3';
function abyssalNote(skill: string, constellation: string, extra: string, reason: string): Note {
  const stem = `${skill.toLowerCase()}-abyssal-training`;
  return {stem, claims: [scope(stem, 'crossover', 'Boosters → XP', `${constellation}: ${extra}. Golem Gloves +13% Abyssal XP at +6% non-combat interval; Lost Ring +8%, Enhancer +10%. ${skill === 'Corruption' ? 'Tier 1-2 minimum hit and Crimson Lantern −0.2 s respawn.' : 'Tier 2-2 trades 10% max hit for 4% AXP; Tier 4-2/9-3 give 3/6% AXP.'}`, `${commonAbyss} ${constellation} ${skill === 'Corruption' ? 'Tier_1_2 Crimson_Lantern_Stick' : ''}${skill === 'Slayer' ? ' Abyssal_Slayer_Helmet_Woeful Abyssal_Slayer_Helmet_Decayer Abyssal_Slayer_Helmet_Fearful Abyssal_Slayer_Helmet_Ruiner Abyssal_Slayer_Helmet_Isolator Abyssal_Slayer_Helmet_Dissolver Abyssal_Slayer_Helmet_Resolver' : ''}`, 'No Abyssal XP or separate skill-tree target. Inspect unscoped stat spillover separately from AXP, and verify realm conditions before applying these in Melvor.'), gloveClaim(stem)], exclusions: [{section:'Training, Skill Tree and Abyssal-only XP, Soul Points and relics',reason}]};
}
const gold = (stem: string) => caseOf(stem, 'gold-topaz', 'Important Notes', 'Wear Gold Topaz Ring until Signet Ring Half (b).', 'Compare a normal damage kill with and without the ring. Expected kills, not a guarantee; no dungeon-drop inference.', [entry(mid, 'Midgame normal encounters', signetObservation)]);
const mapNames = 'Minotaur Centaur Witch Spectre Fox Siren Occultist Dragon Spider Lightning_Spirit';
const lateArmor = 'Hood_of_Shade_Summon Amulet_of_Curse_Totem_Summon Gloves_of_Greater_Shade_Summon Ring_of_Phantom_Summon Agile_Wings_Rapier Feather_Storm_Crossbow Slicing_Maelstrom_Wand Superior_Max_Skillcape';
const crystal = 'Cartography 80, Crafting 85, Archaeology 90, Mining 95';
const prayerSwaps = (stem: string, name: string, text: string) => caseOf(stem, 'prayer-swaps', '85–99', text, 'Same endgame monster and gear at each prayer boundary; supplied PP, no XP beyond the stated target.', [entry(high, `Pre/post unlock ${name}`, c => prayerSwapObservation(c, stem))]);
const food = 'Amulet_of_Looting Chapeau_Noir Knights_Defender Bronze_Dagger Normal_Longbow Leather_Body Iron_Arrows Staff_of_Air Air_Acolyte_Wizard_Robes Air_Rune Mind_Rune Lobster Shark Carrot';
const gearGoals = 'Ice_Helmet Ice_Boots Ice_Shortbow Elite_Amulet_of_Defence Elite_Amulet_of_Strength Elite_Amulet_of_Ranged Elite_Amulet_of_Magic Paladin_Gloves Sand_Treaders Obsidian_Cape Elder_Crown Infernal_Claw Ancient_Crossbow Scaled_Shield Cloudburst_Staff Ultima_Godsword Fury_of_the_Elemental_Zodiac';
const prayerItems: Record<string,number> = {Bones:1, Ash:2, Raw_Skeleton_Fish:3, Big_Bones:3, Holy_Dust:3, Dragon_Bones:5, Magic_Bones:10, Small_Urn_Enchanted:150, Medium_Urn_Enchanted:500, Unholy_Dust:2, Cursed_Dust:3, Crystal_Bones:4, Large_Crystal_Bones:8, Prayer_Idol:1000, Prayer_Statue:5000, Infernal_Bones:14, Large_Urn_Enchanted:1500};
export const notes: Note[] = [
  {stem:manual, claims:[
    caseOf(manual,'reactive','Reactive Eating','A faster player can attack then eat between strikes above Auto Eat but below max HP. Eating resets attacks and cancels specials.', 'Compare the same attacks with and without manual clears; an interval inequality is necessary here, not sufficient for survival.', pair('Manual policy', manualObservation, [early, {...early, manual:false}, trainingState('fresh',1,undefined,undefined,true)]), 'No click sequence, timer reset, special cancellation or heal latency is simulated.'),
    caseOf(manual,'spam','Spam Eating','Repeated heals may outpace enemy strikes but interrupt attacks; held keys consume food faster than clicks.', 'Compare modeled food demand and idle peak for slow vs fast weapons; no assumed click frequency.', [entry(early,'Food and attack windows',manualObservation)], 'Keyboard repeat, input speed and attack interruption have no representation in current combat.'),
  ], exclusions:[{section:'Ancient Relics first clears and PC focus instructions',reason:'Mode-specific progression and browser input controls are not Standard or Hardcore estimates.'}]},
  {stem:general, claims:[
    caseOf(general,'starter','Standard startup and early combat','Bring food, AE I, Bronze melee, Leather ranged or Air Acolyte Magic. Clear Spider Forest for Amulet of Looting before training Prayer/Slayer and gearing to 60–85.', 'Compare starter kills and Spider Forest in all styles with the no-Auto-Eat control; no claim that entry gear suffices.',pair('Startup',starterObservation,[fresh,early,mid])),
    caseOf(general,'supply','Using Non-Combat to improve at Combat','Farming overlaps combat; Cooking and Township supplement food. Smith, fletch, craft and runecraft; Thieve Chapeau Noir and Knight’s Defender.', 'Trace direct current sources, renewable inputs and passive time separately; no double counting overlapping food.',pair('Starter supplies',c=>sourcesObservation(c,food),[early,economy,high]), 'Trader stock and an ordered wardrobe acquisition plan are not implied by a producing action.'),
    caseOf(general,'buffs','Using Non-Combat to improve at Combat','Compare hidden levels, Agility, Diamond Luck and Summoning support.', 'Same current fight with each intervention separately; not all are selectable as owned presets.',pair('Support',buffObservation)),
    caseOf(general,'god-order','Mid Game and Dungeon Order','Volcanic Cave → Air → Water → Earth → Fire, around 60–90. Farm full Ancient before Air or manually clear sooner; aim for all four God sets.', 'Compare fixed Rune/Dragon/Ancient kits and actual adaptive clear projections; menu order does not prove safety.',pair('God gate',dungeonObservation,[mid,preMist,high]),'No sequential equipment grind or manual eating input schedule; a modeled single clear is not an idle farm.'),
    caseOf(general,'equipment','Recommended Gear Goals','Ice items, Elite amulets, Paladin Gloves, Sand Treaders, Obsidian Cape, Elder Crown; later Infernal Claw, Ancient Crossbow, Scaled Shield, Cloudburst, Ultima and FEZ.', 'Separate owned stock, catalog sources and actually indexed suppliers.',pair('Equipment',c=>sourcesObservation(c,gearGoals))),
    scope(general,'atlas-gear','Recommended Gear Goals','Atlas: Lesser Summoning Amulet, Ring of Malice (m), Engulfing Vortex Longbow.', 'Lesser_Summoning_Amulet Ring_of_Malice Engulfing_Vortex_Longbow',gearGate),
    caseOf(general,'master-before-mist','Late Game','Finish 40 Master tasks before Into the Mist enables Dark Waters. Then clear Into the Mist and Impending Darkness and choose log cleanup or expansion.', 'Identical pre/post task gear, Auto Slayer and levels; compare task pool, costs, idle viability and expected hours for 40 identical renewals separately from final clears.', pair('Mist gate',masterObservation,[preMist,postMist]), 'No forced 40-task-before-clear planner policy or input schedule. A changed pool is not proof that every later setup fails.'),
  ],exclusions:[{section:'Post-completion expansion choice',reason:'No Herald or Abyss completion-log objective in the Base Game Cape.'}]},
  {stem:herald, claims:[
    caseOf(herald,'post-99','Base-game benefits and expansion entry; Midgame: target drops or style XP','Train to 120 even before Bane for HP and level 100+ prayer; Cockatrice/Siren/Gret-Yun for melee/ranged/magic after drops.', 'Check stock 120 targets and XP cap separately from progression eligibility; expansion equipment is gated by Bane per guide.',pair('Post-99',post99Observation,[preMist,high]),'The captured combat catalog is Base Game only; no expansion-monster XP or 100+ prayer ranking follows.'),
    scope(herald,'gear','Base-game benefits; Midgame and Late game','Thieving 102 Necromancers Crown doubles bones/dust; weigh Corundum/Augite/Meteorite/Divinite DR upgrades, Elderwood/Revenant/Carrion, archaic robes, Golden Cloud weapons and Millennium armor against Ragnar. Foggy Lake gear, masks, Rage gloves and Toxins Spear are alternatives.', `Necromancers_Crown Corundum_Platebody Augite_Platebody Meteorite_Platebody Divinite_Platebody Elderwood_Body_U Revenant_Body_U Carrion_Body_U Poison_Wizard_Robes Lightning_Wizard_Robes Infernal_Wizard_Robes Allure_Amulet Bleed_Burner_Cape Leviathan_Shield Gauntlets_of_Rage Royal_Toxins_Spear Mask_of_Madness Mask_of_Torment Mask_of_Despair Vorloran_Protector_Platebody Vorloran_Watcher_Platebody Vorloran_Devastator_Platebody ${lateArmor}`,gearGate),
    scope(herald,'support','Support buffs and choices','Ashtar/Rosaniya; Frozen/Water/Forest/Pipe Maze, Boulder Balance, Rope/Balance Trap, Freezing/Gap Climb, Waterfall Crossing or Freezing Rafting. Expertise vs Conflict; choose damage, DR, area, SC, penetration or crit potions. Avoid Adaptive below 57% HP. Explorer maps, lantern, torch and Superior Slayer cape bypass.', 'Ashtar Rosaniya FrozenMaze WaterMaze ForestMaze PipeMaze BoulderBalance RopeTrap BalanceTrap FreezingClimb GapClimb WaterfallCrossing FreezingRafting ElitePillarOfExpertise ElitePillarOfConflict Adaptive_Accuracy_Potion_IV Adaptive_Defence_Potion_IV Slayer_Bounty_Potion_IV Area_Control_Potion_IV Penetration_Potion_IV Critical_Strike_Potion_IV Explorers_Map Explorers_Map_II Slayer_Torch Mystic_Lantern Slayer_Skillcape Superior_Slayer_Skillcape', 'Conditional equipment, below-57% branches and switching between courses are not route choices. Compare active effects separately from a hypothetical always-on buff.'),
    caseOf(herald,'combat-buffs','Support buffs and choices','Compare Diamond Luck vs DR and style potions with Waterfall Crossing, accuracy and high-DR targets.', 'Test eligible inputs against a common target; no inferred proc chance.',[entry(high,'Style and survival tradeoffs',buffObservation)]),
    scope(herald,'familiars','Support buffs and choices','Minotaur/Centaur/Witch with Spectre vs Fox vs Siren for high DR, low DR or crowd control; Occultist + Spectre accuracy, Fox + Dragon multi-hit, Spider + Dragon with Hinder and poison. Spectre needs Ectoplasm.',`${mapNames} Hinder_Potion_IV`, 'A single selected familiar is not a paired synergy simulator. No price for Ectoplasm or guaranteed crowd control.'),
    scope(herald,'altar','Midgame: target drops or style XP','One Necromancers Palace clear for Summoner’s Altar (−10% Summoning interval), independent of whether the summon gear helps Barrier.', 'Summoners_Altar Summoning_Skillcape', 'Expansion dungeon and shop gate absent from the Base Game unlock graph.'),
  ],exclusions:[{section:'Early, Midgame and Late game expansion-only dungeons and drop sequence',reason:'Jungle/Lava through Herald routing, Golden Shard, Spider Queen manual entry, Deadly Poison 25% vs 10% and those encounters’ survival are not modeled Base Game targets. Retain post-99 alternatives and transferable buffs above.'}]},
  {stem:abyss,claims:[
    caseOf(abyss,'entry','Entry and reversed combat triangle','Complete Impending Darkness before entry. Obtain Superior Undead, Dragon, Magic and Gods enhancements beforehand.', 'Base gates and stronghold requirements only; never substitute Normal DR for Abyssal Resistance.',[entry(high,'Base prerequisites',entryObservation)]),
    scope(abyss,'crossover','Starting Gear; Stats and Buffs','Scaled or Ranged Power shield, Blazing Helmet, Perfect Sight Legs, Voodoo Trinket, Eradicating Gloves (m), Malice (m), Fury/Agile/Lurker gems, Elusive Boots; Fox/Spider vs Centaur/Dragon, Siren or Occultist + Lightning Spirit; Critical Strike IV 20% vs Shadeveil IV 20% and 50% application.',`Scaled_Shield Shield_Of_Ranged_Power Blazing_Helmet Perfect_Sight_Legs Voodoo_Trinket Eradicating_Gloves Ring_of_Malice Combination_Fury_Gem Agile_Gem Lurker_Gem Elusive_Boots Enhanced_Township_Food_Scroll Fear_Consumable_III Abyssal_Resist_Consumable_III Critical_Strike_Potion_IV Shadeveil_Potion_IV ${mapNames}`, 'Reversed triangle, soul prayers and Abyssal loadouts cannot be scored by the Normal damage model.'),poiClaim(abyss),
  ], exclusions:[{section:'Abyssal early, middle, late, skill tree and prayers',reason:'Depths of Woe through Final Depth, reversed triangle, Soul Point prayers, enhancements and Exodius are Abyssal objectives. Tree paths and encounter setups are missing. Herald/Atlas completion preference has no matching Base Game goal.'}]},
  {stem:atlas,claims:[
    scope(atlas,'entry','Entry prerequisites and Barrier combat','After Air prefer accurate gear, Air/Water/Earth then optional Fire. Tortoise + Dragon at 90 vs Spectre + Spider at 115. Necromancers Palace set, Golden Cloud weapons and Superior Max for Barrier.',`Summoning_Familiar_Barrier Summoning_Familiar_Dragon Summoning_Familiar_Spectre Summoning_Familiar_Spider ${lateArmor}`,noBarrier),
    caseOf(atlas,'boosts','Stats and Buffs','Without Waterfall Crossing use Diamond Luck IV, or max-hit, DR, Penetration/Critical Strike IV. Compare offensive and defensive prayers.', 'Same Base Game fight, not a simulated Barrier clear.',[entry(high,'Passive and active buffs',buffObservation)]),
    scope(atlas,'consumables','Stats and Buffs','Battleborn/Battleheart, Valor/Avidity/Divination, Piety/Rigour/Augury, Holy Aegis/Stone Skin; Fervor/Monster Hunter, Summoner’s Blessing, Blood Chalice or Power Crystals.', 'Battleborn Battleheart Valor Avidity Divination Piety Rigour Augury Holy_Aegis Stone_Skin Fervor_Scroll Monster_Hunter_Scroll Summoners_Blessing Blood_Chalice Power_Crystals',noBarrier),poiClaim(atlas),
    scope(atlas,'summon-set','Early and Mid Atlas','Barrier Gems for Tortoise or gem slot, Old/Ring/Lesser Summoning, Barrier Touch, Sapping, Ancient Infernal or Max cape, 11 Draining Gems, Adaptive Amulet; Aeris before Terran (B), skip helmets with Hood; Blessed vs Phantom ring.', 'Barrier_Gem Old_Summoning_Amulet Ring_of_Summoning Lesser_Summoning_Amulet Ring_of_Barrier_Touch Sapping_Barrier_Gem Barrier_Sapping_Gloves Ancient_Infernal_Cape Max_Skillcape Draining_Barrier_Gem Adaptive_Summoning_Amulet Aeris_God_Helmet_B Terran_God_Helmet_B Hood_of_Shade_Summon Summoners_Blessed_Ring Ring_of_Phantom_Summon',noBarrier),
    scope(atlas,'melantis','Late Atlas','After optional Into the Mist passive slot, Longbow first, Staff/Trident alternatives. Eradicating Gloves (m) vs Hood; Devouring Shield and passive Knight’s Summoning Defender for Lumi.', 'Engulfing_Vortex_Longbow Water_Pulse_Staff Hasty_Trident Devouring_Barrier_Gem Eradicating_Gloves Hood_of_Shade_Summon Devouring_Barrier_Shield Knights_Summoning_Defender',noBarrier),
  ],exclusions:[{section:'Atlas dungeon, clue and Lumi completion',reason:'Old Route Chart through Lost Cursed Text, Cult Imp/Member and Melantis objectives, underwater encounters and Lumi are absent from Base Game completion. Transferable gear and prerequisite gates retained.'}]},
  {stem:barrier, claims:[
    caseOf(barrier,'tablet-supply','Preparing familiars and entry gear','Perfect Ancient Market +1 refinement, about 1,000–5,000 Barrier Gems, equal Tortoise/Dragon tablets. Necromancer 20/50/75/90, Signet and Ring of Summoning; Summoning/Max cape to conserve.', 'Separate Dragon tablet production and maintenance from preservation, doubling and Tortoise access.',[entry(high,'Crafting and costs',tabletObservation)], 'No map quality, refinement or Barrier tablet recipe in Base Game methods; joint stock duration is unpriced.'),
    scope(barrier,'entry','Preparing familiars and entry gear; Golem Territory','Archaeology 6/Cartography 5; Crafting 20 and Cartography 35; Monuments 35, tablet 24. Prefer accurate two-hand melee, optional Pure Crystal 2H Axe (80/85/90/95/99, Attack 60), not familiar weapons. Two Touch gems, Lesser Amulet and Sapping gloves; farm ten Draining Gems less three from first task.', 'Pure_Crystal_2H_Axe Barrier_Touch_Gem Lesser_Summoning_Amulet Barrier_Sapping_Gloves Draining_Barrier_Gem Barrier_Draining_Gloves',noBarrier),
    scope(barrier,'rush','Golem Territory and first dungeon clears','Unholy Forest Ancient melee, then ranged Trickery Temple: Ancient vs Dragon knives, Aeris, Ranged Power vs Scaled shield, Draining vs Throwing Power gloves. Limit max hit; use one manual clear and prefer Cult Grounds to farming Trickery.', 'Ancient_Throwing_Knife Dragon_Throwing_Knife Shield_Of_Ranged_Power Scaled_Shield Barrier_Draining_Gloves Throwing_Power_Gloves',noBarrier),
    scope(barrier,'cult','Cult Grounds','Aeris crossbow vs Member or Big ol Ron vs Imp. Cheapest Aeris (B) first (4/2, 10/5, 6/3, 5/5 shards/gems); 2,000 bars, nominal 24,000 Dust. Starter Imp ~2,400 vs full Terran (B) ~3,100 Dust/h; optional Terran before Ragnar, (U) vambraces, Blessed Ring, Trickery Mirror and passive Burn Shield.', 'Big_Ron Ancient_Crossbow Aeris_God_Helmet_B Terran_God_Helmet_B Ragnar_God_Helmet_B Ancient_Dhide_Vambraces_U Summoners_Blessed_Ring Barrier_Burn_Shield',noBarrier),
    scope(barrier,'triangle','Melantis and Underwater Ruins weapon triangle','Cartography and Archaeology 90. Ultima vs Mermaid Archer (Terran 54% DR) → Vortex vs Merman (Aeris 49%, Ranged Strength vs Diamond Luck) → Water Pulse vs Guard (Glacia 49%, Magic Damage vs Cloudburst missing 8 DR), or trident first.', 'Ultima_Godsword Engulfing_Vortex_Longbow Ancient_Arrow Water_Pulse_Staff Cloudburst_Staff Hasty_Trident Ancient_Infernal_Cape Cape_Of_Prat Skull_Cape Old_Summoning_Amulet Devouring_Barrier_Gem Barrier_Burn_Shield Ranged_Strength_Potion_IV Magic_Damage_Potion_IV Diamond_Luck_Potion_IV',noBarrier),
    scope(barrier,'city','Underwater City','59% example gear vs 70%+ with DR IV, Piety/Battleheart and Agility. Tidal Edge, Relic Shield (13%, Smithing 99 and Defence 90+) vs Earth Layered or Devouring (−4); passive Burn Shield, Hinder scroll, Eradicating Gloves, (C) armor or return after Herald.', 'Tidal_Edge Relic_Shield Earth_Layered_Shield Devouring_Barrier_Shield Barrier_Burn_Shield Melee_Hinder_Scroll Eradicating_Gloves Damage_Reduction_Potion_IV Piety Battleheart',noBarrier),
  ],exclusions:[{section:'Ancient Relics exception, optional 100-kill Township tasks, Atlas maps and completion objectives',reason:'Special-mode exemptions, Blind Ghost/Slime Shooter tasks, chart/clue discoveries, Lost Temple, Cult Grounds, Melantis, City and Crystal Depths are not Base Game completion targets. No safety transfer from this explicitly outdated guide.'}]},
  {stem:attack,claims:[...attacks.flatMap(stageClaims),gold(attack),
    caseOf(attack,'style-bonuses','Shared assumptions and gear acquisition','Stab trains Attack, Slash Strength, Block Defence; compare the actual pure-style combat stats, including Magic.', 'Unmodified combat checkpoint. Owned loadout, empty modifiers and empty ownedSupplies; no manually altered level, prayer or equipment.', [entry(combat,'Owned style control',styleBonusObservation)]),
    caseOf(attack,'styles','Shared assumptions and gear acquisition','Stab Attack, Slash Strength, Block Defence; scimitars vs daggers through 60; Defensive Magic for Defence. Gild from Mithril, except no Bronze/Iron DR gain.', 'Same target, selected style and level; no XP conversion for an unsupported stance.',[entry(mid,'Weapon, armour and style',styleObservation)]),
    caseOf(attack,'smith-or-knights','Shared assumptions and gear acquisition','Smith through Dragon at Mining 95/Smithing 99 or farm Castle of Kings knights, preferably Magic; usually skip Black Knight.', 'Compare supply and kill choices, not identical drop tables.',pair('Knights',knightObservation)),
    caseOf(attack,'optional-unlocks','20–70: optional unlocks','Mummy HP 15/II and 100 Strength amulets; Adamant Knight HP 44/I or 29/II. Riders HP 28/II at Slayer 50. Paladin Gloves + Elite Defence, HP 46 and Slayer 50 for Sand Beast (8–10 h); HP 52/III alternative; Griffin HP 49/II at Slayer 60.', 'Check the listed HP and one level below; Sand Beast estimate is time to a first ring, not a guarantee.',tiers.map(t=>entry(middle[t-1]!,`Auto Eat ${t}`, c=>optionalObservation(c,t)))),
    caseOf(attack,'weapon-upgrades','60–99 alternatives','Deep Sea Ship Dragon Sword until Sunset Rapier, otherwise Rune. War Axe 65/Slayer 70 ~50% better. Dragon Scimitar: Desert Hat, Giant at HP 50/III vs Adept Magic ~2× kills/h. Dragon/Ancient Claw, Rapier and Warberd similar; Ancient 2H Slash ~30% stronger from Dark Horned Elite or Hard Task 3. Ultima at Attack and Strength 90.', 'Compare weapons at matched levels and target; no universal best-in-slot inference.',[entry(high,'Unlock thresholds',weaponObservation)]),
    scope(attack,'atlas','40–70 alternatives',`Rune Claw or Pure Crystal 2H Axe (${crystal}, Smithing 99).`,'Rune_Claw Pure_Crystal_2H_Axe',gearGate),prayerSwaps(attack,'melee','Replace Chivalry with Battleheart at 95, keeping Piety.'),
  ], exclusions:[{section:'Later total-XP labels',reason:'Source labels conflict with level rows; use the explicit brackets, not a corrected attribution.'}]},
  {stem:rangeGuide,claims:[...ranged.flatMap(stageClaims),gold(rangeGuide),
    caseOf(rangeGuide,'styles','Assumptions, equipment and ammunition','Accurate vs Rapid (−0.4 s) around 40, though rows switch at 20. Longrange splits Defence.', 'Compare captured style modifiers with the actual ranged stance; no unsupported XP split.',[entry(mid,'Ranged thresholds',rangedStyles)]),
    caseOf(rangeGuide,'ammo','Assumptions, equipment and ammunition; 40–85','Fletch and craft or use Spider Forest/Frozen Cove; upgrade D-hide. Ice Arrows from Frozen Archer vs Rune/lower arrows; bows until Dragon Crossbow. Knives/javelins with Throwing Power Gloves vs bows; value javelin sales. Slayer’s Crossbow vs Dragon on/off task.', 'Compare matched kits and ammo inputs; opportunity cost is a unit sale price, not GP/h.',pair('Ammunition',ammoObservation)),
    caseOf(rangeGuide,'stormsnap','85–99 with and without Stormsnap','Stormsnap faster than Ancient Crossbow but higher food demand at the same target.', 'Compare both alternatives at level 85 with identical optional slots and prayer.',[2,3].map(t=>entry(late[t-1]!,`Tier ${t}`,stormObservation))),
    scope(rangeGuide,'atlas','Assumptions; 60–70 and 85–99',`Lesser Summoning Amulet; Pure Crystal Crossbow (${crystal}, Fletching 85, Woodcutting 90, Smithing 98); Vortex Longbow at 90 through 120.`, 'Lesser_Summoning_Amulet Pure_Crystal_Crossbow Engulfing_Vortex_Longbow',gearGate),prayerSwaps(rangeGuide,'ranged','Eagle Eye → Rigour at 87, Sharp Vision → Battleheart at 95.'),
  ]},
  {stem:mage,claims:[...spells.flatMap(stageClaims),gold(mage),
    caseOf(mage,'rune-tradeoff','Combat Magic: assumptions and rune tradeoffs','Runecraft matching robes for DR. Defensive halves Magic XP. Highest wand + Book of Eli vs staff with combination runes; 1,035 Mind + Dust or 1,105 Mind + Smoke/h. Optional Surge Aurora/Anguish Curse cost extra runes.', 'Measure ordinary runes per cast and per hour and captured optional effects. No substitution when a combination recipe is missing.',pair('Runes and spell support',runeObservation)),
    caseOf(mage,'upgrades','35–52 optional upgrades','Riders HP 30/II Slayer 50; Shaman Ring at Slayer 45 + 10,000 Nature Runes; Thief gloves, Master Wizard cape and 100 Magic amulets vs Cartography (9,13).', 'Test adjacent thresholds and direct suppliers; no assumed Atlas discovery.',[entry(middle[1]!,'Gear sources',mageGearObservation)]),
    scope(mage,'crystal-gloves','43–52',`Pure Crystal Gloves (${crystal}, Smithing 89) vs Paladin Gloves.`, 'Pure_Crystal_Gloves Paladin_Gloves',gearGate),
    caseOf(mage,'ancient-unlock','Ancient Magick: levels 70–85','Magic can clear Volcanic Cave. At 100 clears switch from Wind Surge to Slicing Winds then Icicle Volley, or continue Surge to 85. Fixed Ancient damage makes robe element irrelevant.', 'Compare owned spell selection at 99 and 100 clears, matched targets and robe swaps.',pair('Volcanic Cave',ancientObservation,[beforeAncient,preMist])),prayerSwaps(mage,'magic','Mystic Might → Augury at 91, Mystic Mastery → Battleheart at 95.'),
  ],exclusions:[{section:'Alt. Magic directory alias',reason:'No Alternative Magic training method in this pinned render; Blessed Offering is independently inventoried under Prayer.'}]},
  abyssalNote('Attack','CorruptedIridan','+8% Attack AXP, +40% melee accuracy, 8% maximum to minimum hit; no Strength AXP','Attack and Strength have no training route or allocation. Abyssal XP and Ancient Relics do not advance Melvor skill goals.'),
  abyssalNote('Ranged','CorruptedSyllia','+8% Ranged AXP, strength bonus and crit; Fletching +8% AXP and −10% cost','No training route or tree allocation. Abyssal Fletching and combat XP do not advance Melvor goals.'),
  abyssalNote('Magic','CorruptedArachi','+8% Magic AXP, critical chance and damage bonus; Runecrafting +8% AXP and 8% chance for eight Abyssal runes','No targets, spell supply or tree allocation; extra Abyssal runes and AXP are not Melvor resources.'),
  {stem:prayer,claims:[
    caseOf(prayer,'combat-xp','Combat Prayer XP','Match prayer to style, Ultimate Strength then Chivalry; higher HP, lower evasion or slower attacks. XP = damage × base PP cost / 30, independent of reductions. Some prayers give none.', 'Matched direct single-hit choices, no presumed prayer reselection after a death or gear change.',pair('Damage and PP',prayerObservation)),
    caseOf(prayer,'point-sources','Prayer point source comparison','Burying enchanted small/medium urns preferred vs combat bones, Slayer supplies or Blessed Offering. Compare item values separately from acquisition time.', 'Compare current ingredients, priced supply and prayer inputs. The raw PP values are source claims per item, not PP/hour.',pair('Per-item PP and sources',pointsObservation,[fresh,economy,high]), 'Only recognized prayer inputs can sustain a combat method. A raw urn or Ash producer is not an automatic bury action.'),
  ],exclusions:[{section:'After death or a style or set change',reason:'User reminders to inspect the prayer UI are not simulated actions.'}]},
  abyssalNote('Prayer','CorruptedHyden','+8% Prayer AXP, +8% Soul preservation, −16% Soul cost (min 1), +8% Crafting AXP and −10% cost','No target. Soul release branch A and cost branch C including Corruption overlap use a separate currency, not Prayer Points.'),
  abyssalNote('Slayer','CorruptedTellus','+8% Slayer/Defence AXP, +40% evasion, +8% reflect and Abyssal SC. Woeful → Resolver alternatives +2/4/6/10/10/12/15% AXP, 5/10/15/20/30/40/50% area negation and Ruiner+ doubling','No task route or allocation. Abyssal Slayer, currencies and region effects are separate; inspect task damage and doubling spillover above.'),
  abyssalNote('Corruption','CorruptedDhorn','+8% XP and progress on hit','No Melvor Corruption target. Branch A XP and Prayer A souls, Abyssal Pumpkin Pie, Fighter potions, amulets, Corruption Scroll and AP are tied to Corruption or Abyssal damage.'),
];

/** All guide inputs are banked in a neutral synthetic character, not claimed as an acquisition route. */
function trainingState(base: 'fresh'|'economy'|'combat', tier: Tier, poi?: string, gate?: 'before'|'after'|'cave', manual = true): State {
  const level = base === 'fresh' ? 30 : base === 'economy' ? 60 : 85;
  const cave = gate === 'cave' ? 99 : 100;
  return {
    base: 'fresh', manual,
    changes: `Neutral supplied ${base} control: all eight combat skills ${level} (HP ${level === 30 ? 35 : level === 60 ? 55 : 80}), Prayer 95, Slayer ${level}, Runecrafting 85; all listed guide gear, ammunition, runes and food in bank, 100000 each. Empty equipment/prayers/potions/pets/Astrology/Agility; Auto Eat tiers I–${tier}; 100 Volcanic clears${gate === 'cave' ? ' except 99 for gate test' : ''}; ${gate === 'before' ? 'Into the Mist zero' : 'Into the Mist one'}; ${poi ? `occupied POI ${poi}` : 'no active POI'}. Manual-clears ${manual}. Checkpoint-derived GP and other skills unchanged. These are supplied controls, not naturally acquired characters.`,
    prepare(save, catalog) {
      const ids = ['Attack','Strength','Defence','Ranged','Magic','Slayer'];
      for (const id of ids) {
        const sk = save.skills[`melvorD:${id}`];
        if (!sk) throw new Error(`missing skill ${id}`);
        sk.xp = startingXp(level);
      }
      for (const [id, n] of [['Hitpoints', level === 30 ? 35 : level === 60 ? 55 : 80], ['Prayer',95], ['Runecrafting',85]] as const) {
        const sk = save.skills[`melvorD:${id}`];
        if (!sk) throw new Error(`missing skill ${id}`);
        sk.xp = startingXp(n);
      }
      const set = save.combat.player.equipmentSets[save.combat.player.equipmentSet]!;
      set.equipment = [];
      set.prayers = [];
      set.spells = {};
      save.pets = [];
      save.potions.active = {};
      const agility = save.skills['melvorD:Agility'];
      if (agility) agility.skillSpecific = {};
      const astrology = save.skills['melvorD:Astrology'];
      if (astrology) astrology.skillSpecific = {};
      const cart = save.skills['melvorAoD:Cartography'];
      if (cart) {
        const entry = poi ? catalog.cartographyPois[`melvorAoD:${poi}`] : undefined;
        cart.skillSpecific = entry && entry.mapId && entry.q !== undefined && entry.r !== undefined
          ? {worldMaps:{[entry.mapId]:{position:[entry.q,entry.r],pois:{[entry.id]:{discovered:true}}}}}
          : {};
      } else if (poi) throw new Error('Cartography skill missing from decoded checkpoint');
      for (const t of tiers) delete save.shop.itemsPurchased[ae(t)];
      for (const t of tiers.filter(x => x <= tier)) save.shop.itemsPurchased[ae(t)] = 1;
      save.combat.event.dungeonCompletions['melvorD:Volcanic_Cave'] = cave;
      save.combat.event.dungeonCompletions['melvorF:Into_the_Mist'] = gate === 'before' ? 0 : 1;
      const bank = save.bank.tabs[0] ?? (save.bank.tabs[0] = {});
      const needed = new Set([...stages.flatMap(s => [...s.gear, ...(s.optional ?? [])]),
        ...words(`${food} ${gearGoals} Gold_Topaz_Ring Dragon_Scimitar Rune_Scimitar Adamant_Scimitar Mithril_Scimitar Steel_Scimitar Bronze_Scimitar Dragon_Claw Ancient_Claw Sunset_Rapier War_Axe Warberd Ancient_2H_Sword Ultima_Godsword Desert_Hat Throwing_Power_Gloves Dragon_Throwing_Knife Ancient_Throwing_Knife Slayer_Crossbow Book_of_Eli Diamond_Luck_Potion_IV Damage_Reduction_Potion_IV Bones Big_Bones Dragon_Bones Magic_Bones Holy_Dust Ash Small_Urn_Enchanted Medium_Urn_Enchanted Raw_Skeleton_Fish Nature_Rune Blood_Rune Ancient_Rune Air_Rune Water_Rune Earth_Rune Fire_Rune Mind_Rune Death_Rune Dust_Rune Smoke_Rune`)]);
      for (const short of needed) {
        const id = Object.keys(catalog.allItemModifiers).find(key => key.split(':')[1] === short)
          ?? catalog.data.items.find(item => item.id.split(':')[1] === short)?.id;
        if (id) bank[id] = 100000;
      }
      save.combat.player.prayerPoints = 100000;
    },
    verify(snapshot) {
      const expected = tier === 1 ? 20 : tier === 2 ? 30 : 40;
      if (snapshot.combat.autoEatThresholdPct !== expected) throw new Error(`Auto Eat ${tier} expected ${expected}, got ${snapshot.combat.autoEatThresholdPct}`);
      if (snapshot.skills['melvorD:Prayer']?.level !== 95 || snapshot.skills['melvorD:Slayer']?.level !== level) throw new Error('Training control levels did not reconstruct');
      if (snapshot.dungeons['melvorD:Volcanic_Cave']?.completions !== cave) throw new Error('Volcanic clear gate did not reconstruct');
      if (snapshot.dungeons['melvorF:Into_the_Mist']?.completions !== (gate === 'before' ? 0 : 1)) throw new Error('Into the Mist gate did not reconstruct');
      const required = ['melvorD:Bronze_Dagger','melvorF:Stormsnap','melvorF:Ancient_Crossbow','melvorF:Cloudburst_Staff'];
      const missing = required.filter(id => !snapshot.combatCatalog?.ownedEquipmentIds.includes(id));
      if (missing.length) throw new Error(`Supplied guide equipment not captured: ${missing.join(', ')}`);
      for (const id of ['melvorD:Air_Rune','melvorD:Mind_Rune','melvorD:Lobster']) {
        if ((snapshot.items[id]?.bankQty ?? 0) < 100000) throw new Error(`Supplied stock not captured: ${id}`);
      }
      if (poi === 'UnhallowedWasteland' && snapshot.combat.monsterRespawnMs !== 2750) {
        return `Occupied ${poi}: respawn ${snapshot.combat.monsterRespawnMs} ms rather than expected 2750 ms; do not attribute this POI experiment to the supplied modifier.`;
      }
    },
  };
}

function namedId<T extends {id:string}>(collection: readonly T[], short: string): string | undefined {
  return collection.find(x => x.id === short || x.id.split(':')[1] === short)?.id;
}
function equipmentIds(c: Context, names: string[]): {ids:string[]; missing:string[]} {
  const available = Object.values(c.snapshot.combatCatalog?.equipment ?? {});
  const ids: string[] = [], missing: string[] = [];
  for (const name of names) {
    const id = namedId(available, name);
    if (id && c.snapshot.combatCatalog?.ownedEquipmentIds.includes(id)) ids.push(id);
    else missing.push(name);
  }
  return {ids,missing};
}
function describePlanner(c: Context, skill?: string): string {
  const phase = Object.entries(c.timed.phases).map(([p,s]) => `${p}=${s}`).join(', ');
  const plan = c.timed.plan;
  const skillId = skill ? `melvorD:${skill}` : undefined;
  const row = skillId ? c.timed.skills.find(x => x.skillId === skillId) : undefined;
  const focused = skillId ? c.analysis({kind:'skill',skillId}) : undefined;
  const target = row?.targets.find(t => t.level === 99);
  const route = target?.fastest ?? target?.currentStock;
  const focusedText = focused?.kind === 'skill'
    ? `; focused=${focused.targets.find(x=>x.level===99)?.reason ?? focused.targets.find(x=>x.level===99)?.stock.fastest?.steps.map(x=>x.action).join(' → ') ?? 'no finished route'}`
    : '';
  const visible = route ? `${route.steps.map(x=>`${x.action} (${x.hours.toFixed(2)}h)`).join(' → ') || 'no steps'}${route.blockedBy ? `; blocked: ${route.blockedBy}` : ''}` : 'no completed 99 route available';
  return `Timed phases ${phase}; ${skill ?? 'combat'}: ${visible}${focusedText}; owned loadouts ${plan.combatSummary?.ownedLoadouts.map(x=>`${x.style}:${x.weaponName}`).join(', ') ?? 'unavailable'}. Focused results are separate.`;
}
function outcome(f: DetailedMonsterFightResult, skill: string): string {
  const status = `eligibility=${f.eligibility}${f.safetyReason ? ` (${f.safetyReason})` : ''}`;
  if (f.eligibility !== 'idle') return `${status}; repeat-farm rate unavailable`;
  const key = skill.toLowerCase() as keyof DetailedMonsterFightResult['xpPerKill'];
  const rate = f.xpPerKill[key] * 3600 / f.secondsPerKill;
  if (!Number.isFinite(rate) || !Number.isFinite(f.foodHpPerHour)) return `${status}; no finite rate`;
  return `${rate.toFixed(0)} ${skill} XP/h, ${f.foodHpPerHour.toFixed(0)} food HP/h, ${f.prayerPointsPerHour.toFixed(0)} PP/h, ${f.runesPerHour.toFixed(0)} runes/h, ${(3600/f.secondsPerKill).toFixed(1)} kills/h; peak ${f.enemyMaxHitAfterDr.toFixed(1)} HP vs auto-eat ${f.autoEatThresholdHp.toFixed(1)} HP, ${status}; ${f.loadout.attackSpeedMs}ms, ${Object.values(f.loadout.slots).map(x=>x.name).join(', ')}, spell ${f.loadout.spell?.name ?? 'none'}, prayers ${f.loadout.prayers.map(x=>x.name).join('+') || 'none'}`;
}
function fight(c: Context, stage: Stage, monsterName: string, opt: {gear?:string[]; spell?:string; prayers?:string[]; hp?:number; level?:number; style?:CombatStyle; melee?:MeleeSubStyle; task?:boolean; mods?:SimModifiers; supplies?:OwnedCombatSupplies; manual?:boolean} = {}): {fight?:DetailedMonsterFightResult; reason?:string; missing:string[]} {
  const original = c.snapshot.combatCatalog;
  if (!original) return {reason:'Combat catalog not captured',missing:[]};
  const monster = Object.values(c.snapshot.monsters).find(m=>m.id.split(':')[1] === monsterName);
  if (!monster) return {reason:`Monster ${monsterName} not in captured roster`,missing:[]};
  const level = opt.level ?? stage.level, hp = opt.hp ?? stage.hp;
  const style = opt.style ?? (stage.skill === 'Attack' ? 'melee' : stage.skill.toLowerCase() as CombatStyle);
  const selected = equipmentIds(c,opt.gear ?? stage.gear);
  const selectedSpell = opt.spell ?? stage.spell;
  const selectedPrayers = opt.prayers ?? stage.prayers;
  const levelOverrides: Record<string,number> = Object.fromEntries(['Attack','Strength','Defence','Ranged','Magic','Slayer','Prayer'].map(id=>[`melvorD:${id}`,level]));
  levelOverrides['melvorD:Hitpoints'] = hp;
  const catalog: CombatCatalogSnapshot = {...original, ownedEquipmentIds:selected.ids,
    spells:selectedSpell ? original.spells.filter(x=>x.id.split(':')[1]===selectedSpell) : [],
    prayers:original.prayers.filter(x=>selectedPrayers.includes(x.id.split(':')[1]!))};
  // Restriction selects a supplied loadout from this one state; it does not alter decoded progress.
  const snapshot: CompletionSnapshot = {...c.snapshot, combatCatalog:catalog};
  const mods = opt.mods ?? emptySimModifiers();
  const loadout = buildVirtualCombatLoadout({snapshot,style,mods,progressionMode:'owned',levelOverrides,
    meleeSubStyle:opt.melee ?? 'Attack',requiredSlayerItemId:monster.slayerAreaItemReq,
    isSlayerTask:opt.task, ownedSupplies:opt.supplies ?? {usePrayer:true}});
  const selectedSlots = new Set(Object.values(loadout.slots).map(x=>x.id));
  const missing = [...selected.missing, ...selected.ids.filter(id=>!selectedSlots.has(id)).map(id=>`${id} not selected/eligible`)];
  if (selectedSpell && loadout.spell?.id.split(':')[1] !== selectedSpell) missing.push(`${selectedSpell} spell not selected/eligible`);
  for (const p of selectedPrayers) if (!loadout.prayers.some(x=>x.id.split(':')[1]===p)) missing.push(`${p} prayer not selected/eligible`);
  if (monster.slayerLevelReq > level) missing.push(`Slayer ${monster.slayerLevelReq} required, override ${level}`);
  if (monster.slayerAreaItemReq && !loadout.hasSlayerBypass && !selectedSlots.has(monster.slayerAreaItemReq)) missing.push(`area requires ${monster.slayerAreaItemReq}`);
  if (monster.slayerAreaRequiresDungeonId && !(snapshot.dungeons[monster.slayerAreaRequiresDungeonId]?.completions)) missing.push(`area requires ${monster.slayerAreaRequiresDungeonId}`);
  if (monster.slayerAreaRequiresShopId && !snapshot.shopPurchasedIds.includes(monster.slayerAreaRequiresShopId)) missing.push(`area requires ${monster.slayerAreaRequiresShopId}`);
  if (missing.length) return {reason:`Requested setup unavailable: ${missing.join(', ')}`,missing};
  const result = evaluateDetailedMonsterFight({snapshot,monster,loadout,mods,maxHpOverride:hp*10,allowManualClears:opt.manual ?? true,onSlayerTask:opt.task});
  return {fight:result,missing};
}
function stageObservation(c: Context, s: Stage, tier: Tier): Observation {
  const row = s.rows.find(([ts])=>ts.includes(String(tier)));
  if (!row) return {result:'No corresponding source row.',planner:describePlanner(c,s.skill),issue:'evidence'};
  const comparisons = words(row[1]).map(target=>{
    const v = fight(c,s,target);
    return `${target}: ${v.fight ? outcome(v.fight,s.skill) : v.reason}; ${v.missing.length ? `NOT exact setup: ${v.missing.join(', ')}` : 'all supplied slots selected'}`;
  });
  return {result:`Guide ${row[2]} XP/h; ETA ${row[3] ?? 'not given'}; food ${row[4]?.join('/') ?? 'not given'} HP/h; ${comparisons.join(' | ')}. Component rate includes respawn, excludes upkeep production and XP modifiers.`,planner:describePlanner(c,s.skill),comparison:s.skill==='Ranged'&&s.level<20?'Guide specifies Accurate; component hardcodes Rapid, so this is not that stance.':s.skill==='Magic'&&s.level>=35?'Guide includes Academia from level 35; compare occupied POI state separately.':'Forced kit is a component experiment, not a planner recommendation.',issue:'evidence',reason:'Level/HP overrides do not alter or credit a changing-level route; source and model stat definitions require independent verification.'};
}
function taskObservation(c:Context,s:Stage): Observation {
  const cat=c.snapshot.combatCatalog;
  if(!cat) return {result:'No combat catalog.',planner:describePlanner(c,s.skill),issue:'coverage'};
  const results=(s.tasks??[]).map(([name,guideXp,guideFood])=>{
    const category=cat.slayerCategories.find(x=>x.name.toLowerCase()===name.toLowerCase());
    const actual=c.methods.forSkill(`melvorD:${s.skill}`).filter(x=>x.id.includes(`slayer-task:${category?.id}:`));
    if(!category) return `${name}: no category captured`;
    const eligible=category.monsterIds.map(id=>c.snapshot.monsters[id]).filter((m):m is MonsterSnapshot=>!!m && m.slayerLevelReq<=s.level && (!m.slayerAreaRequiresDungeonId || !!c.snapshot.dungeons[m.slayerAreaRequiresDungeonId]?.completions) && (!m.slayerAreaRequiresShopId || c.snapshot.shopPurchasedIds.includes(m.slayerAreaRequiresShopId)) && (!m.slayerAreaItemReq || equipmentIds(c,[m.slayerAreaItemReq]).ids.length>0));
    const fights=eligible.map(m=>fight(c,s,m.id.split(':')[1]!,{task:true})).filter(x=>!!x.fight);
    const fixed=fights.filter(x=>!x.missing.length && x.fight!.eligibility === 'idle');
    const hours=fixed.reduce((a,x)=>a+x.fight!.secondsPerKill/3600,0);
    const xp=fixed.reduce((a,x)=>a+x.fight!.xpPerKill[s.skill.toLowerCase() as 'attack'|'ranged'|'magic'],0);
    const rate=hours>0?`${(xp/hours).toFixed(0)} XP/h, ${fixed.length} verified idle fights`: 'no verified idle fixed-kit fights';
    return `${name} guide ${guideXp} XP/h${guideFood ? `, ${guideFood} food HP/h`:''}; source pool ${eligible.length}, fully captured ${fixed.length}, ${rate}; actual-state method count ${actual.length}${actual[0] ? ` (${actual[0].name}, ${(actual[0].xp[`melvorD:${s.skill}`]!/actual[0].hours).toFixed(0)} XP/h)` : ''}`;
  });
  return {result:results.join(' | '),planner:describePlanner(c,s.skill),comparison:'Equal-weight expected kills divided by equal-weight time; only complete if every eligible pool target has an exact kit. Methods on the actual saved levels are not forced to the bracket override.',issue:'inconclusive',reason:'Fixed-kit experiments exclude failed setup and do not establish the whole random-task pool safe; no winner is asserted.'};
}
function sourcesObservation(c:Context,names:string): Observation {
  const all=words(names).map(name=>{
    const item=Object.values(c.snapshot.items).find(x=>x.id.split(':')[1]===name);
    if(!item) return `${name}: not in base item catalog`;
    const methods=c.methods.producing(item.id);
    return `${item.name}: stock ${item.bankQty}, ${methods.length} producers; ${item.sources.map(s=>`${s.sourceName} ${s.probability>0?`p=${s.probability}`:''}`).join(', ') || 'no recorded source'}`;
  });
  return {result:all.join(' | '),planner:describePlanner(c),comparison:'Item source availability is not proof of a safe, funded acquisition route.',issue:'coverage',reason:'Direct inventory and source lists do not price multi-item or expansion acquisition.'};
}
function coverage(c:Context,names:string): Observation {
  const terms=words(names);
  const out=terms.map(term=>{
    const query=term.toLowerCase();
    const items=Object.entries(c.catalog.allItemModifiers).filter(([id])=>id.toLowerCase().includes(query));
    const equip=Object.entries(c.catalog.allItemEquipment).filter(([id])=>id.toLowerCase().includes(query));
    const obstacles=Object.entries(c.catalog.allAgilityObstacleModifiers).filter(([id])=>id.toLowerCase().includes(query));
    const pillars=Object.entries(c.catalog.allAgilityPillarModifiers).filter(([id])=>id.toLowerCase().includes(query));
    const astrology=c.catalog.astrologyTemplates.filter(x=>x.id.toLowerCase().includes(query));
    const mods=[...items.flatMap(([id,v])=>v.modifiers.map(m=>`${id}:${m.modifierId}=${m.value}${'realmId' in m && m.realmId ? `@${m.realmId}`:''}`)),...obstacles.flatMap(([id,v])=>v.map(m=>`${id}:${m.modifierId}=${m.value}`)),...pillars.flatMap(([id,v])=>v.map(m=>`${id}:${m.modifierId}=${m.value}`))];
    const selected=Object.keys(c.snapshot.combatCatalog?.equipment??{}).filter(id=>id.toLowerCase().includes(query));
    const stats=equip.map(([id,v])=>`${id} equipment stats ${v.stats.map(s=>`${s.key}=${s.value}`).join(',')}`);
    return `${term}: ${mods.join('; ') || 'no captured static modifiers'}${stats.length?`; ${stats.join('; ')}`:''}${astrology.length?`; astrology entries ${astrology.map(x=>`${x.id} ${x.standardModifiers.length}+${x.uniqueModifiers.length} slots`).join(', ')}`:''}; base selector ${selected.join(', ') || 'none'}`;
  });
  return {result:out.join(' | '),planner:describePlanner(c),comparison:'Captured descriptors are not proof that the planner can unlock, equip or price them. Missing descriptors are reported as capture gaps, not zero effects.',issue:'coverage',reason:'Expansion-specific methods and effects require a verified active-state or direct component experiment before asserting rates.'};
}
function gloveClaim(stem:string): Claim {
  return caseOf(stem,'golem-gloves','Boosters: transferable non-combat interval','Golem Gloves give +13% Abyssal XP, +6% non-combat interval and 5% Abyssal skill cost reduction. Test whether the interval affects Melvor work.', 'Actual equipped glove and identical checkpoint, compare Woodcutting current methods. Realm-restricted XP and cost are not applied as Melvor bonuses.',
    [entry(high,'No gloves',gloveObservation),entry(gloveState(),'Golem Gloves equipped',gloveObservation)],
    'No Abyssal skill XP simulation; only the observed Melvor interval and scope are compared.');
}
function gloveState():State {
  const state=trainingState('combat',3);
  return {...state,changes:`${state.changes} Equip Golem Gloves in active glove slot.`,
    prepare(save,catalog){state.prepare?.(save,catalog); const set=save.combat.player.equipmentSets[save.combat.player.equipmentSet]!;
      set.equipment.push({slot:'melvorD:Gloves',equipped:true,item:'melvorItA:Golem_Gloves',quantity:1,quickEquip:[]});},
    verify(snapshot,save){state.verify?.(snapshot,save); if (!save.combat.player.equipmentSets[save.combat.player.equipmentSet]!.equipment.some(s=>s.item==='melvorItA:Golem_Gloves'&&s.equipped)) throw new Error('Golem Gloves missing');}};
}
function gloveObservation(c:Context):Observation {
  const ms=c.methods.forSkill('melvorD:Woodcutting').filter(m=>m.hours>0).slice(0,5);
  return {result:`Active gloves ${c.save.combat.player.equipmentSets[c.save.combat.player.equipmentSet]?.equipment.find(s=>s.slot==='melvorD:Gloves')?.item ?? 'none'}; ${ms.map(m=>`${m.name}: ${m.hours.toFixed(6)} batch h, ${((m.xp['melvorD:Woodcutting']??0)/m.hours).toFixed(0)} XP/h`).join(' | ') || 'no Woodcutting method'}`,planner:describePlanner(c,'Woodcutting'),comparison:'Compare identical method IDs, no change in levels or supply. A captured +6% interval does not imply the Abyssal XP applies to Melvor.'};
}
function poiObservation(c:Context):Observation {
  const samples: Array<[Stage,string]> = [[attacks[5]!,'Bandit'],[ranged[6]!,'DarkWizard'],[spells[8]!,'FierceDevil']];
  return {result:samples.map(([s,m])=>{const v=fight(c,s,m);return `${s.skill}/${m}: ${v.fight?outcome(v.fight,s.skill):v.reason}; ${v.missing.join(', ')||'complete kit'}`}).join(' | '),planner:describePlanner(c),comparison:'POI effects are active in the decoded state, not separately added to SimModifiers. Same supply and levels across POI variants.',issue:'evidence',reason:'Absolute point estimates are subject to model limitations and incomplete supply routing.'};
}
function selectedMethods(c:Context, skill:string, filter:(m:CurrentMethod)=>boolean):string {
  const list=c.methods.forSkill(`melvorD:${skill}`).filter(filter).slice(0,8);
  return list.map(m=>`${m.name}: ${((m.xp[`melvorD:${skill}`]??0)/m.hours).toFixed(0)} XP/h, ${m.hours.toFixed(4)} h/batch, safe=${m.idleSafe}, inputs ${JSON.stringify(m.inputs)}, setup ${m.setup.join('; ')}`).join(' | ')||'no indexed current method';
}
function manualObservation(c:Context):Observation {
  const s=attacks[2]!, out=words('Cow Skeleton Tentacle FrozenArcher').map(name=>{
    const a=fight(c,s,name,{manual:false}), b=fight(c,s,name,{manual:true});
    const monster=Object.values(c.snapshot.monsters).find(m=>m.id.endsWith(`:${name}`));
    return `${name} enemy interval ${monster?.attackIntervalMs}ms; allowManual=false ${a.fight?outcome(a.fight,'Attack'):a.reason}; true ${b.fight?outcome(b.fight,'Attack'):b.reason}`;
  });
  return {result:out.join(' | '),planner:describePlanner(c,'Attack'),comparison:`Current config manual boss clears=${c.config.allowManualBossClears}; component manual flag does not model reactive timing.`,issue:'coverage',reason:'Manual healing speed, attack resets and multi-hit windows are not simulated; viability is not proof of manual safety.'};
}
function signetObservation(c:Context):Observation {
  const stage = attacks[4]!;
  const monster = c.snapshot.monsters['melvorD:Bandit'];
  const base = fight(c,stage,'Bandit');
  const withRing = fight(c,stage,'Bandit',{gear:[...stage.gear,'Gold_Topaz_Ring']});
  const chance = monster ? monster.combatLevel / 500000 : 0;
  const hours = withRing.fight?.eligibility === 'idle' && !withRing.missing.length && chance > 0 ? withRing.fight.secondsPerKill / (3600 * chance) : undefined;
  return {
    result:`Bandit combat level ${monster?.combatLevel ?? 'unavailable'}, Signet Half (b) probability per eligible normal kill ${chance}; without ring ${base.fight ? outcome(base.fight,'Attack') : base.reason}; with ring ${withRing.fight ? outcome(withRing.fight,'Attack') : withRing.reason}; expected first half ${hours === undefined ? 'unavailable' : `${hours.toFixed(1)} h`}. Missing: ${withRing.missing.join(', ') || 'none'}.`,
    planner:describePlanner(c,'Attack'),
    comparison:'The chance uses the separately documented combat rare-drop rule; expected first occurrence is not a guarantee and assumes a constant kill rate and qualifying kills.',
    issue:'evidence',reason:'The component does not itself model the ring-half drop or first-arrival distribution.',
  };
}
function starterObservation(c:Context):Observation {
  const rows=[attacks[0]!,ranged[0]!,spells[0]!].map(s=>{const v=fight(c,s,'Cow');return `${s.skill}: ${v.fight?outcome(v.fight,s.skill):v.reason}; ${v.missing.join(', ')||'kit selected'}`});
  const dungeon=evaluateDetailedDungeonClear({snapshot:c.snapshot,dungeonId:'melvorD:Spider_Forest',mods:emptySimModifiers(),progressionMode:'owned',allowManualClears:c.config.allowManualBossClears});
  return {result:`${rows.join(' | ')} | Spider Forest adaptive owned clear: eligibility=${dungeon.eligibility}${dungeon.safetyReason ? ` (${dungeon.safetyReason})` : ''}, ${dungeon.eligibility === 'idle' ? `${dungeon.seconds.toFixed(1)}s on average` : 'repeat-clear time unavailable'}, ${dungeon.fights.length} fights.`,planner:describePlanner(c,'Attack'),comparison:'Starter direct override is not identical to adaptive dungeon gear; a one-time clear is not an Amulet of Looting drop guarantee.'};
}
function dungeonObservation(c:Context):Observation {
  const ids=['Volcanic_Cave','Air_God_Dungeon','Water_God_Dungeon','Earth_God_Dungeon','Fire_God_Dungeon'];
  const results=ids.map(name=>{const id=`${name==='Volcanic_Cave'?'melvorD':'melvorF'}:${name}`;
    const d=evaluateDetailedDungeonClear({snapshot:c.snapshot,dungeonId:id,mods:emptySimModifiers(),progressionMode:'owned',allowManualClears:c.config.allowManualBossClears});
    return `${name}: recorded ${c.snapshot.dungeons[id]?.completions??0}, ${d.fights.length} fights, eligibility=${d.eligibility}${d.safetyReason ? ` (${d.safetyReason})` : ''}, ${d.eligibility === 'idle' ? `${d.seconds.toFixed(0)} s average` : 'repeat-clear time unavailable'}, peak ${d.worstEnemyHitAfterDr}, minimum DR ${d.minPlayerDrPct}`;
  });
  return {result:results.join(' | '),planner:describePlanner(c),comparison:'Component picks gear per encounter and does not enforce the full entry chain; inspect actual current methods for eligibility.',issue:'evidence',reason:'An adaptive clear is not the named fixed Ancient armor setup or a sustained farm.'};
}
function buffObservation(c:Context):Observation {
  const s=attacks[8]!;
  const cases:[string,OwnedCombatSupplies,SimModifiers][]=[
    ['no buffs',{usePrayer:false},emptySimModifiers()],
    ['Diamond Luck IV',{usePrayer:false,potion:{itemId:'melvorF:Diamond_Luck_Potion_IV',diamondLuck:true}},emptySimModifiers()],
    ['DR IV',{usePrayer:false,potion:{itemId:'melvorF:Damage_Reduction_Potion_IV',resistancePct:10}},emptySimModifiers()],
    ['hidden Attack +6',{usePrayer:false},{...emptySimModifiers(),flatHiddenSkillLevel:{'melvorD:Attack':6}}],
  ];
  return {result:cases.map(([label,supplies,mods])=>{const v=fight(c,s,'FuriousHornedElite',{supplies,mods,prayers:[]});return `${label}: ${v.fight?outcome(v.fight,'Attack'):v.reason}; ${v.missing.join(', ')}`}).join(' | '),planner:describePlanner(c,'Attack'),comparison:'Direct supplied potion effects; potion charge/recipe and boon acquisition not included in one-kill rate.',issue:'evidence',reason:'Only supported single-potion effects compared; never infer other combinations or mastery.'};
}
function masterObservation(c:Context):Observation {
  const cats=c.snapshot.combatCatalog?.slayerCategories??[];
  const category=cats.find(x=>x.id==='melvorF:Master');
  const list=c.methods.forSkill('melvorD:Slayer').filter(m=>m.sourceId===category?.id);
  const monsterNames=category?.monsterIds.map(id=>c.snapshot.monsters[id]).filter(Boolean).map(m=>m!.name)??[];
  return {result:`Into the Mist ${c.snapshot.dungeons['melvorF:Into_the_Mist']?.completions??0}; Master category raw ${monsterNames.length}: ${monsterNames.join(', ')}; actual indexed methods ${list.length}. ${list.slice(0,8).map(m=>`${m.name} ${m.hours.toFixed(2)}h/task, 40×=${(m.hours*40).toFixed(1)}h, safe=${m.idleSafe}; ${m.setup.join('; ')}`).join(' | ')}`,planner:describePlanner(c,'Slayer'),comparison:'Raw category list is not the eligible random target pool; each method setup lists its actual pool. Forty identical expected tasks neglect all changing XP and stock.',issue:'evidence',reason:'Model roster is Base Game only; check whether Dark Waters access is actually reflected before asserting pre/post pool differences.'};
}
function post99Observation(c:Context):Observation {
  const rows=['Attack','Strength','Defence','Hitpoints','Ranged','Magic','Prayer','Slayer'].map(s=>{const r=c.timed.skills.find(x=>x.skillId===`melvorD:${s}`);const t=r?.targets.find(x=>x.level===120);return `${s} lv${c.snapshot.skills[`melvorD:${s}`]?.level??'?'}: 120 ${t ? JSON.stringify({reached:t.reached,fastest:t.fastest?.blockedBy ? undefined : t.fastest?.elapsedHours,blocked:t.fastest?.blockedBy}) : 'no target/result'}`});
  return {result:rows.join(' | '),planner:describePlanner(c),comparison:'Timed results may be partial; 100+ spells, prayers, equipment and monsters require separate catalog coverage.',issue:'coverage',reason:'Virtual level, XP and unlock semantics are not the same as a simulated Herald training route.'};
}
function entryObservation(c:Context):Observation {
  const gate=c.snapshot.dungeons['melvorF:Impending_Darkness'];
  return {result:`Impending Darkness clears ${gate?.completions??0}; strongholds ${Object.values(c.snapshot.strongholds??{}).map(s=>`${s.name} standard ${s.tierRequiredItems?.standard.join(',')??'?'} augmented ${s.tierRequiredItems?.augmented.join(',')??'?'} superior ${s.tierRequiredItems?.superior.join(',')??'?'}`).join(' | ')}`,planner:describePlanner(c),comparison:'Tier prerequisites are not current ownership or earned reward probability.',issue:'coverage',reason:'An Abyss entry or reversed triangle is not represented.'};
}
function tabletObservation(c:Context):Observation {
  return {...sourcesObservation(c,'Summoning_Familiar_Dragon Summoning_Familiar_Barrier Barrier_Gem Necromancer_Hat Necromancer_Robes Necromancer_Bottoms Necromancer_Boots Aorpheats_Signet_Ring Summoning_Skillcape Max_Skillcape'),comparison:'Dragon suppliers include shard and non-shard inputs; Barrier familiar and excavation are not contained in the base catalog. Equal tablets require both recipes and replenishment.'};
}
function styleBonusObservation(c:Context):Observation {
  const modes: Array<{label:string; style:CombatStyle; meleeSubStyle?:MeleeSubStyle}> = [
    {label:'Stab',style:'melee',meleeSubStyle:'Attack'},
    {label:'Slash',style:'melee',meleeSubStyle:'Strength'},
    {label:'Block',style:'melee',meleeSubStyle:'Defence'},
    {label:'Magic',style:'magic'},
  ];
  const results=modes.map(({label,style,meleeSubStyle})=>{
    const loadout=buildVirtualCombatLoadout({snapshot:c.snapshot,style,meleeSubStyle,mods:emptySimModifiers(),progressionMode:'owned',ownedSupplies:{}});
    return `${label}: accuracy ${loadout.accuracy}, max hit ${loadout.maxHit}, evasion melee ${loadout.evasionMelee}, ranged ${loadout.evasionRanged}, magic ${loadout.evasionMagic}; ${Object.values(loadout.slots).map(x=>x.name).join(', ')}`;
  });
  return {result:results.join(' | '),planner:describePlanner(c,'Attack'),comparison:'Independent owned-loadout component on the unmodified checkpoint, not a forced planner choice. Different styles may select different equipment.'};
}
function styleObservation(c:Context):Observation {
  const base=attacks[3]!;
  const rows:[string,string[],MeleeSubStyle][]=[
    ['Stab dagger',base.gear,'Attack'],['Slash dagger',base.gear,'Strength'],
    ['Slash scimitar',[...base.gear.filter(x=>x!=='Adamant_Dagger'),'Adamant_Scimitar'],'Strength'],
    ['Block dagger',base.gear,'Defence'],
  ];
  return {result:rows.map(([label,gear,melee])=>{const v=fight(c,base,'FrozenArcher',{gear,melee});return `${label}: ${v.fight?outcome(v.fight,melee):v.reason}; ${v.missing.join(', ')}`}).join(' | '),planner:describePlanner(c,'Defence'),comparison:'The component does not expose Defensive Magic; compare XP split only if modeled, not by relabeling pure Magic.',issue:'coverage',reason:'No selectable Defensive Magic in virtual-loadout API.'};
}
function knightObservation(c:Context):Observation {
  const items=['Mithril_Dagger','Adamant_Dagger','Rune_Dagger','Dragon_Dagger'];
  const source=sourcesObservation(c,items.join(' '));
  const s=spells[8]!;
  const fights=words('SteelKnight MithrilKnight AdamantKnight RuneKnight BlackKnight').map(n=>{const v=fight(c,s,n,{level:60,hp:50});return `${n}: ${v.fight?outcome(v.fight,'Magic'):v.reason}; ${v.missing.join(', ')}`});
  return {...source,result:`${source.result} | ${fights.join(' | ')}`,comparison:'Individual drops are not full-kit completion; component may report an unowned kit or non-accessible fight separately.'};
}
function optionalObservation(c:Context,tier:Tier):Observation {
  const rows:[string,number,number][]=[['Mummy',15,20],['AdamantKnight',tier===1?44:29,40],['TurkulRiders',28,50],['SandBeast',46,50],['SandBeast',52,50],['Griffin',49,60]];
  return {result:rows.flatMap(([m,hp,level])=>[hp-1,hp].map(n=>{const s=attacks.find(x=>x.level===40)!;const gear=m==='SandBeast'||m==='TurkulRiders'?[...s.gear.filter(x=>!x.includes('Helmet')),'Desert_Hat','Paladin_Gloves','Elite_Amulet_of_Defence']:s.gear;const v=fight(c,s,m,{hp:n,level,gear});return `${m} HP${n}: ${v.fight?outcome(v.fight,'Attack'):v.reason}; ${v.missing.join(', ')||'kit selected'}`})).join(' | '),planner:describePlanner(c,'Attack'),comparison:'Source gives selected HP thresholds for particular builds; this is a conditional Rune kit, not a reproduction of unspecified gear. Sandstorm Ring p=0.005298 per kill; no 8–10h universal guarantee.',issue:'evidence',reason:'Missing gear and gear-slot conflicts prevent attributing these thresholds to the guide.'};
}
function weaponObservation(c:Context):Observation {
  const stage=attacks[6]!;
  const variants=words('Rune_Sword Dragon_Sword Dragon_Claw Ancient_Claw Sunset_Rapier War_Axe Warberd Ancient_2H_Sword Ultima_Godsword');
  const rows=variants.map(w=>{const v=fight(c,stage,'HolyArcher',{level:w==='Ultima_Godsword'?90:w==='War_Axe'?65:70,gear:[...stage.gear.filter(x=>x!=='Dragon_Claw'),w],melee:w==='Ancient_2H_Sword'?'Strength':'Attack'});return `${w}: ${v.fight?outcome(v.fight,w==='Ancient_2H_Sword'?'Strength':'Attack'):v.reason}; ${v.missing.join(', ')}`});
  return {result:rows.join(' | '),planner:describePlanner(c,'Attack'),comparison:'2H replaces shield, so printed kit conflicts are material. Kill rates do not include weapon acquisition. War Axe and Ultima use their own minimum levels.',issue:'evidence',reason:'No setup should be treated as exact if a conflicting shield or unavailable weapon is reported.'};
}
function rangedStyles(c:Context):Observation {
  const styles=c.catalog.attackStyles?.filter(x=>x.attackType==='ranged').map(x=>`${x.name}: ${x.modifiers.map(m=>`${m.modifierId}=${m.value}`).join(', ')}`).join(' | ');
  const v=fight(c,ranged[2]!,'BanditTrainee');
  return {result:`Captured styles ${styles}; component result ${v.fight?outcome(v.fight,'Ranged'):v.reason}`,planner:describePlanner(c,'Ranged'),comparison:'The component always applies Rapid −400 ms. It does not select Accurate or Longrange and cannot reproduce the cutoff or split XP.',issue:'coverage',reason:'No stance selector in the current component.'};
}
function ammoObservation(c:Context):Observation {
  const s=ranged[6]!;
  const candidates:[string,string[]][]=[
    ['Dragon Crossbow + Emerald',s.gear],
    ['Slayer Crossbow + Emerald',[...s.gear.filter(x=>x!=='Dragon_Crossbow'),'Slayer_Crossbow']],
    ['Ice bow + Ice arrows',[...s.gear.filter(x=>!['Dragon_Crossbow','Emerald_Bolts','Red_Dhide_Shield'].includes(x)),'Ice_Shortbow','Ice_Arrows']],
    ['Ice bow + Rune arrows',[...s.gear.filter(x=>!['Dragon_Crossbow','Emerald_Bolts','Red_Dhide_Shield'].includes(x)),'Ice_Shortbow','Rune_Arrows']],
    ['Dragon knives + gloves',[...s.gear.filter(x=>!['Dragon_Crossbow','Emerald_Bolts','Red_Dhide_Vambraces_U'].includes(x)),'Dragon_Throwing_Knife','Throwing_Power_Gloves']],
  ];
  return {result:candidates.flatMap(([label,gear])=>[false,true].map(task=>{const v=fight(c,s,'DarkWizard',{gear,task});return `${label}, task=${task}: ${v.fight?outcome(v.fight,'Ranged'):v.reason}; ${v.missing.join(', ')}`})).join(' | '),planner:describePlanner(c,'Ranged'),comparison:'Component reports aggregate ammunition through current methods; recurring replenishment, javelin sale opportunity and Slayer assignment are separate.',issue:'evidence',reason:'Not every optional ammunition alternative is stocked or exact; print missing kit rather than infer it.'};
}
function stormObservation(c:Context):Observation {
  return {result:ranged.slice(-2).map(s=>{const v=fight(c,s,'SeethingHornedElite');return `${s.suffix}: guide ${s.rows[0]![2]} XP/h; ${v.fight?outcome(v.fight,'Ranged'):v.reason}; ${v.missing.join(', ')||'all selected'}`}).join(' | '),planner:describePlanner(c,'Ranged'),comparison:'The same target, levels and optional gear absent. Direct stock supply is not acquisition; inspect actual safety and food before selecting.',issue:'evidence',reason:'Accuracy, max hit and special attack simulation remain model estimates.'};
}
function runeObservation(c:Context):Observation {
  const s=spells[8]!;
  const choices:[string,string[],string][]=[
    ['staff + standard runes',s.gear,'FireWave'],
    ['wand + Book of Eli',[...s.gear.filter(x=>x!=='Mystic_Fire_Staff'),'Magic_Wand_Elite','Book_of_Eli'],'FireWave'],
    ['Ancient Magick fixed hit',spells[10]!.gear,'SlicingWinds'],
  ];
  const out=choices.map(([label,gear,spell])=>{const v=fight(c,s,'FierceDevil',{level:70,hp:64,gear,spell});return `${label}: ${v.fight?`${outcome(v.fight,'Magic')}, per cast ${JSON.stringify(v.fight.loadout.runesPerCast)}`:v.reason}; ${v.missing.join(', ')}`});
  return {result:`${out.join(' | ')} | ${selectedMethods(c,'Magic',m=>m.sourceId?.includes('FierceDevil')??false)}`,planner:describePlanner(c,'Magic'),comparison:'The selected spell recipe may use standard rather than combination runes. Equal-rate aggregate runes are not interchangeable.',issue:'coverage',reason:'No explicit Defensive Magic, selected curse or alternative rune recipe is selectable here.'};
}
function mageGearObservation(c:Context):Observation {
  const base=sourcesObservation(c,'Sand_Treaders Shaman_Ring Natures_Blessing_Ring Nature_Rune Gloves_of_Silence Enchanted_Cape Amulet_of_Magic Elite_Amulet_of_Magic');
  const v=fight(c,spells[6]!,'TurkulRiders',{hp:30,level:50,gear:[...spells[6]!.gear.filter(i=>!i.includes('_Hat')),'Desert_Hat']});
  return {...base,result:`${base.result} | Turkul Riders HP30: ${v.fight?outcome(v.fight,'Magic'):v.reason}; ${v.missing.join(', ')}`,comparison:'Cartography (9,13) source not in Base Game item routing. Slayer 50 and Desert Hat are explicit.'};
}
function ancientObservation(c:Context):Observation {
  const a=spells[10]!;
  const variants:[string,string[],string][]=[
    ['Wind Surge', [...a.gear.filter(x=>x!=='Mystic_Air_Staff'),'Magic_Wand_Elite'],'WindSurge'],
    ['Slicing Winds',a.gear,'SlicingWinds'],
    ['Icicle Volley',[...a.gear.filter(x=>x!=='Mystic_Air_Staff'),'Mystic_Water_Staff'],'IcicleVolley'],
    ['Slicing Winds, Water robes',[...a.gear.filter(x=>!x.startsWith('Air_Expert_')),...robes('Water_Expert')],'SlicingWinds'],
  ];
  return {result:variants.map(([label,gear,spell])=>{const v=fight(c,a,'VenomousSnake',{level:74,hp:67,gear,spell});return `${label}: ${v.fight?outcome(v.fight,'Magic'):v.reason}; ${v.missing.join(', ')||'eligible'}`}).join(' | '),planner:describePlanner(c,'Magic'),comparison:`Volcanic clears ${c.snapshot.dungeons['melvorD:Volcanic_Cave']?.completions??0}; direct 99/100 gate compares the same 74/67 stats.`,issue:'evidence',reason:'No inferred 100-clear acquisition or complete changing-level route.'};
}
function prayerSwapObservation(c:Context,stem:string):Observation {
  const spec=stem===attack?{s:attacks[8]!,target:'FuriousHornedElite',tests:[[94,['Chivalry','Piety']],[95,['Battleheart','Piety']]] as const}
    :stem===rangeGuide?{s:ranged[8]!,target:'SeethingHornedElite',tests:[[86,['Sharp_Vision','Eagle_Eye']],[87,['Sharp_Vision','Rigour']],[94,['Sharp_Vision','Rigour']],[95,['Battleheart','Rigour']]] as const}
    :{s:spells[12]!,target:'VenomousSnake',tests:[[90,['Mystic_Might','Mystic_Mastery']],[91,['Augury','Mystic_Mastery']],[94,['Augury','Mystic_Mastery']],[95,['Augury','Battleheart']]] as const};
  return {result:spec.tests.map(([level,prayers])=>{const v=fight(c,spec.s,spec.target,{level,prayers:[...prayers]});return `level ${level}, ${prayers.join('+')}: ${v.fight?outcome(v.fight,spec.s.skill):v.reason}; ${v.missing.join(', ')}`}).join(' | '),planner:describePlanner(c,spec.s.skill),comparison:'All combat skills vary with the override, not only Prayer; these are adjacent threshold observations, not an isolated prayer causal estimate.',issue:'evidence',reason:'Level-specific skill stats also change; selected spell and equipment eligibility are reported.'};
}
function prayerObservation(c:Context):Observation {
  const s=attacks[8]!, prayers=[['Ultimate_Strength'],['Chivalry'],['Piety'],[]];
  const rows=prayers.flatMap(p=>words('Bandit HolyArcher FuriousHornedElite').map(monster=>{
    const base=fight(c,s,monster,{level:85,prayers:p});
    const discounted=fight(c,s,monster,{level:85,prayers:p,mods:{...emptySimModifiers(),prayerPointCostPct:-50}});
    return `${p.join('+')||'none'} / ${monster}: ${base.fight?outcome(base.fight,'Prayer'):base.reason}; 50%-cost ${discounted.fight?outcome(discounted.fight,'Prayer'):discounted.reason}; ${base.missing.join(', ')}`;
  }));
  return {result:rows.join(' | '),planner:describePlanner(c,'Prayer'),comparison:'Only supported prayers and the same direct kit; no simulated death or set change. Compare Prayer XP and PP rates separately.',issue:'evidence',reason:'Guide formula and direct-hit filtering should be checked against the independently pinned v1.3.1 Prayer mechanics.'};
}
function pointsObservation(c:Context):Observation {
  const results=Object.entries(prayerItems).map(([name,pp])=>{
    const item=Object.values(c.snapshot.items).find(i=>i.id.split(':')[1]===name);
    if (!item) return `${name} ${pp} PP/item: not in base catalog`;
    const producers=c.methods.producing(item.id);
    const sources = producers.map(m => {
      const count = m.outputs[item.id] ?? 0;
      return m.hours === 0
        ? `${m.name} ${count} items/batch; instant conversion, throughput depends on supplying ${JSON.stringify(m.inputs)}`
        : `${m.name} ${(count / m.hours).toFixed(0)} items/h before supply`;
    });
    return `${name} ${pp} PP/item: stock ${item.bankQty}, producers ${producers.length}, ${sources.join(', ') || 'none'}`;
  });
  const combat=selectedMethods(c,'Prayer',m=>m.id.startsWith('combat:'));
  return {result:`${results.join(' | ')} | prayer-consuming methods: ${combat}`,planner:describePlanner(c,'Prayer'),comparison:'PP per item comes from guide table. Current combat supply mapping recognizes Bones, Big Bones, Dragon Bones, Magic Bones and Holy Dust; urns and Ash are not silently valued as renewable PP.',issue:'coverage',reason:'No direct bury/Offering conversion route is priced for unrecognized point items.'};
}
