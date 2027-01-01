import {
  buildVirtualCombatLoadout, evaluateDetailedMonsterFight,
  type CombatStyle, type DetailedMonsterFightResult, type MeleeSubStyle, type OwnedCombatSupplies, type VirtualCombatLoadout,
} from '../../../estimator-core/src/combat-sim.ts';
import { finishSupplySearch } from '../../../estimator-core/src/current-methods.ts';
import { emptySimModifiers } from '../../../estimator-core/src/mastery-sim.ts';
import { evaluateStrongholdClearWithLoadout } from '../../../estimator-core/src/pets-sim.ts';
import { computeCouponCollectorOpens, computeSkillPetExpectation } from '../../../estimator-core/src/rates.ts';
import type { CombatEquipmentItemSnapshot } from '../../../estimator-core/src/types.ts';
import { petEstimate } from './measure.ts';
import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';
import { startingXp } from './scenarios.ts';

const claw = 'ancient-claw-guide';
const fez = 'fury-of-the-elemental-zodiacs-guide';
const gold = 'golden-golbin';
const pets = 'pets-guide';
const dark = 'dark-waters-guide';
const waste = 'unhallowed-wasteland-guide';
const combat = { base: 'combat' } satisfies State;
const economy = { base: 'economy' } satisfies State;
const magicBreakpoints = [71, 72, 92, 93].map(level => ({
  label: `Magic ${level} at combat checkpoint`,
  state: {
    base: 'combat' as const,
    changes: `Set Magic XP one point above the level ${level} threshold; all other combat-checkpoint state is unchanged.`,
    prepare(save) {
      const skill = save.skills['melvorD:Magic'];
      if (!skill) throw new Error('Magic skill missing from combat checkpoint');
      skill.xp = startingXp(level);
    },
    verify(snapshot) {
      if (snapshot.skills['melvorD:Magic']?.level !== level) throw new Error(`Magic ${level} did not survive reconstruction`);
    },
  } satisfies State,
}));
const mechanics = 'combat-and-drops-mechanics.md';
const petEvidence = 'skill-and-mastery-formulas.md';
const fightCode = 'combat-sim.ts: buildVirtualCombatLoadout → evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods';
const petCode = 'pets-sim.ts: simulateCombatPets / createPetFarmJob';
const itemCode = 'items-sim.ts: estimateItemsAndEconomy; current-methods.ts: producing / solve';
const bench = 'Conditional forced selector: only named catalog candidates, not purchases or the timed recommendation. Uses actual reconstructed combat levels, HP, mode and other saved passives, not the source’s stated levels unless already met. Rates are fighting only, before resupply. Unselected slots, spells, buffs and prerequisites limit comparison.';
const styles = ['melee', 'ranged', 'magic'] as const;
const zodiac = 'Fury of the Elemental Zodiacs';
const staff = 'Cloudburst Staff';
const wand = 'Magic Wand (Elite)';
const shield = 'Earth Layered Shield';
const vortex = 'Engulfing Vortex Longbow';
const crossbow = 'Ancient Crossbow';
const eliteMagic = 'Elite Amulet of Magic';
const hunter = 'Monster Hunter Scroll';
const master = 'Master';
const elite = 'Elite';
const ugr = 'Ultima Godsword';
const hunterRing = "Hunter's Ring";
const magicPair = ['Augury', 'Battleheart'];
const meleePair = ['Piety', 'Battleheart'];
const rangedPair = ['Rigour', 'Battleheart'];
const stonePair = ['Stone Skin', 'Battleheart'];
const fire = 'Fire Imbued Wand';
const superior = 'Superior';
const undead = 'Undead';
const gods = 'Gods';
const dragons = 'Dragon';
const magic = 'Magic';
const water = 'Water Surge';
const spellBlade = 'Slicing Winds';
const powerful = 'Magic Wand (Powerful)';
const amulet = 'Lesser Summoning Amulet';
const crown = 'Elder Crown';
const rapier = 'Sunset Rapier';
const clawWeapons = [rapier, 'Ancient Claw', 'Infernal Claw', 'Tidal Edge', ugr];
const rangedWeapons = [crossbow, 'Shockwave', 'Stormsnap', vortex];
const unmodeledPair = 'The owned-supply evaluator accepts one familiar, not a chosen pair. No cross-slot synergy, arbitrary POI, course or extra potion is assumed from prose.';
const itemGoals = 'Items: source and residual time; Monsters: target style and kills; Combat: owned and milestone loadouts';
const petGoals = 'Pets: average completion time versus quickest current active farm; Combat: upkeep';

interface Kit {
  style: CombatStyle;
  gear: string[];
  prayers: string[];
  spell?: string;
  curse?: string;
  aurora?: string;
  stance?: MeleeSubStyle;
  level?: number;
  prayer?: number;
  hp?: number;
  eat?: number;
  task?: boolean;
  potion?: 'DR' | 'Luck';
  boosts?: string[];
  familiar?: 'Minotaur' | 'Centaur' | 'Witch';
  label?: string;
  guide?: number;
  food?: number;
  runes?: number;
  foodHourly?: boolean;
}
interface Farm {
  title: string;
  slug: string;
  claim: string;
  kits: Kit[];
  target: string;
  fragment?: string;
  unit?: 'hours' | 'kills' | 'fragments';
  blocker?: string;
}
interface Stronghold {
  stem: string;
  family: string;
  id: string;
  dungeon: string;
  level: number;
  clears: number;
  pet: string;
  spells: [number, number, number][];
  melee: [number, number][];
  ranged: [number, number][];
  surge: [number, number];
  late: [number, number, number, number, number];
}
const holds: Stronghold[] = [
  { stem: 'stronghold-of-the-undead-guide', family: undead, id: 'melvorF:StrongholdOfTheUndead', dungeon: 'melvorD:Undead_Graveyard', level: 10, clears: 25, pet: 'Hades',
    spells: [[9.45, 0, 12700], [10.25, 3, 24500]], melee: [[8.40, 0], [8.81, 0], [8.85, 0], [8.95, 0]], ranged: [[8.05, 545], [8.30, 460], [7.70, 795], [9.60, 270]], surge: [0.35, 5500], late: [38.50, 100800, 21.63, 36.87, 720] },
  { stem: 'stronghold-of-magic-guide', family: magic, id: 'melvorF:StrongholdOfMagic', dungeon: 'melvorD:Hall_of_Wizards', level: 45, clears: 50, pet: 'Caleb',
    spells: [[8.00, 118, 26000], [6.55, 155, 34000]], melee: [[4.85, 395], [5.25, 505], [5.45, 475], [6.15, 395], [6.45, 290]], ranged: [[6.95, 560], [7.40, 550], [7.10, 555], [9.45, 540]], surge: [0.25, 12000], late: [39.95, 118000, 36.33, 39.53, 3014] },
  { stem: 'stronghold-of-dragons-guide', family: dragons, id: 'melvorF:StrongholdOfDragons', dungeon: 'melvorF:Infernal_Stronghold', level: 85, clears: 100, pet: 'Cindar',
    spells: [[3.84, 1720, 42000], [2.25, 1650, 47000]], melee: [[1.35, 2350], [1.45, 2275], [1.55, 2245], [2.20, 1960], [2.95, 1160]], ranged: [[2.00, 2120], [2.55, 1815], [2.05, 2260], [4.25, 1585]], surge: [0.1, 15000], late: [34.20, 160000, 28.26, 28.55, 6165] },
  { stem: 'stronghold-of-the-gods-guide', family: gods, id: 'melvorF:StrongholdOfTheGods', dungeon: 'melvorF:Into_the_Mist', level: 95, clears: 5, pet: 'Maxwell',
    spells: [[4.05, 710, 42000]], melee: [[2.20, 680], [3.45, 395]], ranged: [[1.95, 605], [2.75, 455], [2.05, 635], [4.70, 285]], surge: [0.1, 15000], late: [43, 218000, 26.10, 30.15, 8900] },
];

interface Component {
  name: string;
  sources: [string, number, number, string?][];
  atlas?: string;
  caveat?: string;
}
const components: Component[] = [
  { name: 'Strength', sources: [['Mummy', 2121, 9.43], ['MoistMonster', 17544, 1.14]], atlas: '122 Small Lockboxes at 29.85%, ~493 Castle Ruins excavations' },
  { name: 'Ranged', sources: [['Bandit', 13158, 1.52], ['Spider_Forest', 21978, 0.91]], atlas: 'Poison Bloater ~340 at 29.41% (3,500 HP + 1,750 Barrier), or 488 boxes at 7.463% / 1,971 excavations' },
  { name: 'Magic', sources: [['MasterWizard', 6006, 3.33]], atlas: 'Cult Member / Illusive Roots: 19.23% each, ~520 / 347 kills (3.04M / 2.98M damage vs 3.60M); unexplained quantity difference' },
  { name: 'Accuracy', sources: [['BountyHunter', 461, 43.38], ['SweatyMonster', 17544, 1.14]], atlas: '82 boxes at 44.78% / 329 excavations', caveat: '3.15M vs 4.91M guide damage.' },
  { name: 'Defence', sources: [['BountyHunter', 461, 43.38], ['PurpleGooMonster', 5797, 3.45], ['WetMonster', 17544, 1.14], ['Undead_Graveyard', 1053, 0.19]], atlas: '244 boxes at 14.93% / 986 excavations', caveat: '3.15M / 3.13M / 5.26M / 6.52M damage; graveyard odds and clears do not reconcile for singles.' },
  { name: 'Glory', sources: [['ScatteredGooMonster', 10000, 2], ['BountyHunter', 1843, 10.85], ['RuneKnight', 32258, 0.62]], atlas: '2,437 boxes at 1.493% / 9,853 excavations', caveat: 'Guide damage favors Goo, 7.60M vs 12.58M / 27.16M.' },
  { name: 'Fury', sources: [['Volcanic_Cave', 901, 1.11], ['SeethingHornedElite', 6250, 0.16], ['Leech', 319160, 0.0031, 'melvorD:Chest_of_Witwix']], caveat: '11.86M vs 13.16M vs 63.83M damage.' },
  { name: 'Torture', sources: [['FierceDevil', 10000, 0.10], ['Deep_Sea_Ship', 2564, 0.39]], caveat: '8.63M vs 22.82M damage: fewer clears need not save time.' },
];

/** Keep the source's own units and historical alternatives attached to the comparison. */
function entry(stem: string, slug: string, section: string, claim: string, variants: Variant[], options: Partial<Pick<Claim, 'assumptions' | 'output' | 'code' | 'phases' | 'blocker' | 'evidence'>> = {}): Claim {
  return { id: `${stem}:${slug}`, section, claim, variants, assumptions: bench, output: itemGoals, code: fightCode, evidence: mechanics, phases: ['methods'], ...options };
}
function variant(label: string, state: State, measure: Variant['measure']): Variant { return { label, state, measure }; }
function paired(measure: Variant['measure']): Variant[] {
  return [variant('Economy control', economy, measure), variant('Combat control', combat, measure)];
}
const petOptions = { output: petGoals, code: `${fightCode}; ${petCode}`, phases: ['methods', 'pets'], evidence: petEvidence } satisfies Partial<Claim>;
const kitGod = (name: string, parts = 'Helmet Platebody Platelegs Boots Gloves') => parts.split(' ').map(part => `${name} God ${part}`);
const slayer = (kind: CombatStyle, tier: string) => (kind === 'melee' ? ['Helmet', 'Platebody'] : kind === 'ranged' ? ['Cowl', 'Leather Body'] : ['Wizard Hat', 'Wizard Robes']).map(piece => `Slayer ${piece} (${tier})`);
const goldSet = (name: string, parts = 'Helmet Platebody Platelegs Boots Shield') => parts.split(' ').map(part => `(G) ${name} ${part}`);
const prep = (level: number, style: CombatStyle, gear: string[], prayers: string[], spell?: string): Kit => ({ level, style, gear, prayers, spell });
const pegMagic = [powerful, 'Miolite Shield', 'Fire Expert Wizard Bottoms', 'Fire Expert Wizard Boots', 'Paladin Gloves', 'Enchanted Cape', 'Amulet of Magic'];
const pegMelee = [rapier, ...goldSet('Dragon', 'Platelegs Boots Shield'), 'Paladin Gloves', 'Fire Cape'];
const sliced = [crown, 'Air Expert Wizard Robes', 'Air Expert Wizard Bottoms', 'Sand Treaders', 'Elementalist Gloves', 'Skull Cape', eliteMagic, hunter];
const winds = ['Mystic Might', 'Mystic Mastery'];
const clawFarms: Farm[] = [
  { title: 'Fire Wave Magic', slug: 'fire-wave', target: 'Pegasus', unit: 'hours', claim: 'At ~60, 20% DR, Fire Wave with Strong Slayer takes ~30 h for 100 vs ~33 h without; Academia Arcanum.', kits: [true, false].map(armour => ({ ...prep(60, 'magic', [...pegMagic, ...armour ? slayer('magic', 'Strong') : []], ['Mystic Lore', 'Mystic Might'], 'Fire Wave'), guide: armour ? 30 : 33, boosts: ['AcademiaArcanum'] })) },
  { title: 'Sunset Rapier Melee', slug: 'rapier', target: 'Pegasus', unit: 'hours', claim: 'At ~70, 28% DR, Strong Slayer ~24 h vs ~26 h without, Promotion or Glory, Dark Waters POI.', kits: ['Amulet of Promotion', 'Amulet of Glory'].flatMap(neck => [true, false].map(armour => ({ ...prep(70, 'melee', [...pegMelee, neck, ...armour ? slayer('melee', 'Strong') : []], ['Chivalry', 'Incredible Reflexes']), boosts: ['DarkWaters'], guide: armour ? 24 : 26 }))) },
  { title: 'Slicing Winds Magic', slug: 'slicing-winds', target: 'Pegasus', claim: 'Magic 72 minimum per guide; ~75, 17% DR. Magic 93 or boosts to reach 20,000 accuracy. Staff 5.8/7.1 and wand 6.5/8 fragments/h without/with Dragon. Staff saves runes at a food cost; Book of Eli saves little time for more runes.',
    kits: [['Mystic Air Staff'], [powerful, 'Miolite Shield'], [powerful, 'Book of Eli']].map((weapon, i) => ({ ...prep(72, 'magic', [...weapon, ...sliced], winds, spellBlade), boosts: ['AcademiaArcanum'], aurora: 'Surge II', guide: [5.8, 6.5][i] })), blocker: 'No Dragon-only supplied preset or custom Astrology/Agility profile in the combat selector. Compare attainable accuracy, costs and observed hits, not a guarantee at equality.' },
  { title: 'Glacia Magic', slug: 'glacia', target: 'Pegasus', unit: 'hours', claim: 'After Air via Rapier, ~85, 46% DR: Cloudburst/Glacia ~5.5 h. Dragon + Witch reported +1 kill/h and −20 min; unclear baseline.', kits: [false, true].map(enabled => ({ ...prep(85, 'magic', [staff, ...kitGod('Glacia'), 'Infernal Cape', eliteMagic, 'Magic Hinder Scroll'], winds, water), boosts: ['AcademiaArcanum'], aurora: 'Surge II', curse: 'Anguish III', familiar: enabled ? 'Witch' : undefined, guide: 5.5 })), blocker: 'No paired Dragon + Witch in the supplied selector; isolate Witch alone. No prescribed Rapier-first dungeon-to-gear transition.' },
];
const darkFarms: Farm[] = [
  { title: 'Umbora: Tidal Edge via standard Magic', slug: 'umbora', target: 'Umbora', fragment: 'Tidal Edge', claim: 'Cloudburst with Master passive/Chapeau 5.09/5.03 fragments/h; Water Wave saves runes. Magicburn benchmarks with Chapeau: Ocean Song + Glacia 3.97, Powered Red Crystal 3.80, Fire Imbued Wand 2.92. Separate Scaled setups. HP levels with/without course 91/101 vs 79/89.', kits: umboraKits(), blocker: 'No arbitrary Ancient Magick alternative specified; use Slicing Winds as a conditional control. Combination rune substitutions, Trickery Mirror, Powered Red Crystal, Ring of Malice (m), Slayer Gem and full Witch + Dragon are not all combat candidates.' },
  { title: 'Ku-tul: Ocean Song via idle Ranged', slug: 'ku-tul', target: 'Kutul', fragment: 'Ocean Song', claim: 'At 970 HP 49/50% DR Shockwave 2.4/2.9 and Slayer’s Crossbow 1.85/2.3 fragments/h (Elite+FEZ / Master+Deadeye); Stormsnap 2.2 at 1,040 HP/47% DR. Test Scaled vs Dragonfire, weaker ammo and Stone Skin separately.', kits: kutulKits(), blocker: 'Stormsnap prayer swap contradicts the Rigour list. No priced gem choice, paired Dragon, Ranged Assistance or prescribed Jadestone supply chain in this forced comparison.' },
  { title: 'Rokken: Shockwave via Melee', slug: 'rokken', target: 'Rokken', fragment: 'Shockwave', claim: 'At 990 HP, 56% DR, survive the stun (+30%) or aim for ≤2.2 s. Ultima/Master 2.7; Tidal Elite/Master 1.9/2.3; Infernal 1.45/1.95 fragments/h. Molten Peak over Dark Waters; Wealth vs Blade Echoes.', kits: rokkenKits(), blocker: 'Rows name only one prayer, not the full pair. Compare Chivalry or Stone Skin beside Battleheart; no custom accuracy/strength potion, gem or two-familiar preset.' },
];
const petSetups: Farm[] = [
  { title: 'Melee — Legaran Wurm', slug: 'melee', target: 'LegaranWurm', unit: 'kills', claim: 'Keep the Wurm alive (zero kills); favor accuracy over damage with Water Sceptre, Pure Crystal Defender, Torment, Divine Precision + Chivalry, Melee Accuracy IV, Occultist + Minotaur, Dark Waters.', kits: (['Attack', 'Strength', 'Defence'] as const).map(stance => ({ style: 'melee', stance, gear: ['Water Sceptre', 'Pure Crystal Defender', 'Vorloran Protector Helmet', 'Slayer Platebody (Mythical)', 'Perfect Sight Legs', 'Heavy Boots', 'Bulky Gloves', 'Superior Attack Skillcape', 'Guardian Amulet', 'Tormented Ring', 'Accuracy Gem', 'Spiked Shell Ring', 'Melee Hinder Scroll'], prayers: ['Divine Precision', 'Chivalry'], boosts: ['DarkWaters'], guide: 0 })) },
  { title: 'Ranged — Cursed Lich', slug: 'ranged', target: 'CursedLich', unit: 'kills', claim: 'Longrange with Torrential Blast/Topaz, Divine Precision + Grace, Assistance IV, Occultist + Centaur, Dark Waters: ~1.3 kills/h.', kits: [{ style: 'ranged', gear: ['Torrential Blast Crossbow', 'Topaz Bolts', 'Leviathan Shield', 'Prats Hat', 'Bundled Protection Body', 'Perfect Sight Legs', 'Heavy Boots', 'Bulky Gloves', 'Cape of Prat', 'Guardian Amulet', 'Tormented Ring', 'Accuracy Gem', 'Spiked Shell Ring', 'Ranged Hinder Scroll'], prayers: ['Divine Precision', 'Grace'], boosts: ['DarkWaters'], guide: 1.3 }] },
  { title: 'Magic — Spiked Red Claw', slug: 'magic', target: 'SpikedRedClaw', unit: 'kills', claim: 'Defensive Wind Strike, no POI, zero kills. DR IV trades charges for 80 → 10 Static Jellyfish/h.', kits: [false, true].map(enabled => ({ style: 'magic', gear: ['Water Pulse Staff', 'Vorloran Protector Helmet', 'Vorloran Protector Platebody', 'Vorloran Protector Platelegs', 'Heavy Boots', 'Bulky Gloves', 'Skull Cape', 'Guardian Amulet', 'Spiked Shell Ring', 'Palladium Runestone Ring'], prayers: ['Stone Skin', 'Holy Aegis'], spell: 'Wind Strike', potion: enabled ? 'DR' : undefined, guide: 0 })) },
];

function umboraKits(): Kit[] {
  const result: Kit[] = [];
  for (const [weapon, armor, rate] of [[staff, 'Glacia', 5.09], ['Ocean Song', 'Glacia', 3.97], [fire, master, 2.92]] as const) {
    const body = armor === 'Glacia' ? kitGod('Glacia') : [...slayer('magic', master), ...kitGod('Glacia', 'Platelegs Boots Gloves')];
    result.push({ ...prep(99, 'magic', [weapon, ...weapon === staff ? [] : ['Magicburn Shield'], ...body,
      'Skull Cape', zodiac, 'Ring of Wealth', 'Magic Hinder Scroll'], magicPair, weapon === staff ? water : 'Fire Surge'),
      curse: 'Anguish III', aurora: 'Surge II', familiar: 'Witch', guide: rate });
  }
  return result;
}
function kutulKits(): Kit[] {
  return [elite, master].flatMap(tier => ['Shockwave', "Slayer's Crossbow", 'Stormsnap'].map(weapon => ({
    ...prep(99, 'ranged', [...slayer('ranged', tier), ...kitGod('Aeris', 'Platelegs Boots Gloves'),
      'Infernal Cape', tier === elite ? zodiac : 'Deadeye Amulet', weapon,
      weapon === 'Stormsnap' ? 'Ancient Arrows' : 'Jadestone Bolts', ...weapon === 'Stormsnap' ? [] : ['Scaled Shield']],
      rangedPair), hp: weapon === 'Stormsnap' ? 104 : 97, familiar: 'Centaur' as const,
    guide: weapon === 'Stormsnap' ? 2.2 : weapon === 'Shockwave' ? tier === elite ? 2.4 : 2.9 : tier === elite ? 1.85 : 2.3,
  })));
}
function rokkenKits(): Kit[] {
  return [master, elite].flatMap(tier => [ugr, 'Tidal Edge', 'Infernal Claw'].flatMap(weapon =>
    ['Stone Skin', 'Chivalry'].map(prayer => ({
      ...prep(99, 'melee', [weapon, ...weapon === ugr ? [] : [shield], ...slayer('melee', tier),
        ...kitGod('Terran', 'Platelegs Boots Gloves'), 'Infernal Cape', zodiac, 'Chapeau Noir', 'Ring of Wealth'],
        [prayer, 'Battleheart']), hp: 99, potion: 'Luck' as const, familiar: 'Minotaur' as const,
      guide: weapon === ugr && tier === master ? 2.7 : weapon === 'Tidal Edge' ? tier === elite ? 1.9 : 2.3
        : weapon === 'Infernal Claw' ? tier === elite ? 1.45 : 1.95 : undefined,
    }))));
}

function observed(ctx: Context, targets: readonly string[] = []): string {
  const plan = ctx.timed.plan;
  const rows = (plan.itemDemandRows ?? []).filter(row => targets.includes(row.itemId))
    .map(row => `${row.itemName}: ${row.source}, ${row.hours === undefined ? 'time unavailable' : `${row.hours.toFixed(2)} h average`}${row.notes ? ` (${row.notes})` : ''}`);
  const farm = plan.petFarms?.active;
  if (farm) rows.push(`${ctx.timed.phases.pets === 'complete' && !plan.petFarms?.searchStopped ? 'quickest active pet' : 'partial pet candidate, not a winner'}: ${farm.petName}, ${farm.method}, ${farm.expectedHours.toFixed(2)} h average`);
  else rows.push(ctx.timed.phases.pets === 'complete' && !plan.petFarms?.searchStopped
    ? 'No modeled active pet farm' : `pet search ${ctx.timed.phases.pets}${plan.petFarms?.searchStopped ? ', stopped' : ''}`);
  return rows.join('; ');
}

/** The transient candidate filter is a forced component comparison, not a change to the decoded state. */
function selected(ctx: Context, kit: Kit): { loadout?: VirtualCombatLoadout; reason?: string } {
  const snapshot = ctx.snapshot;
  const catalog = snapshot.combatCatalog;
  if (!catalog) return { reason: 'Combat catalog absent' };
  const all = Object.values(catalog.equipment);
  const items: CombatEquipmentItemSnapshot[] = [];
  const missing: string[] = [];
  for (const name of kit.gear) {
    const matches = all.filter(item => item.name === name || item.id === name);
    if (matches.length !== 1) missing.push(`${name}${matches.length > 1 ? ' (ambiguous)' : ''}`);
    else if (!items.some(item => item.id === matches[0]!.id)) items.push(matches[0]!);
  }
  if (missing.length) return { reason: `Uncaptured/ambiguous gear: ${missing.join(', ')}` };
  const prayers = catalog.prayers.filter(p => kit.prayers.includes(p.name) || kit.prayers.includes(p.id));
  if (prayers.length !== kit.prayers.length) return { reason: `Uncaptured prayer(s): ${kit.prayers.filter(n => !prayers.some(p => p.name === n || p.id === n)).join(', ')}` };
  const spell = kit.spell ? catalog.spells.find(s => s.name === kit.spell || s.id === kit.spell) : undefined;
  if (kit.spell && !spell) return { reason: `Uncaptured spell ${kit.spell}` };
  const curse = kit.curse ? catalog.curses?.find(s => s.name === kit.curse || s.id === kit.curse) : undefined;
  const aurora = kit.aurora ? catalog.auroras?.find(s => s.name === kit.aurora || s.id === kit.aurora) : undefined;
  if (kit.curse && !curse) return { reason: `Uncaptured curse ${kit.curse}` };
  if (kit.aurora && !aurora) return { reason: `Uncaptured aurora ${kit.aurora}` };
  const supplies: OwnedCombatSupplies = { usePrayer: prayers.length > 0 };
  if (kit.potion === 'DR') supplies.potion = { itemId: 'melvorF:Damage_Reduction_Potion_IV', resistancePct: 10 };
  if (kit.potion === 'Luck') supplies.potion = { itemId: 'melvorF:Diamond_Luck_Potion_IV', diamondLuck: true };
  const familiars = {
    Minotaur: { itemId: 'melvorF:Summoning_Familiar_Minotaur', level: 25, maxHit: 7.8, accuracyPct: 3, maxHitPct: 3 },
    Centaur: { itemId: 'melvorF:Summoning_Familiar_Centaur', level: 35, maxHit: 9.7, accuracyPct: 3, maxHitPct: 3 },
    Witch: { itemId: 'melvorF:Summoning_Familiar_Witch', level: 45, maxHit: 11.6, accuracyPct: 3, maxHitPct: 3 },
  };
  if (kit.familiar) supplies.familiar = familiars[kit.familiar];
  const forced = { ...snapshot, combatCatalog: { ...catalog,
    equipment: Object.fromEntries(items.map(item => [item.id, item])), ownedEquipmentIds: items.map(item => item.id),
    spells: spell ? [spell] : [], prayers, curses: curse ? [curse] : [], auroras: aurora ? [aurora] : [] } };
  const loadout = buildVirtualCombatLoadout({ snapshot: forced, style: kit.style, mods: emptySimModifiers(),
    progressionMode: 'owned', meleeSubStyle: kit.stance, isSlayerTask: kit.task, ownedSupplies: supplies });
  const equipped = new Set(Object.values(loadout.slots).map(item => item.id));
  const omitted = items.filter(item => !equipped.has(item.id));
  if (omitted.length) return { reason: `Selector omitted ${omitted.map(item => item.name).join(', ')} (requirements/slot conflicts); actual ${Object.values(loadout.slots).map(item => item.name).join(', ')}` };
  if (spell && loadout.spell?.id !== spell.id) return { reason: `Selector did not use ${spell.name}; check skill/dungeon requirements` };
  if (prayers.some(p => !loadout.prayers.some(q => q.id === p.id))) return { reason: 'Selector did not activate both requested prayers' };
  return { loadout };
}

function access(ctx: Context, id: string): string[] {
  const s = ctx.snapshot, m = s.monsters[id];
  if (!m) return ['target absent'];
  const reasons: string[] = [];
  if ((s.skills['melvorD:Slayer']?.level ?? 1) < m.slayerLevelReq) reasons.push(`Slayer ${m.slayerLevelReq}`);
  if (m.slayerAreaRequiresDungeonId && !(s.dungeons[m.slayerAreaRequiresDungeonId]?.completions)) reasons.push(`clear ${m.slayerAreaRequiresDungeonId}`);
  if (m.slayerAreaRequiresShopId && !s.shopPurchasedIds?.includes(m.slayerAreaRequiresShopId)) reasons.push(`purchase ${m.slayerAreaRequiresShopId}`);
  if (m.slayerAreaItemReq && !s.items[m.slayerAreaItemReq]?.bankQty && !s.items[m.slayerAreaItemReq]?.equipped && !s.combat.hasSlayerBypass)
    reasons.push(`equip ${m.slayerAreaItemReq} or Slayer bypass`);
  return reasons;
}
function formatFight(f: DetailedMonsterFightResult): string {
  const status = `eligibility ${f.eligibility}${f.safetyReason ? ` (${f.safetyReason})` : ''}`;
  if (f.eligibility !== 'idle') return `${status}; repeat-farm rate unavailable`;
  return `${f.style}, ${Object.values(f.loadout.slots).map(i => i.name).join(' / ')}; spell ${f.loadout.spell?.name ?? 'none'}; prayers ${f.loadout.prayers.map(p => p.name).join(' + ') || 'none'}; `
    + `${f.loadout.accuracy.toFixed(0)} accuracy, ${f.loadout.attackSpeedMs} ms, ${f.loadout.damageReductionPct.toFixed(1)}% DR; `
    + `${status}, peak ${f.enemyMaxHitAfterDr.toFixed(1)} vs Auto Eat ${f.autoEatThresholdHp.toFixed(1)} HP; `
    + `${(3600 / f.secondsPerKill).toFixed(2)} kills/h, ${f.foodHpPerHour.toFixed(1)} food HP/h, ${f.prayerPointsPerHour.toFixed(1)} prayer points/h, ${f.runesPerHour.toFixed(1)} runes/h`;
}
function fightProbe(ctx: Context, spec: Farm): Observation {
  const monster = Object.values(ctx.snapshot.monsters).find(m => m.id.endsWith(`:${spec.target}`));
  if (!monster) return { result: `No ${spec.target} monster in frozen Base Game catalog.`, planner: observed(ctx), issue: 'coverage',
    reason: 'The pinned snapshot omits expansion monsters and cannot establish access, damage, rewards or safety.' };
  const item = spec.fragment ? `${spec.fragment} Fragment` : spec.target === 'Pegasus' ? 'Ancient Claw Fragment' : undefined;
  const sourceItem = Object.values(ctx.snapshot.items).find(i => i.name === item);
  const source = sourceItem?.sources.find(s => s.kind === 'monster' && s.sourceId === monster.id);
  const doubling = 1 + Math.max(0, Math.min(100, ctx.snapshot.globalModifiers.combatLootDoublingPct)) / 100;
  const out: string[] = [];
  for (const kit of spec.kits) {
    const pick = selected(ctx, kit);
    const heading = `${kit.gear.slice(0, 3).join('+')} [saved level/HP; guide level ${kit.level ?? 'unstated'}, HP level ${kit.hp ?? kit.level ?? 'unstated'}${kit.stance ? `, ${kit.stance}` : ''}${kit.potion ? `, ${kit.potion}` : ''}${kit.familiar ? `, ${kit.familiar} only` : ''}]`;
    if (!pick.loadout) { out.push(`${heading}: ${pick.reason}`); continue; }
    if (kit.familiar || spec.blocker) { out.push(`${heading}: full guide setup unresolved; paired familiar or named effects are not reproduced, so safety and farming rate are unavailable.`); continue; }
    const fight = evaluateDetailedMonsterFight({ snapshot: ctx.snapshot, monster, loadout: pick.loadout,
      mods: emptySimModifiers(), allowManualClears: true, onSlayerTask: kit.task });
    if (fight.eligibility !== 'idle') { out.push(`${heading}: ${formatFight(fight)}`); continue; }
    if (![fight.secondsPerKill, fight.foodHpPerHour, fight.runesPerHour].every(Number.isFinite) || !(fight.secondsPerKill > 0))
      throw new Error(`${spec.slug}: nonfinite fight for ${heading}`);
    const kills = 3600 / fight.secondsPerKill;
    const rate = source && kills * source.probability * source.quantity * doubling;
    const drop = rate ? `; ${rate.toFixed(3)} expected fragments/h at saved ${((doubling - 1) * 100).toFixed(1)}% loot doubling; 100/mean ${(100 / rate).toFixed(2)} h, not a guarantee`
      : item ? '; no positive captured fragment rate for this source' : '';
    const unit = spec.unit === 'hours' ? 'h for 100' : spec.unit === 'kills' ? 'kills/h' : 'fragments/h';
    const measured = spec.unit === 'kills' ? kills : rate && spec.unit === 'hours' ? 100 / rate : rate;
    const guide = kit.guide === undefined ? '' : `; guide ${kit.guide} ${unit}` +
      (measured ? `, conditional model minus guide ${(measured - kit.guide).toFixed(2)} ${unit}` : '');
    const threshold = spec.slug === 'slicing-winds' ? `; model accuracy >20,000: ${fight.loadout.accuracy > 20000}` : '';
    const owned = new Set(ctx.snapshot.combatCatalog?.ownedEquipmentIds ?? []);
    const absent = Object.values(pick.loadout.slots).filter(item => !owned.has(item.id)).map(item => item.name);
    const familiarStock = kit.familiar ? `; ${kit.familiar} tablets saved ${ctx.snapshot.items[`melvorF:Summoning_Familiar_${kit.familiar}`]?.bankQty ?? 0}` : '';
    const potionId = kit.potion === 'DR' ? 'melvorF:Damage_Reduction_Potion_IV' : kit.potion === 'Luck' ? 'melvorF:Diamond_Luck_Potion_IV' : undefined;
    const potionStock = potionId ? `; ${potionId} saved ${ctx.snapshot.items[potionId]?.bankQty ?? 0}` : '';
    out.push(`${heading}: ${formatFight(fight)}${drop}${guide}${threshold}; unowned selected gear ${absent.join(', ') || 'none'}${familiarStock}${potionStock}`);
  }
  return { result: out.join('\n'), planner: observed(ctx, sourceItem ? [sourceItem.id] : []),
    comparison: `Actual captured access: ${access(ctx, monster.id).join(', ') || 'Slayer gates satisfied'}. Rates do not establish ownership or supply. ${spec.blocker ?? ''} ${unmodeledPair} Named POIs not applied: ${[...new Set(spec.kits.flatMap(k => k.boosts ?? []))].join(', ') || 'none'}.`,
    issue: 'coverage', reason: 'Forced selector probes are conditional and cannot reproduce every guide buff or prove idle safety.' };
}

function sourceProbe(ctx: Context, component: Component): Observation {
  const item = Object.values(ctx.snapshot.items).find(i => i.name === `Amulet of ${component.name}`);
  if (!item) return { result: 'Amulet not captured.', planner: observed(ctx), issue: 'coverage', reason: 'Missing catalog item.' };
  const amount = ['Fury', 'Torture'].includes(component.name) ? 10 : 200;
  const lines: string[] = [];
  for (const [suffix, expected, pct, container] of component.sources) {
    const source = item.sources.find(s => s.sourceId.endsWith(`:${suffix}`));
    const dungeon = Object.values(ctx.snapshot.dungeons).find(d => d.id.endsWith(`:${suffix}`));
    const box = container ?? (dungeon ? dungeon.rewardChestId : undefined);
    const drop = box ? item.sources.find(s => s.kind === 'chest' && s.sourceId === box) : source;
    const sourceId = dungeon?.id ?? source?.sourceId ?? Object.values(ctx.snapshot.monsters).find(m => m.id.endsWith(`:${suffix}`))?.id;
    const methods = ctx.methods.candidates.filter(m => m.sourceId === sourceId && (m.sourceKind === 'monster' || m.sourceKind === 'dungeon') && m.hours > 0);
    const measured = methods.map(m => {
      const yieldQty = box ? (m.outputs[box] ?? 0) * (drop?.probability ?? 0) * (drop?.quantity ?? 1) : m.outputs[item.id] ?? 0;
      const perHour = yieldQty / m.hours;
      return `${m.name}: ${perHour.toFixed(4)} amulets/h, ${perHour > 0 ? (amount / perHour).toFixed(2) : 'unavailable'} gross fighting h; idleSafe=${m.idleSafe}, inputs ${JSON.stringify(m.inputs)}, setup ${m.setup.join('; ')}`;
    });
    lines.push(`${suffix}: guide ${expected} ${dungeon ? 'clears' : 'kills'} at ${pct}%; captured ${drop ? `${(drop.probability * 100).toFixed(4)}% × ${drop.quantity}` : 'no matching source'}; ${measured.length ? measured.join(' | ') : 'no current-save combat candidate'}`);
  }
  const direct = ctx.methods.producing(item.id).filter(m => m.hours > 0 && (m.outputs[item.id] ?? 0) > 0);
  const best = direct.map(m => ({ m, rate: m.outputs[item.id]! / m.hours })).sort((a, b) => b.rate - a.rate)[0];
  let funding = 'No direct method to resolve.';
  if (best) {
    const paths = finishSupplySearch(ctx.methods.solve(best.m, { discrete: true, manual: false, batches: Math.ceil(amount / best.m.outputs[item.id]!) }));
    funding = paths.length ? `Fastest gross direct candidate ${best.m.name}; one resolved supply-frontier path has ${paths[0]!.activeHours.toFixed(2)} active h + ${paths[0]!.passiveHours.toFixed(2)} passive h including inputs; neither the fastest funded path nor the global best farm is established.`
      : `Fastest gross direct candidate ${best.m.name} has no resolved idle supply route.`;
  }
  return { result: lines.join('\n'), planner: observed(ctx, [item.id]),
    comparison: `${funding} ${component.atlas ?? ''} ${component.caveat ?? ''} Guide proxy is damage, not elapsed time; 200/10 divided by expected rate is a mean approximation, not a guarantee. Castle Ruins and Barrier enemies are outside the pinned Base Game catalog.`,
    issue: 'coverage', reason: 'Atlas one-offs, Barrier and excavations are not captured; opening yields, supply and access must be resolved separately.' };
}

function petObservation(ctx: Context): Observation {
  const pet = Object.values(ctx.snapshot.pets).find(p => p.id.endsWith(':GoldenGolbin'));
  const monster = Object.values(ctx.snapshot.monsters).find(m => m.id.endsWith(':Golbin'));
  if (!pet || !monster) return { result: 'Golden Golbin or Golbin missing from catalog.', planner: observed(ctx), issue: 'coverage', reason: 'Required static source missing.' };
  const need = Math.max(0, (pet.weight ?? 42069) - monster.killCount);
  const methods = ctx.methods.candidates.filter(m => m.sourceKind === 'monster' && m.sourceId === monster.id && m.hours > 0);
  const rows = methods.map(m => `${m.name}: ${m.hours.toFixed(5)} h/batch, ${m.idleSafe ? 'idle-safe' : 'manual'}, setup ${m.setup.join('; ')}, inputs ${JSON.stringify(m.inputs)}`);
  const baseline = ctx.timed.plan.petRows?.find(row => row.petId === pet.id);
  return { result: `Catalog threshold ${pet.weight}, saved Village kill counter ${monster.killCount}, remaining ${need}. ${rows.join(' | ') || 'No current-save Village method.'}`,
    planner: `${observed(ctx)}; Golden Golbin baseline ${petEstimate(baseline, 'active')}.`,
    comparison: 'Guide projects 1,000 kills/h and 42 h 4 min 8 s; this is not a universal rate. Raid Golbin credits and the additional Village kill after a Raid threshold are not reconstructed by the ordinary monster kill counter; do not infer completion from that counter alone. Modifiers listed for Full, TotH, AoD and ItA conflict in slots and may reduce DR/Auto Eat; no simultaneous build was specified.',
    issue: 'evidence', reason: 'Resolve Raid kills and the trigger using an authoritative raid-progress representation; retain the deterministic threshold separately from stochastic pet rolls.' };
}

function holdKits(h: Stronghold, kind: CombatStyle): Kit[] {
  if (kind === 'magic') return h.spells.map(([guide, food, runes], i) => ({
    ...prep(90, 'magic', [
      ...kitGod('Glacia', h.family === undead || h.family === magic ? 'Platebody Platelegs Gloves' : 'Helmet Platebody Platelegs Boots Gloves'),
      ...(h.family === undead ? ['Hunters Hat', 'Sand Treaders'] : h.family === magic ? [crown, 'Sand Treaders'] : []),
      ...(h.family !== magic ? [crown] : []), 'Skull Cape', eliteMagic, 'Warlock Ring',
      ...(i === 0 ? [staff] : [wand, 'Book of Eli']),
    ], magicPair, i === 0 ? water : 'Frostbite'),
    prayer: 95, familiar: 'Witch', curse: h.family === undead ? undefined : 'Anguish III', guide, food, runes,
  }));
  if (kind === 'melee') {
    const names = h.family === gods ? ['Tidal Edge', ugr] : clawWeapons.slice(0, h.melee.length);
    return names.map((weapon, i) => ({
      ...prep(90, 'melee', [weapon, ...weapon === ugr ? [] : ["Knight's Defender"],
        ...kitGod('Ragnar', h.family === undead || h.family === magic ? 'Platebody Platelegs Gloves' : 'Helmet Platebody Platelegs Boots Gloves'),
        ...(h.family === undead ? ['Hunters Hat', 'Sand Treaders', amulet] : h.family === magic ? [crown, 'Sand Treaders', 'Elite Amulet of Glory'] : ['Elite Amulet of Glory']),
        ...(h.family === magic ? [] : [crown]), 'Infernal Cape', 'Fighter Ring'], meleePair),
      prayer: 95, familiar: 'Minotaur', guide: h.melee[i]![0], food: h.melee[i]![1],
    }));
  }
  return rangedWeapons.map((weapon, i) => ({
    ...prep(90, 'ranged', [weapon, ...weapon === crossbow ? ['Scaled Shield'] : [],
      weapon === crossbow || weapon === 'Shockwave' ? 'Jadestone Bolts' : 'Ancient Arrows',
      'Prats Hat', ...kitGod('Aeris', h.family === magic ? 'Platebody Platelegs Boots Gloves' : 'Platebody Platelegs Gloves'),
      ...(h.family === magic ? [] : ['Sand Treaders']), 'Cape of Prat', 'Elite Amulet of Ranged', 'Deadeye Ring', crown], rangedPair),
    prayer: 95, familiar: h.family === undead || h.family === magic ? 'Centaur' : undefined,
    guide: h.ranged[i]![0], food: h.ranged[i]![1],
  }));
}

function strongholdProbe(ctx: Context, h: Stronghold, style: CombatStyle): Observation {
  const sh = ctx.snapshot.strongholds?.[h.id];
  if (!sh) return { result: `Missing ${h.id}.`, planner: observed(ctx), issue: 'coverage', reason: 'Stronghold not captured.' };
  const gate = [`Slayer ${ctx.snapshot.skills['melvorD:Slayer']?.level ?? 1}/${h.level}`,
    `${h.dungeon} ${ctx.snapshot.dungeons[h.dungeon]?.completions ?? 0}/${h.clears}`];
  const tiers = sh.tierRequiredItems;
  const owned = (ids: string[]) => ids.filter(id => (ctx.snapshot.items[id]?.bankQty ?? 0) > 0 || ctx.snapshot.items[id]?.equipped);
  if (tiers) gate.push(`Augmented gear ${owned(tiers.augmented).length}/${tiers.augmented.length}; Superior gear ${owned(tiers.superior).length}/${tiers.superior.length}`);
  const out: string[] = [];
  for (const kit of holdKits(h, style)) {
    const pick = selected(ctx, kit);
    if (!pick.loadout) { out.push(`${kit.gear[0]}: ${pick.reason}`); continue; }
    if (kit.familiar) { out.push(`${kit.gear[0]}: paired familiar setup unresolved; no safety or farming rate established.`); continue; }
    let standardSeconds = 0, food = 0, runes = 0, worst = 0, threshold = Infinity;
    const unavailable: string[] = [];
    for (const id of sh.monsterIds) {
      const monster = ctx.snapshot.monsters[id];
      if (!monster) { unavailable.push(`${id}: missing wave`); continue; }
      const fight = evaluateDetailedMonsterFight({ snapshot: ctx.snapshot, monster, loadout: pick.loadout,
        mods: emptySimModifiers(), allowManualClears: true });
      if (fight.eligibility !== 'idle') { unavailable.push(`${monster.name}: ${fight.eligibility}${fight.safetyReason ? ` (${fight.safetyReason})` : ''}`); continue; }
      standardSeconds += fight.secondsPerKill;
      food += fight.foodHpPerHour * fight.secondsPerKill / 3600;
      runes += fight.runesPerHour * fight.secondsPerKill / 3600;
      worst = Math.max(worst, fight.enemyMaxHitAfterDr); threshold = Math.min(threshold, fight.autoEatThresholdHp);
    }
    if (unavailable.length) { out.push(`${kit.gear[0]}: repeat-clear rate unavailable; ${unavailable.join('; ')}`); continue; }
    if (!(standardSeconds > 0) || ![standardSeconds, food, runes, worst, threshold].every(Number.isFinite))
      throw new Error(`${h.stem}: invalid Standard clear`);
    const sup = evaluateStrongholdClearWithLoadout({ snapshot: ctx.snapshot, strongholdId: h.id,
      mods: emptySimModifiers(), loadout: pick.loadout, allowManualClears: true });
    const superiorSafe = sup.fights.length > 0 && sup.fights.every(w => w.fight.eligibility === 'idle') && sup.allViable;
    const rate = 3600 / standardSeconds;
    const delta = kit.guide === undefined ? '' : ` (model minus guide ${(rate - kit.guide).toFixed(2)} clears/h)`;
    out.push(`${kit.gear[0]}: Standard component ${rate.toFixed(2)} clears/h vs guide ${kit.guide}${delta}, food ${(food * rate).toFixed(1)} HP/h vs guide ${kit.food} Lobster (source${h.family === magic || h.family === undead || h.family === gods || h.family === dragons ? ' gives no food denominator' : ''}), runes ${(runes * rate).toFixed(1)}/h vs guide ${kit.runes ?? 'not stated'}; component waves idle eligible, peak ${worst.toFixed(1)} / threshold ${threshold.toFixed(1)}; Superior ${superiorSafe && sup.seconds > 0 && Number.isFinite(sup.seconds) ? `${(3600 / sup.seconds).toFixed(2)} clears/h` : 'repeat-clear rate unavailable'}; actual gear ${Object.values(pick.loadout.slots).map(i => i.name).join(' / ')}`);
  }
  const name = `melvorF:${h.family}_Enhancement_Superior`;
  return { result: out.join('\n'), planner: observed(ctx, [name]),
    comparison: `Actual saved gates: ${gate.join('; ')}. Standard and Superior probes use one fixed selected loadout across waves; Superior evaluator defaults to at least 950 base HP before loadout modifiers and thus its safety field is not the current-save safety verdict. Augmented passives are not captured for direct tier comparison. Potion/familiar, Agility, Astrology and POI assumptions differ; the source's ${h.family === gods ? '99 HP and 99 maxed Astrology with Affliction warning' : 'Standard estimates and omitted pets/potions/Agility/Astrology'} are not recreated by this conditional comparison. ${unmodeledPair}`,
    issue: 'coverage', reason: 'Do not infer prerequisite provenance from augmentation ownership or treat conditional clear rates as accessible current advice.' };
}

function holdReward(ctx: Context, h: Stronghold): Observation {
  const sh = ctx.snapshot.strongholds?.[h.id];
  if (!sh?.tierRequiredItems) return { result: 'Tier requirements unavailable.', planner: observed(ctx), issue: 'coverage', reason: 'Catalog lacks tier requirements.' };
  const lists = [sh.tierRequiredItems.augmented, sh.tierRequiredItems.superior];
  const calculations = lists.map((ids, index) => {
    const unseen = ids.filter(id => !(ctx.snapshot.items[id]?.bankQty ?? 0) && !ctx.snapshot.items[id]?.equipped);
    const probs = unseen.map(id => ctx.snapshot.items[id]?.sources.find(s => s.kind === 'chest')?.probability ?? 0);
    if (probs.some(p => !(p > 0))) return `${index ? 'Augmented' : 'Standard'}: missing scroll weights for ${unseen.join(', ')}`;
    const coupon = computeCouponCollectorOpens(probs);
    return `${index ? 'Augmented' : 'Standard'} missing ${unseen.length}/${ids.length}, captured single-scroll probabilities ${probs.join(', ')}, average ${coupon.expectedOpens.toFixed(2)} opens`;
  });
  const pet = Object.values(ctx.snapshot.pets).find(p => p.name === h.pet);
  const petRow = ctx.timed.plan.petRows?.find(p => p.petId === pet?.id);
  return { result: `${calculations.join('; ')}. Superior ${h.pet}: 1/250 per clear; enhancement 1/100, separate rolls. Pet unlocked=${pet?.unlocked ?? 'unknown'}.`,
    planner: `${observed(ctx)}; ${h.pet} baseline ${petEstimate(petRow, 'wall')}`,
    comparison: `Entry gate: Slayer ${ctx.snapshot.skills['melvorD:Slayer']?.level ?? 1}/${h.level}; ${h.dungeon} ${ctx.snapshot.dungeons[h.dungeon]?.completions ?? 0}/${h.clears}. Tier coupons count expected openings, not dungeon times; shared clear rewards and doubling require separate modeling. Superior pet expectation is 250 clears only after access; not a guarantee. ${h.family === undead ? 'Undead bonuses and the +4%/turn accuracy stack do not establish farming throughput by themselves.' : ''}`,
    issue: 'coverage', reason: 'The current-save stronghold selector handles Superior only; Augmented passives and full progression have no equivalent direct selector.' };
}

const wasteFarms: Farm[] = [
  { title: 'Legaran Wurm — without Atlas of Discovery', slug: 'legaran-no-atlas', target: 'LegaranWurm',
    claim: 'Ultima Godsword, Master Slayer helm/body/passive, Ragnar pieces, FEZ, Whetstone, Minotaur + Dragon, Battleheart/Piety; retain 100% area negation.', kits: [{
      ...prep(99, 'melee', [ugr, ...slayer('melee', master), ...kitGod('Ragnar', 'Platelegs Boots Gloves'), zodiac, 'Whetstone', 'Slayer Skillcape', hunterRing], meleePair),
      familiar: 'Minotaur' }], blocker: 'The Master passive conflicts with already-equipped Master armour unless the third distinct item is specified; paired Dragon and the course cannot be reproduced.' },
  { title: 'Cursed Lich — without Atlas of Discovery', slug: 'lich-no-atlas', target: 'CursedLich',
    claim: 'Shockwave, Scaled Shield/Jadestone, Master Slayer cowl/body/passive, Aeris pieces, Deadeye, Hinder, Centaur + Dragon, Battleheart/Rigour; 100% negation.', kits: [{
      ...prep(99, 'ranged', ['Shockwave', 'Scaled Shield', 'Jadestone Bolts', ...slayer('ranged', master),
        ...kitGod('Aeris', 'Platelegs Boots Gloves'), 'Deadeye Amulet', 'Ranged Hinder Scroll', 'Slayer Skillcape', hunterRing], rangedPair),
      familiar: 'Centaur' }], blocker: 'Named Master passive, paired Dragon and course not reproduced.' },
  ...['SpikedRedClaw', 'GreaterSkeletalDragon'].map(target => ({
    title: `${target} — without Atlas of Discovery`, slug: `${target === 'SpikedRedClaw' ? 'claw' : 'dragon'}-no-atlas`, target,
    claim: 'Master Slayer, Glacia, FEZ and Witch + Dragon: Ocean Song or Elite Wand + Earth Layered Shield, Fire Surge/Augury; Cloudburst/Water Surge, Stone Skin and DR IV. Anguish III does not work on Greater Skeletal Dragon; Cloudburst there needs HP 103 + DR IV.',
    kits: ['Ocean Song', wand, staff].map(weapon => ({
      ...prep(99, 'magic', [weapon, ...weapon === staff ? [] : [shield], ...slayer('magic', master),
        ...kitGod('Glacia', 'Platelegs Boots Gloves'), zodiac, 'Magic Hinder Scroll', 'Slayer Skillcape', hunterRing],
        weapon === staff ? stonePair : magicPair, weapon === staff ? water : 'Fire Surge'),
      hp: target === 'GreaterSkeletalDragon' && weapon === staff ? 103 : 99,
      familiar: 'Witch' as const, potion: weapon === staff ? 'DR' as const : undefined,
      curse: target === 'GreaterSkeletalDragon' ? undefined : 'Anguish III', aurora: 'Surge II',
    })), blocker: 'Master Slayer passive, paired Dragon and course omitted; HP 103 is an override, not attainable in the capped base-game save.' })),
];

function skillPetProbe(ctx: Context, farm: Farm): Observation {
  const relevant = farm.target === 'LegaranWurm' ? ['Attack', 'Strength', 'Defence', 'Hitpoints', 'Prayer', 'Slayer']
    : farm.target === 'CursedLich' ? ['Ranged', 'Hitpoints', 'Prayer', 'Slayer'] : ['Magic', 'Defence', 'Hitpoints', 'Prayer', 'Slayer'];
  const lines: string[] = [];
  for (const skill of relevant) {
    const id = `melvorD:${skill}`;
    const pet = Object.values(ctx.snapshot.pets).find(p => p.sourceKind === 'skill' && p.skillId === id);
    const candidates = ctx.methods.forSkill(id).filter(m => m.skillPetRolls?.some(r => r.skillId === id) && m.hours > 0);
    const ranked = candidates.map(m => {
      const s = ctx.snapshot.skills[id];
      const chance = (m.skillPetRolls ?? []).filter(r => r.skillId === id).reduce((sum, roll) => sum + roll.rolls *
        computeSkillPetExpectation({ intervalMs: roll.intervalMs, virtualLevel: s?.virtualLevel ?? 1,
          petLocationChancePct: s?.petLocationChancePct ?? ctx.snapshot.globalModifiers.skillPetLocationChancePct ?? 0 }).probPerAction, 0);
      return { m, rate: chance / m.hours };
    }).filter(row => row.rate > 0).sort((a, b) => b.rate - a.rate);
    const best = ranked[0];
    lines.push(`${skill}: ${pet?.name ?? 'pet not captured'} ${pet?.unlocked ? 'unlocked' : 'not unlocked'}; ${best
      ? `${best.m.name}, ${best.rate.toExponential(4)} expected unlocks/h, ${(1 / best.rate).toFixed(2)} mean h before supply, ${best.m.idleSafe ? 'idle-safe' : 'manual'}, setup ${best.m.setup.join('; ')}` : 'no current method with eligible rolls'}`);
  }
  const forced = fightProbe(ctx, farm);
  return { result: `${forced.result}\n${lines.join('\n')}`, planner: observed(ctx),
    comparison: 'Skill pet rolls need damaging player hits; Monkey requires prayer-point consumption and Asura an active Slayer task. The guide seeks active time rather than kills; a zero-kill fight is not a normal per-kill farming method. Compare probabilities and time, not pet-drop guarantees. Mark tiers and two-familiar upkeep are separate.',
    issue: 'coverage', reason: `${forced.reason ?? ''} Current method rates are conditional on the actual recorded event counts; no stationary endless-fight or Mark objective is inferred.` };
}

function unmodeled(section: string, claim: string, reason: string, stem: string, slug: string): Claim {
  return entry(stem, slug, section, claim, [], { blocker: reason, output: 'Current Base Game completion model and saved equipment', code: 'game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: evaluateDetailedMonsterFight' });
}
function expansionArea(stem: string, cases: [string, string, string][]): Note {
  return { stem, claims: cases.map(([slug, section, claim]) => unmodeled(section, claim,
    'Pinned catalog contains only Base Game completion monsters, combat gear and spells. The named expansion target/loadout, its area effect, POI, tier enhancements, food and safety cannot be reconstructed; no guide rate or idle claim can be verified from an absent target.', stem, slug)) };
}
const noteHolds: Note[] = holds.map(h => {
  const early: Claim[] = h.family === undead ? [
    entry(h.stem, 'early-melee', 'Early Standard idle — melee',
      'Level 20 Mithril Auto Eat III 2.55 clears/h / ~275 Shrimp; level 30 Adamant Auto Eat II 3.25 / ~200; level 40 Rune Auto Eat I 4.05 / ~115. Slash, prayers and Occultist + Minotaur.', paired(ctx => strongholdEarly(ctx, h)), { blocker: unmodeledPair }),
  ] : h.family === magic ? [
    entry(h.stem, 'early-ranged', 'Early idle — Rapid Ranged from level 50',
      'Despite the 20–40 heading, stats 50+: Blue (U) / AE III 3.00 clears/h and 875 Lobster/h; Green 2.98/900; Red at 60 3.65/815; Black at 70 4.65/665. Superior HP 57 is setup-specific.', paired(ctx => strongholdEarly(ctx, h)), { blocker: unmodeledPair }),
  ] : [];
  const godsWarning: Claim[] = h.family === gods ? [
    unmodeled('God Gear idle — Affliction risk', '99 HP and max Astrology; source found 25% death chance with Frostbite; Sunset Rapier, Ancient and Infernal Claw not viable, and surviving sampled trials is no guarantee.',
      'The source’s full Astrology and Agility states are not supplied by the forced God Gear selector. Superior Affliction is separately evaluated only when the chosen loadout is available.', h.stem, 'affliction-risk'),
  ] : [];
  return { stem: h.stem, claims: [
    entry(h.stem, 'tier-rewards', 'Unlock and enhancement farming', `Standard and Augmented tiers unlock by collecting three scroll rewards; ${h.pet} and Superior enhancement drop only from Superior, 1/250 and 1/100 respectively.`, paired(ctx => holdReward(ctx, h)),
      { code: `${itemCode}; ${petCode}; rates.ts: computeCouponCollectorOpens`, output: `${itemGoals}; ${petGoals}`, phases: ['methods', 'pets'], blocker: 'No Augmented wave evaluator or chronological multi-tier planner.' }),
    ...early,
    ...styles.map(style => entry(h.stem, `god-${style}`, `God Gear idle — ${style}`, `${style} comparative God Gear setups, source clear rates, food and resources (Standard tier).`, paired(ctx => strongholdProbe(ctx, h, style)),
      { blocker: `${unmodeledPair} Combat levels and exact named slots must survive selection; actual access and gate history are reported separately.` })),
    ...godsWarning,
    ...(['magic', 'melee', 'ranged'] as const).map((style, i) => unmodeled(`Post Throne of the Herald idle — ${style}`,
      `Atlas + TotH ${style}, listed clears/h ${[h.late[0], h.late[2], h.late[3]][i]}; magic ${h.late[1]} runes/h, ranged ${h.late[4]} Divine Javelin/h, reported no food. Shared course cuts DR/Auto Eat and uses TotH spells, equipment and familiars.`,
      'Expansion loadout, spells, gear and unlocked pets are outside the Base Game combat catalog. No full state, correct supply, slots, maximum HP, safety or DPS reconstruction is available.', h.stem, `post-herald-${style}`)),
  ] };
});

function strongholdEarly(ctx: Context, h: Stronghold): Observation {
  const sh = ctx.snapshot.strongholds?.[h.id];
  if (!sh) return { result: 'Stronghold absent.', planner: observed(ctx), issue: 'coverage', reason: 'Missing catalog.' };
  const kits: Kit[] = h.family === undead
    ? [20, 30, 40].map((level, i) => ({ ...prep(level, 'melee', [`${['Mithril', 'Adamant', 'Rune'][i]} Scimitar`,
      ...goldSet(['Mithril', 'Adamant', 'Rune'][i]!), `${['Mithril', 'Adamant', 'Rune'][i]} Gloves`, amulet, 'Silver Ruby Ring'],
      ['Superhuman Strength', 'Improved Reflexes']), eat: [40, 30, 20][i], familiar: 'Minotaur', guide: [2.55, 3.25, 4.05][i] }))
    : [['(U) Blue', 50, 'Magic Longbow', 'Rune Arrows', 3], ['(U) Green', 50, 'Magic Longbow', 'Rune Arrows', 2.98],
       ['(U) Red', 60, 'Redwood Longbow', 'Dragon Arrows', 3.65], ['(U) Black', 70, 'Ancient Crossbow', 'Emerald Bolts', 4.65]]
      .map(([color, level, weapon, ammo, guide]) => ({ ...prep(Number(level), 'ranged', [
        `${color} D-hide Body`, `${color} D-hide Chaps`, `${color} D-hide Vambraces`, String(weapon), String(ammo),
        'Prats Hat', 'Sand Treaders', 'Cape of Prat', 'Elite Amulet of Ranged', 'Silver Emerald Ring', hunter],
        ['Sharp Eye', 'Hawk Eye']), eat: 40, familiar: 'Centaur', guide: Number(guide) }));
  const lines: string[] = [];
  for (const kit of kits) {
    const pick = selected(ctx, kit);
    if (!pick.loadout) { lines.push(`${kit.gear[0]}: ${pick.reason}`); continue; }
    if (kit.familiar) { lines.push(`${kit.gear[0]}: paired familiar setup unresolved; no safety or farming rate established.`); continue; }
    let seconds = 0, food = 0, peak = 0, limit = Infinity;
    const unavailable: string[] = [];
    for (const id of sh.monsterIds) {
      const m = ctx.snapshot.monsters[id];
      if (!m) { unavailable.push(`${id}: missing wave`); continue; }
      const f = evaluateDetailedMonsterFight({ snapshot: ctx.snapshot, monster: m, loadout: pick.loadout, mods: emptySimModifiers(),
        allowManualClears: true });
      if (f.eligibility !== 'idle') { unavailable.push(`${m.name}: ${f.eligibility}${f.safetyReason ? ` (${f.safetyReason})` : ''}`); continue; }
      seconds += f.secondsPerKill; food += f.foodHpPerHour * f.secondsPerKill / 3600;
      peak = Math.max(peak, f.enemyMaxHitAfterDr); limit = Math.min(limit, f.autoEatThresholdHp);
    }
    if (unavailable.length) { lines.push(`${kit.gear[0]}: repeat-clear rate unavailable; ${unavailable.join('; ')}`); continue; }
    if (!(seconds > 0) || ![seconds, food, peak, limit].every(Number.isFinite)) throw new Error(`${h.stem}: invalid early clear`);
    const delta = kit.guide === undefined ? '' : ` (model minus guide ${(3600 / seconds - kit.guide).toFixed(2)} clears/h)`;
    lines.push(`${kit.gear[0]}, saved AE ${ctx.snapshot.combat.autoEatThresholdPct}% vs guide ${kit.eat}%: ${(3600 / seconds).toFixed(2)} component clears/h vs guide ${kit.guide}${delta}, ${(food * 3600 / seconds).toFixed(1)} food HP/h, component waves idle eligible, peak ${peak.toFixed(1)} vs ${limit.toFixed(1)} HP`);
  }
  return { result: lines.join('\n'), planner: observed(ctx), comparison: `Actual saved access Slayer ${ctx.snapshot.skills['melvorD:Slayer']?.level ?? 1}/${h.level}, ${h.dungeon} ${ctx.snapshot.dungeons[h.dungeon]?.completions ?? 0}/${h.clears}. Saved combat levels, HP and Auto Eat are used; paired summons/course are not reproduced.`, issue: 'coverage', reason: 'Full paired-familiar, food item unit and prayer progression are unresolved.' };
}

export const notes: Note[] = [
  { stem: claw, claims: [
    entry(claw, 'pegasus-route', 'Pegasus farm and one-off fragments',
      '100 fragments for Ancient Claw, ~3,333 Pegasus kills at 3% without doubling; Hard Township Task exchanges 20 Ancient + 20 Dragon for 40 Ancient and Atlas High Lands grants 10 of each. Compare pre-Volcanic vs post-unlock; Hardcore Auto Eat III and Magical Ring.', paired(ctx => fightProbe(ctx, clawFarms[0]!)),
      { blocker: 'Township task feasibility, single-use stock and Atlas discovery cannot be credited as repeatable Pegasus drops; full route order is not expressible.' }),
    ...clawFarms.map(farm => entry(claw, farm.slug, farm.title, farm.claim,
      [...paired(ctx => fightProbe(ctx, farm)), ...(farm.slug === 'slicing-winds'
        ? magicBreakpoints.map(test => variant(test.label, test.state, ctx => fightProbe(ctx, farm))) : [])],
      { blocker: farm.blocker ?? unmodeledPair })),
  ] },
  { stem: fez, claims: [
    entry(fez, 'farm-selection', 'Comparing farms and using Cartography one-offs',
      'Compare drops/h and consumables, not only chance or HP. Atlas Cavern of Riches awards one each elite Strength/Ranged/Magic; Shimmering Oasis 20 each Glory/Accuracy. Dungeon and Barrier access/safety are separate.', paired(ctx => sourceProbe(ctx, components[0]!)),
      { code: itemCode, blocker: 'Atlas exploration rewards are one-off, not captured Base Game routes; source does not give a combat setup.' }),
    ...components.map(component => entry(fez, component.name.toLowerCase(), `Amulet of ${component.name} farming`,
      `For ${['Fury', 'Torture'].includes(component.name) ? 10 : 200} amulets: ${component.sources.map(([id, n, p]) => `${id} ~${n} at ${p}%`).join('; ')}. ${component.caveat ?? ''}`, paired(ctx => sourceProbe(ctx, component)),
      { code: itemCode, blocker: `No Atlas excavation/Barrier methods. ${component.atlas ?? ''}` })),
  ] },
  { stem: 'exalted-ornament-of-destruction-illusion-umbra-sorcery-guide', claims: [
    unmodeled('Comparing Abyssal component farms', 'Compare amulets/h and upkeep; claimed 3 s → 0.8 s respawn with unspecified unlocks, not a safety or time guarantee.',
      'The Into the Abyss enemies, amulets, respawn gear and correlated doubling are absent from the Base Game combat catalog.', 'exalted-ornament-of-destruction-illusion-umbra-sorcery-guide', 'farm-selection'),
    ...([
      ['power', 'Amulet of Power ×1,000', 'Tangled Thorns 200k at 0.50%, 4.95B damage, 8.5/h only with one-hit knives and 0.8s respawn; Mantis ~102k/15.75B and Boneguard ~51k/97.53B.'],
      ['distance', 'Amulet of Distance ×1,000', 'Bonearcher ~9k / 14.97B, Tangled Serpent ~200k / 6.20B, Sprayer ~102k / 20.66B.'],
      ['enchantment', 'Amulet of Enchantment ×1,000', 'Bonemage ~11k / 19.96B, Thornbeast ~200k / 7.70B, Moth ~102k / 18.09B.'],
      ['precision', 'Amulet of Precision ×1,000', 'Fractured Manticore ~30k / 32.87B, Wailing Shade ~101k / 63.71B, Shadow Trickster ~200k / 72.51B.'],
      ['corruption', 'Amulet of Corruption ×1,000', 'Catacomb Terror ~5k / 10.81B, Tangled Weaver ~200k / 10.35B, Petrifying Basilisk ~102k / 86.08B.'],
    ] as const).map(([slug, section, claim]) => unmodeled(section, claim, 'Abyssal monster, combat loadout, loot and resistance are not captured; total damage is not an elapsed-time estimate.', 'exalted-ornament-of-destruction-illusion-umbra-sorcery-guide', slug)),
  ] },
  { stem: gold, claims: [
    entry(gold, 'kill-unlock', 'Kill-count unlock — Village and Raid', '42,069 ordinary Golbins; Raid kills count, but reaching threshold in Raid requires one more Village kill. Ranged Golbins do not count.', paired(petObservation),
      { ...petOptions, blocker: 'Raid attribution and the post-Raid Village trigger are not represented by the ordinary monster counter.' }),
    entry(gold, 'fast-village', 'Fast Village kills — attack interval and respawn stacking',
      'Ancient Throwing Knives, Rapid, Throwing Power Gloves, Hunter Scroll; stack available attack interval and respawn modifiers. Source example 1,000 kills/h → 1 d 18 h 4 min 8 s; modifiers include mutually exclusive slots and modes.', paired(petObservation),
      { ...petOptions, blocker: 'No single complete legal modifier combination, expansion gear or level was specified.' }),
  ] },
  { stem: pets, claims: [
    ...petSetups.map(f => entry(pets, f.slug, f.title, f.claim, paired(ctx => skillPetProbe(ctx, f)),
      { ...petOptions, blocker: 'Guide setup uses expansion gear/prayers, a pair of familiars, exact Agility and an endless combat objective missing from the current Base Game method graph.' })),
    unmodeled('Shared Agility choices by setup', 'Cargo Net, Monkey Bars, Tree Hop, Runic Trail, Cave Maze, Lava Waterfall Dodge; Melee/Ranged add Frozen Maze, Cave Waters, Pillar of Generosity, Elite Pillar of Expertise. Accuracy and low damage can matter more than kills.',
      'Complete shared course includes expansion obstacles and unspecified source state; the guide leaves familiar-slot placement unresolved. Individual choices cannot be asserted as one equipable state without a verified save reconstruction.', pets, 'shared-agility'),
  ] },
  { stem: dark, claims: [
    entry(dark, 'weapon-order', 'Level 90 weapon farming priorities',
      'Into the Mist and Slayer 90; 100 own fragments each (~5,000 kills at 2% pre-doubling). Off-task Shockwave → Ocean Song → Tidal Edge, alternative Tidal → Shockwave → Ocean Song; task with auto-Slayer off, 5,000-kill tasks and one-off fragment exchange; Otto fastest target.', paired(ctx => fightProbe(ctx, darkFarms[0]!)),
      { blocker: 'Dynamic equipment upgrades, task rerolls, one-off task completion and subsequent changing loadouts cannot be chained faithfully.' }),
    ...darkFarms.map(f => entry(dark, f.slug, f.title, f.claim, paired(ctx => fightProbe(ctx, f)), { blocker: f.blocker })),
  ] },
  { stem: waste, claims: [
    unmodeled('Shared Slayer negation and Agility', 'Keep 100% area effect negation with Slayer cape, Hunter Ring, same-tier passive and course; Atlas Elite + Perilous Peaks vs Master allows freeing a slot.',
      'The strategy lacks exact baseline level, HP and all astrology/potion states; course and POI cannot be silently substituted into a saved state.', waste, 'shared-negation'),
    ...wasteFarms.map(f => entry(waste, f.slug, f.title, f.claim, paired(ctx => fightProbe(ctx, f)), { blocker: f.blocker })),
    ...([
      ['legaran-atlas', 'Legaran Wurm — with Atlas of Discovery', 'Ultima + Ragnar, Elite Slayer armour/passive, Perilous Peaks, Battleheart/Stone Skin and Minotaur + Dragon.'],
      ['lich-atlas', 'Cursed Lich — with Atlas of Discovery', 'Engulfing Vortex Longbow/Ancient Arrows, Elite Slayer, Perilous Peaks; HP 99 has nonzero risk, use HP 101 or FEZ or Stone Skin instead of Rigour.'],
      ['claw-atlas', 'Spiked Red Claw — with Atlas of Discovery', 'Elite Slayer/Glacia, Perilous Peaks, one-handed Fire Surge or Cloudburst Water Surge; Cloudburst needs HP 105 and DR IV.'],
      ['dragon-atlas', 'Greater Skeletal Dragon — with Atlas of Discovery', 'Elite Slayer/Glacia, Perilous Peaks; source rejects Cloudburst and Anguish III does not work on Greater Skeletal Dragon.'],
    ] as const).map(([slug, section, claim]) => unmodeled(section, claim, 'POI, expansion longbow, complete course and paired familiars are not captured as an equivalent full state; level 101/105 also exceeds the reconstructed Base Game cap. Do not classify sampled zero deaths as idle safety.', waste, slug)),
  ] },
  expansionArea('midnight-valley-guide', [
    ['shared', 'Shared Ectoplasm setup', 'Phantom TotH farm; Atlas Dark Waters, Mythical/Vorloran gear, Minotaur + Spectre, Superior enhancements and speed/doubling course with substantial DR and Auto Eat tradeoffs.'],
    ['rapier', 'Phantom — Agile Wings Rapier', '~962 Ectoplasm/h with Atlas vs ~607 without; source reports a small unspecified death chance without Atlas.'],
    ['spear', 'Phantom — Royal Toxins Spear', '~785 Ectoplasm/h; no separate no-Atlas result or safety threshold.'],
  ]),
  expansionArea('golden-cloud-mountains-guide', [
    ['shared', 'Shared assumptions for the proposed idle builds', '120 combat, all base/TotH pets, max Astrology, Atlas POIs, DR IV, Occultist + Spectre, enhanced gear and course; idle label is not a safety guarantee.'],
    ['torvair', 'Torvair — Magic', 'Archaic Wand + Leviathan Shield, Dragon Storm Call, Shimmering Oasis; ~195 kills/h.'],
    ['arctair', 'Arctair — Melee', 'Royal Toxins Spear, Dark Waters; ~320 kills/h, max hit above Auto Eat threshold despite zero deaths in 100,000 runs.'],
    ['harkair', 'Harkair — Ranged weapon alternatives', 'Feather Storm Crossbow ~275 kills/h, Divine Javelin ~116, Engulfing Vortex Longbow ~115; complete separate loadouts not given.'],
  ]),
  expansionArea('millennium-gate-guide-guardian', [
    ['guardian', 'Guardian of the Herald — Magic', 'Golden Shard access; Archaic Wand/Leviathan, Tsunami, DR IV and Academia Arcanum. Enemy max hit 1 HP above Auto Eat threshold despite zero deaths in 100,000 runs; no fix or rate given.'],
  ]),
  expansionArea('millennium-gate-guide-vorloran-armor', [
    ['order', 'Task batching and progression order', 'Golden Shard; auto-Slayer off, Protector → Watcher → Devastator or switch on upgrades, Patchy last. Platebody 3/1300; roughly 493 kills per monster for set, not guarantee.'],
    ['protector', 'Vorloran Protector — Magic', 'Archaic Wand/Leviathan, Natures Bloom, Academia Arcanum and Superior enhancements; no kill rate.'],
    ['watcher', 'Vorloran Watcher — Melee', 'Royal Toxins Spear and Dark Waters with the shared Vorloran farm loadout; no kill rate.'],
    ['devastator', 'Vorloran Devastator — Ranged', 'Divine Crossbow, (P) Divine Shield and Meteorite Bolts, Bandit Hideout; no kill rate.'],
  ]),
  ...noteHolds,
  expansionArea('stronghold-of-the-overlords-guide', [
    ['ranged', 'Standard — Ranged', 'Into the Abyss Standard farm with Augmented enhancements, Abyssal Yak/Eldritch Eyeball, Netherite Throwing Knife, Bandit Hideout; 3.3 kph pre-available pets and Corruption, 4.6 with all pets; kph unspecified.'],
    ['magic', 'Standard — Magic', 'Shadow Wand/Black Hole, Augmented enhancements, Abyssal Yak/Eldritch Eyeball and Academia Arcanum; ~4.10 or 4.65 kph with all pets and Corruption, baseline unspecified.'],
    ['agility', 'Agility assumptions for both builds', 'Both use a shared Melvor course but different first obstacles and Elite Pillars, identical Abyss tier 1–12 choices 2/1/1/3/3/3/3/1/1/1/2/1 plus Wrath Obelisk. Mud Dive, Frozen Maze, Waterfall Crossing and Abyss tier 8 reduce defense or Auto Eat.'],
  ]),
];
