import {
  buildVirtualCombatLoadout, evaluateDetailedMonsterFight,
  type CombatStyle, type OwnedCombatSupplies,
} from '../../../estimator-core/src/combat-sim.ts';
import { emptySimModifiers } from '../../../estimator-core/src/mastery-sim.ts';
import { computeCouponCollectorOpens } from '../../../estimator-core/src/rates.ts';
import { startingXp } from './scenarios.ts';
import type { CompletionSnapshot } from '../../../estimator-core/src/types.ts';
import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';

const coop = 'melvorD:Chicken_Coop', grave = 'melvorD:Undead_Graveyard', spider = 'melvorD:Spider_Forest';
const cove = 'melvorD:Frozen_Cove', ship = 'melvorD:Deep_Sea_Ship', bandit = 'melvorD:Bandit_Base';
const hall = 'melvorD:Hall_of_Wizards', miolite = 'melvorF:Miolite_Caves', den = 'melvorF:Dragons_Den';
const cave = 'melvorD:Volcanic_Cave', infernal = 'melvorF:Infernal_Stronghold', air = 'melvorF:Air_God_Dungeon';
const intro = 'introduction-to-the-dungeon-guides', spiderFirst = 'spider-forest-guide-first-clear';
const stemOf = (id: string) => id === spider ? 'spider-forest-guide-idle' : id.split(':')[1]!.toLowerCase().replaceAll('_', '-') + '-guide';
const evidence = 'combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; combat-status-effects.md § Stun, Freeze and Sleep';
const code = 'combat-sim.ts: buildVirtualCombatLoadout, evaluateDetailedMonsterFight, evaluateDetailedDungeonClear; current-combat-methods.ts: currentCombatMethods; views.ts: buildCombatTab';
const gild = (metal: string, pieces = 'Helmet Platebody Platelegs Boots Shield') => pieces.split(' ').map(p => `${metal}_${p}_T_G`).join(' ');
const robes = (element: string, tier = 'Adept', pieces = 'Hat Robes Bottoms Boots') => pieces.split(' ').map(p => `${element}_${tier}_Wizard_${p}`).join(' ');
const god = (name: string) => ['Helmet', 'Platebody', 'Platelegs', 'Boots', 'Gloves'].map(p => `${name}_God_${p}`).join(' ');
const hide = (color = 'Green', hands = true) => ` ${color}_Dhide_Body_U ${color}_Dhide_Chaps_U` + (hands ? ` ${color}_Dhide_Vambraces_U` : '');
const leather = 'Hard_Leather_Cowl Hard_Leather_Body Hard_Leather_Chaps Hard_Leather_Boots';
const ring = 'Silver_Diamond_Ring', wand = 'Magic_Wand_Powerful', gloves = 'Paladin_Gloves', cape = 'Obsidian_Cape';
const archery = 'Hawk_Eye Sharp_Eye', magic = 'Mystic_Will Mystic_Lore', strength = 'Improved_Reflexes Superhuman_Strength';
const ultimate = 'Improved_Reflexes Ultimate_Strength', might = 'Mystic_Lore Mystic_Might', chivalry = 'Incredible_Reflexes Chivalry';
const adamant = `${gild('Adamant')} Adamant_Scimitar ${ring}`, rune = `${gild('Rune')} ${ring} Rune_Scimitar`;
const airMage = `${robes('Air')} ${wand} ${ring}`, airAdamant = `${airMage} Adamant_Shield_T_G`;
const green = `Hard_Leather_Cowl Hard_Leather_Boots ${hide()} Amulet_of_Ranged ${cape} ${ring} Yew_Shortbow Rune_Arrows`;
const ice = `Ice_Helmet Ice_Boots ${hide()} ${ring} Yew_Shortbow Rune_Arrows`;
const paladin = `${gloves} ${ring}`, defence = `${paladin} Elite_Amulet_of_Defence`, mage = `${paladin} Elite_Amulet_of_Magic ${wand} Rune_Shield_T_G`;
const ancient = `${gild('Ancient', 'Helmet Platebody Platelegs')} Rune_Boots_T_G`;
const glacia = `${god('Glacia')} Fire_Cape Elite_Amulet_of_Magic ${ring}`;
const noRelic = { section: 'Ancient Relics progression rules; Adventure', reason: 'Relic bonuses, cap increases, dungeon order imposed by caps and Adventure unlock prices do not apply to Standard/Hardcore. Reusable manual sets and explicitly shared idle sets are separate probes.' };

type Mode = 'Standard' | 'Hardcore';
type Tier = 1 | 2 | 3;
type Course = 50 | 70 | 80 | 'lake';
type Familiar = 'Minotaur' | 'Centaur' | 'Witch' | 'Yak';
type Potion = 'III' | 'IV' | 'Luck';
interface Setup {
  label: string;
  gear: string;
  prayers: string;
  spell?: string;
  hp: number;
  dr?: number;
  rate?: number | [number, number];
  minutes?: number | [number, number];
  food?: string;
  foodCount?: string;
  course?: Course;
  pet?: 'Leonardo' | 'FinnTheCat';
  potion?: Potion;
  familiar?: Familiar;
  pair?: string;
  magic?: number;
  levels?: number;
  prayer?: number;
  slayer?: number;
  surge?: boolean;
  weakening?: boolean;
  extra?: string;
  manual?: boolean;
  gate?: number;
  airClears?: number;
}
interface Group {
  dungeon: string;
  slug: string;
  section: string;
  claim: string;
  mode: Mode;
  tier: Tier;
  builds: Setup[];
  stem?: string;
}
const groups: Group[] = [];
function add(dungeon: string, slug: string, section: string, claim: string, builds: Setup[], mode: Mode = 'Standard', tier: Tier = 3, stem?: string) {
  groups.push({ dungeon, slug, section, claim, builds, mode, tier, stem });
}
function kit(label: string, hp: number, dr: number | undefined, rate: Setup['rate'], gear: string, prayers = '', spell?: string, options: Partial<Setup> = {}): Setup {
  return { label, hp, dr, rate, gear, prayers, spell, ...options };
}
function idle(dungeon: string, mode: Mode, tier: Tier, builds: Setup[], detail: string) {
  add(dungeon, `${mode.toLowerCase()}-idle`, `${mode} idle • ${builds.map(x => x.label).join(', ')}`, detail, builds, mode, tier);
}
const hcMagic = (hp: number, rate: number, shield = 'Adamant') => kit('Magic', hp, shield === 'Rune' ? 22 : 21, rate, `${airMage} ${shield}_Shield_T_G`, magic, 'WindBlast');
const hcAdamant = (hp: number, rate: number) => kit('Melee', hp, 21, rate, `${adamant} Adamant_Gloves`, strength);
const hcRune = (hp: number, rate: number) => kit('Melee', hp, 26, rate, `${rune} Rune_Gloves`, ultimate);
const hcRanged = (hp: number, rate: number) => kit('Ranged', hp, 13, rate, ice, archery);
const chicken = [
  kit('Magic', 260, 0, 45, `${robes('Earth', 'Acolyte')} Magic_Wand_Basic`, '', 'EarthStrike'),
  kit('Melee', 250, 5, 18, `${gild('Steel')} Steel_Gloves Steel_Scimitar`, 'Clarity_of_Thought Burst_of_Strength'),
  kit('Ranged', 260, 0, 21, `${leather} Hard_Leather_Gloves Oak_Longbow Steel_Arrows`),
];
idle(coop, 'Standard', 1, chicken, 'Earth Strike leads Oak Longbow and gilded Steel at Auto Eat I.');
idle(coop, 'Hardcore', 1, [
  kit('Magic', 200, 20, 75, `${airMage} Mithril_Gloves Mithril_Shield_T_G`, magic, 'WindBlast'),
  kit('Melee', 220, 16, 29, `${gild('Mithril')} Mithril_Gloves Mithril_Scimitar ${ring}`, 'Burst_of_Strength Clarity_of_Thought'),
], 'Wind Blast versus Mithril, not the level-10 active route.');
const graveStandard = [
  kit('Magic', 340, 3, 28, `${robes('Fire', 'Acolyte')} Magic_Wand_Basic Mithril_Shield_T_G`, 'Mystic_Will', 'FireBolt'),
  kit('Melee', 300, 15, 12.5, `${gild('Mithril')} Hard_Leather_Gloves Mithril_Scimitar`, strength),
  kit('Ranged', 310, 12, 9, `${gild('Mithril', 'Helmet Platebody Platelegs Boots')} Hard_Leather_Gloves Willow_Shortbow Mithril_Arrows`, 'Sharp_Eye'),
];
const graveTierOne = [hcMagic(390, 34), hcAdamant(420, 15)];
idle(grave, 'Standard', 2, graveStandard, 'Page-specific Tier II, not the series default I. Fire Bolt before Mithril or Willow.');
idle(grave, 'Hardcore', 1, graveTierOne, 'Dedicated Tier I options; higher HP than Standard Tier II.');
add(grave, 'tier-one', 'Standard • Tier I fallback', 'Tier I players are directed to the separate idle kits; compare those with the same Standard gear at I.', [...graveTierOne, ...graveStandard.map(x => ({ ...x, label: `Tier II kit at I: ${x.label}`, rate: undefined }))], 'Standard', 1);
for (const mode of ['Standard', 'Hardcore'] as const) {
  for (const [dungeon, hp, tier] of [[coop, 260, 1], [grave, 530, 1], [grave, 360, 2]] as const) {
    const options = [kit('Magic', hp, 0, undefined, 'Magic_Wand_Basic', '', 'EarthStrike'), kit('Melee', hp, 0, undefined, 'Steel_Scimitar'), kit('Ranged', hp, 0, undefined, 'Oak_Longbow Steel_Arrows')];
    add(dungeon, `universal-${mode.toLowerCase()}-${tier}`, 'Ancient Relics • broad idle benchmark', `Check the claim that ${hp} HP with Tier ${tier} works in every style regardless of mode, without assuming armour.`, options, mode, tier);
  }
}
const bolt = kit('Fire Bolt before 35', 440, 6, 16, `${robes('Fire', 'Acolyte')} ${wand} Adamant_Shield_T_G Amulet_of_Magic ${ring}`, 'Mystic_Will Safeguard', 'FireBolt', { magic: 34 });
const blast = kit('Wind Blast at 35', 340, 22, 20, `${airAdamant} Amulet_of_Magic`, 'Mystic_Will Safeguard', 'WindBlast', { magic: 35 });
idle(spider, 'Standard', 2, [bolt, blast, { ...bolt, label: 'Fire Bolt retained', magic: 35 }, { ...blast, label: 'Adept below unlock', magic: 34, rate: undefined },
  kit('Melee', 370, 22, 5, `${adamant} Adamant_Gloves ${cape}`, 'Improved_Reflexes Safeguard'),
  kit('Ranged', 440, 8, 11, green, 'Hawk_Eye Safeguard'),
], 'At Magic 35 trade Fire Bolt for Wind Blast. Test Safeguard against 21/21/7% listed Adept/melee/ranged equipment DR.');
idle(spider, 'Hardcore', 2, [hcMagic(350, 19.5), hcAdamant(380, 5.5)], 'Use offensive prayers, not Safeguard; no cape or amulet.');
idle(cove, 'Standard', 3, [
  kit('Magic', 350, 16, 18, `${robes('Air')} ${wand} ${cape} Amulet_of_Magic`, magic, 'WindBlast'),
  kit('Ranged', 400, 7, 7, green, archery), kit('Melee', 340, 21, 5, `${adamant} ${cape} Amulet_of_Glory`, strength),
], 'Magic has triangle advantage; compare Yew and Adamant.');
idle(cove, 'Hardcore', 3, [hcMagic(320, 15), hcAdamant(340, 4)], 'Wind Blast versus Adamant at Tier III.');
const shipMagic = `${robes('Air')} ${paladin} ${cape} Amulet_of_Magic`;
idle(ship, 'Standard', 3, [
  ...[`${wand} Book_of_Eli`, wand, 'Mystic_Air_Staff'].map((gear, i) => kit(['Book of Eli', 'No offhand', 'Mystic Air Staff'][i]!, 370, 22, i ? undefined : 13.5, `${shipMagic} ${gear}`, 'Mystic_Lore Safeguard', 'WindBlast')),
  kit('Ranged', 460, 10, 5.5, `${green.replace('Green_Dhide_Vambraces_U', gloves)}`, 'Mystic_Lore Safeguard', undefined, { food: 'Lobster' }),
  kit('Melee', 380, 25, 2.5, `${adamant} ${gloves} ${cape} Amulet_of_Glory`, strength),
], 'Book of Eli optional with little speed impact; 21/9% equipment DR versus 22/10% targets. Keep Mystic Lore on Ranged.');
idle(ship, 'Hardcore', 3, [hcMagic(380, 12.5), hcRune(380, 4)], 'Wind Blast versus full Rune at the same HP.');
idle(bandit, 'Standard', 3, [
  kit('Magic', 360, 20, 22.5, `${airMage} Amulet_of_Magic Mithril_Shield_T_G`, magic, 'WindBlast'),
  kit('Melee', 320, 21, 17, `${adamant} Amulet_of_Glory`, strength),
  kit('Ranged', 360, 17, 14, `${gild('Adamant', 'Helmet Platebody Platelegs Boots')} Amulet_of_Ranged ${ring} Maple_Shortbow Adamant_Arrows`, archery),
], 'Wind Blast leads Adamant and Maple; check boss speed hazard independently.');
idle(bandit, 'Hardcore', 3, [hcRanged(380, 21), hcMagic(370, 21, 'Rune'), hcRune(300, 23)], 'Rune melee slightly leads the tied magic and ranged builds.');
idle(hall, 'Standard', 3, [
  kit('Magic', 420, 21, 5.5, `${airAdamant} Amulet_of_Magic`, magic, 'WindBlast'),
  kit('Melee', 440, 21, 7.5, `${adamant} Adamant_Gloves Amulet_of_Glory`, strength),
  kit('Ranged', 430, 15, 11, `${gild('Adamant', 'Helmet Boots')} ${hide()} Amulet_of_Ranged ${ring} Yew_Shortbow Adamant_Arrows`, archery),
], 'Yew and Adamant Arrows ahead of melee and magic.');
idle(hall, 'Hardcore', 3, [hcRanged(440, 12), hcMagic(420, 5), kit('Melee', 450, 30, 6, `${rune} ${gloves}`, magic, undefined, { food: 'Potatoes' })], 'Preserve the unusual Rune melee Potatoes, Mystic Lore and Mystic Will combination.');
const mioliteBow = `${ice.replace('Yew_Shortbow', 'Ice_Shortbow')} ${cape} Elite_Amulet_of_Ranged`;
const mioliteMelee = `${rune} ${gloves} ${cape} Elite_Amulet_of_Defence`;
idle(miolite, 'Standard', 3, [
  kit('Ice Shortbow', 410, 15, 12, mioliteBow, 'Hawk_Eye Safeguard'),
  kit('Yew alternative', 410, 15, undefined, mioliteBow.replace('Ice_Shortbow', 'Yew_Shortbow'), 'Hawk_Eye Safeguard'),
  kit('Ice synergy', 410, 15, 21, mioliteBow, 'Hawk_Eye Safeguard', undefined, { pair: 'Occultist + Centaur', familiar: 'Centaur' }),
  kit('Water Blast', 410, 19, 10, `${robes('Water')} ${paladin} ${cape} Elite_Amulet_of_Magic ${wand} Book_of_Eli`, magic, 'WaterBlast', { surge: true, extra: '23% gear vs 19% target; highest two summons unspecified.' }),
  kit('Rune', 420, 32, 4.5, mioliteMelee, ultimate), kit('Rune synergy', 420, 32, 10.5, mioliteMelee, ultimate, undefined, { pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
], 'Prefer Ranged (14% gear plus Safeguard); Yew slightly slower. Compare melee disadvantage and summon trade.');
idle(miolite, 'Hardcore', 3, [kit('Magic', 370, 26, 7.5, `${airMage} ${gloves} Rune_Shield_T_G`, magic, 'WindWave'), kit('Melee', 430, 30, 5, `${rune} ${gloves}`, ultimate)], 'Wind Wave versus Rune.');

// Source sections explicitly restricted to Ancient Relics are retained as blockers
// below; they are not recreated under Hardcore with artificial level caps.
const dragonMagic = `${robes('Earth')} ${mage} Skull_Cape`;
const dragonMelee = `${gild('Adamant')} ${defence} ${cape}`;
idle(den, 'Standard', 3, [
  kit('Earth Surge HP 73', 730, undefined, 17, dragonMagic, might, 'EarthSurge', { food: 'Crab' }),
  kit('Earth Surge Agility', 660, undefined, 17, dragonMagic, might, 'EarthSurge', { course: 50, food: 'Crab' }),
  kit('Finn', 720, undefined, undefined, dragonMagic, might, 'EarthSurge', { pet: 'FinnTheCat', food: 'Crab' }),
  kit('Leonardo', 710, undefined, undefined, dragonMagic, might, 'EarthSurge', { pet: 'Leonardo', food: 'Crab' }),
  ...['Sunset_Rapier', 'Ancient_Claw'].map(w => kit(w, 760, undefined, [12, 13], `${dragonMelee} ${w}`, chivalry, undefined, { course: 70, food: 'Crab' })),
  kit('Rune upgrade', 730, undefined, undefined, `${dragonMelee.replaceAll('Adamant_', 'Rune_')} Sunset_Rapier`, chivalry, undefined, { course: 50, food: 'Crab' }),
], 'Agility and pets change Magic thresholds; Rune substitutes for Adamant in the melee route.');
idle(den, 'Hardcore', 3, [
  kit('Magic', 710, 32, 16, `${robes('Air', 'Expert')} ${mage}`, might, 'WindSurge'),
  kit('Magic with Agility', 640, 32, 16, `${robes('Air', 'Expert')} ${mage}`, might, 'WindSurge', { course: 50 }),
  kit('Melee', 800, 32, 5, `${gild('Rune')} ${defence} Rune_Scimitar`, 'Incredible_Reflexes Ultimate_Strength'),
  kit('Melee with Agility', 730, 32, 5, `${gild('Rune')} ${defence} Rune_Scimitar`, 'Incredible_Reflexes Ultimate_Strength', undefined, { course: 50 }),
], 'Cross-mode thresholds differ by style and by the 70 HP course.');
const firstDenMagic = `${robes('Earth')} ${mage} Skull_Cape Lesser_Summoning_Amulet Gold_Sapphire_Ring`.replace(ring, '');
const firstDenMelee = `${gild('Adamant', 'Helmet Platebody Platelegs Boots')} ${gloves} ${cape} Amulet_of_Calculated_Promotion ${ring} Ice_Sword Rune_Shield_T_G`;
add(den, 'manual-first', 'Ancient Relics • Magic and Melee', 'Active first clears: Earth Wave about 4 min/140 Lobster, Fire Blast alternative; Ice Sword about 10–15 min/235–325 Lobster, Rune Claw only if already held.', [
  kit('Earth Wave', 500, undefined, undefined, firstDenMagic, might, 'EarthWave', { levels: 50, minutes: 4, foodCount: '140 Lobster', manual: true }),
  kit('Fire Blast', 500, undefined, undefined, firstDenMagic.replaceAll('Earth_', 'Fire_'), might, 'FireBlast', { levels: 50, manual: true }),
  kit('Ice Sword', 500, undefined, undefined, firstDenMelee, 'Ultimate_Strength Incredible_Reflexes', undefined, { levels: 50, minutes: [10, 15], foodCount: '235–325 Lobster', manual: true }),
], 'Hardcore', 3);

const vcMelee = `${gild('Rune')} ${defence} ${cape} Sunset_Rapier`;
const vcMagic = `${robes('Fire', 'Expert')} ${mage} Skull_Cape`;
idle(cave, 'Standard', 3, [
  kit('Rune + Raft', 780, 32, 20, vcMelee, chivalry, undefined, { course: 70, pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
  kit('Dragon + Rocky Waters', 750, undefined, 20, vcMelee.replaceAll('Rune_', 'Dragon_'), chivalry, undefined, { course: 50, pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
  kit('Rune Sandstorm', 790, undefined, [23.5, 24], vcMelee.replace(ring, 'Sandstorm_Ring'), chivalry, undefined, { course: 70, pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
  kit('Dragon Sandstorm', 760, undefined, [23.5, 24], vcMelee.replaceAll('Rune_', 'Dragon_').replace(ring, 'Sandstorm_Ring'), chivalry, undefined, { course: 50, pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
], 'Rune and Dragon have similar ~20 clears/hour; Sandstorm is ~3.5–4 more at +1 HP level.');
add(cave, 'pre-100-magic', 'Standard • pre-100 magic idle', 'Fire Surge (~15/hour) requires Weakening III; guide prose says magic is faster despite melee ~20/hour.', [
  kit('Agility', 720, 35, 15, vcMagic, might, 'FireSurge', { course: 50, pair: 'Occultist + Witch', familiar: 'Witch', weakening: true, gate: 0 }),
  kit('No Agility', 780, 35, 15, vcMagic, might, 'FireSurge', { pair: 'Occultist + Witch', familiar: 'Witch', weakening: true, gate: 0 }),
], 'Standard', 3);
add(cave, 'post-100-magic', 'Standard • 100+ Volcanic magic idle', 'Icicle Volley after 100 clears: 77 HP, Agility 80, Prayer 80; ~32/hour with rune expense.', [
  kit('Icicle Volley', 770, 35, 32, vcMagic, 'Mystic_Might Stone_Skin', 'IcicleVolley', { magic: 74, prayer: 80, course: 80, gate: 100, pair: 'Occultist + Witch', familiar: 'Witch' }),
  kit('Icicle Volley + Surge II', 770, 35, undefined, vcMagic, 'Mystic_Might Stone_Skin', 'IcicleVolley', { magic: 74, prayer: 80, course: 80, gate: 100, pair: 'Occultist + Witch', familiar: 'Witch', surge: true }),
  kit('Below 100 clears', 770, 35, undefined, vcMagic, 'Mystic_Might Stone_Skin', 'IcicleVolley', { magic: 74, prayer: 80, course: 80, gate: 99 }),
], 'Standard', 3);
add(cave, 'manual-first', 'Standard • manual eating', 'Level-40 Adamant and a fast weapon are an active example (~13 minutes), not idle-safe; use high-healing food and preferably better gear.', [
  kit('Adamant Sword', 400, 22, undefined, `${gild('Adamant')} Adamant_Gloves Adamant_Sword Knights_Cape Silver_Topaz_Necklace ${ring}`, '', undefined, { levels: 40, manual: true, minutes: 13, pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
  kit('Safeguard option', 400, 22, undefined, `${gild('Adamant')} Adamant_Gloves Adamant_Sword Knights_Cape Silver_Topaz_Necklace ${ring}`, 'Ultimate_Strength Safeguard', undefined, { levels: 40, manual: true, pair: 'Occultist + Minotaur', familiar: 'Minotaur' }),
], 'Standard', 3);
const vcCrossMelee = `${gild('Rune')} ${defence} Sunset_Rapier`;
const vcCrossMagic = `${robes('Air', 'Expert')} ${mage}`;
idle(cave, 'Hardcore', 3, [
  kit('Melee', 890, 32, 11, vcCrossMelee, chivalry), kit('Melee Agility', 820, 32, 11, vcCrossMelee, chivalry, undefined, { course: 50 }),
  kit('Magic', 950, 32, 9, vcCrossMagic, might, 'WindSurge'), kit('Magic Agility', 880, 32, 9, vcCrossMagic, might, 'WindSurge', { course: 50 }),
], 'Separate Hardcore Triangle idle builds need 890/950 HP, or 820/880 with Agility 50.');
const vcRelic = `${gloves} Elite_Amulet_of_Defence Gold_Sapphire_Ring Rune_Shield_T_G`;
add(cave, 'manual-melee', 'Ancient Relics • pre-God manual melee', 'At combat cap 65 Rune and Adamant armour take similar time; Rune Claw ~4.5 minutes vs Ice Sword ~6 and ~230 vs 260 Lobster.', [
  ...['Rune', 'Adamant'].flatMap(m => ['Rune_Claw', 'Ice_Sword'].map(w => kit(`${m} ${w}`, 650, undefined, undefined, `${gild(m, 'Helmet Platebody Platelegs Boots')} ${vcRelic} ${w}`, ultimate, undefined, { levels: 65, manual: true, minutes: w === 'Ice_Sword' ? 6 : 4.5, foodCount: m === 'Rune' ? '230 Lobster' : '260 Lobster', pair: 'Occultist + Minotaur', familiar: 'Minotaur' }))),
], 'Hardcore', 3);
add(cave, 'manual-magic', 'Ancient Relics • pre-God manual magic', 'Earth Surge is about 4 minutes/200 Lobster versus Earth Bolt ~5 minutes/270 Lobster; Witch + Yak helps avoid interruptions.', [
  ...(['EarthSurge', 'EarthBolt'] as const).map((s, i) => kit(s, 650, undefined, undefined, `${robes('Earth')} ${gloves} Skull_Cape Elite_Amulet_of_Magic Gold_Sapphire_Ring ${wand} Rune_Shield_T_G`, might, s, { levels: 65, manual: true, minutes: i ? 5 : 4, foodCount: i ? '270 Lobster' : '200 Lobster', pair: 'Witch + Yak', familiar: 'Yak', extra: 'Soul Split III; optional Fury II' })),
], 'Hardcore', 3);

const infAncient = `${ancient} ${gloves} Fire_Cape Elite_Amulet_of_Defence ${ring} Ancient_Claw Ancient_Shield_T_G`;
const infCross = `${ancient.replace('Rune_Boots_T_G', 'Dragon_Boots_T_G')} ${gloves} Fire_Cape Elite_Amulet_of_Defence ${ring} Sunset_Rapier Ancient_Shield_T_G`;
add(infernal, 'standard-manual', 'Standard • pre-Ancient manual first clear', 'Rune + Sunset Rapier with Chivalry/Stone Skin and DR III before Infernal Cape; spam eat after stuns.', [
  kit('Pre-Ancient', 800, 37, undefined, `${gild('Rune')} ${defence} Fire_Cape Sunset_Rapier`, 'Stone_Skin Chivalry', undefined, { levels: 80, slayer: 75, manual: true, potion: 'III', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 }),
], 'Standard', 3);
add(infernal, 'standard-ancient', 'Standard • Ancient auto-eat clears', 'Ancient melee can auto-eat but upkeep discourages unattended farming; defence swaps only after checking DR.', [
  kit('Fire Cape', 940, 42, undefined, infAncient, 'Stone_Skin Chivalry', undefined, { levels: 90, slayer: 75, potion: 'IV', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 }),
  kit('Leonardo', 920, 42, undefined, infAncient, 'Stone_Skin Chivalry', undefined, { levels: 90, slayer: 75, potion: 'IV', pet: 'Leonardo', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 }),
  kit('Infernal Cape', 940, undefined, undefined, infAncient.replace('Fire_Cape', 'Infernal_Cape'), 'Stone_Skin Chivalry', undefined, { levels: 90, slayer: 75, potion: 'IV', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 }),
  kit('Dragonfire Shield', 940, undefined, undefined, infAncient.replace('Ancient_Shield_T_G', 'Dragonfire_Shield'), 'Stone_Skin Chivalry', undefined, { levels: 90, slayer: 75, potion: 'IV', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 }),
  kit('Diamond Luck', 940, undefined, undefined, infAncient, 'Stone_Skin Chivalry', undefined, { levels: 90, slayer: 75, potion: 'Luck', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 }),
  kit('Sandstorm', 940, undefined, undefined, infAncient.replace(ring, 'Sandstorm_Ring'), 'Stone_Skin Chivalry', undefined, { levels: 90, slayer: 75, potion: 'IV', pair: 'Witch + Yak', familiar: 'Yak', gate: 100, extra: 'Source direction of time change is ambiguous.' }),
], 'Standard', 3);
add(infernal, 'standard-idle', 'Standard • dedicated melee idle', '1,030 HP and uninterrupted DR potion/tablet supplies; Infernal Cape, Dragonfire Shield and Ancient Claw.', [
  ...['Infernal_Cape', 'Fire_Cape'].map(cp => kit(cp, 960, 47, undefined, `${ancient} Ancient_Dhide_Vambraces_U ${cp} Elite_Amulet_of_Defence ${ring} Ancient_Claw Dragonfire_Shield`, 'Stone_Skin Chivalry', undefined, { levels: 99, course: 50, potion: 'III', pair: 'Witch + Yak', familiar: 'Yak', gate: 100, extra: 'Conditional 96 Hitpoints + 70 Agility HP reaches 1,030. Potion tier is unclear in the source; III is one reading.' })),
], 'Standard', 3);
add(infernal, 'standard-late-magic', 'Standard • late magic idle', 'Post-Water Slicing Winds with Glacia is claimed faster than melee; Signet adds GP but loses Infernal Core doubling versus Ring of Wealth.', [
  ...['Ring_Of_Wealth', 'Aorpheats_Signet_Ring'].map(r => kit(r, 990, 45, undefined, `${god('Glacia')} Skull_Cape Elite_Amulet_of_Magic Air_Imbued_Wand Scaled_Shield Chapeau_Noir ${r}`, 'Mystic_Might Mystic_Mastery', 'SlicingWinds', { gate: 100, airClears: 1 })),
], 'Standard', 3);
add(infernal, 'post-god-melee', 'Ancient Relics • post-God melee', 'Terran/Claw ~8 min/290 Lobster; Rapier ~9 min/310; manual unless DR IV.', [
  ...['Sunset_Rapier', 'Ancient_Claw'].flatMap(w => ([false, true] as const).map(p => kit(`${w} ${p ? 'DR IV idle' : 'manual'}`, 900, undefined, undefined, `${god('Terran')} Fire_Cape Elite_Amulet_of_Defence ${ring} Rune_Shield_T_G ${w}`, 'Chivalry Piety', undefined, { manual: !p, potion: p ? 'IV' : undefined, pair: 'Occultist + Minotaur', familiar: 'Minotaur', gate: 100, minutes: w === 'Sunset_Rapier' ? 9 : 8, foodCount: w === 'Sunset_Rapier' ? '310 Lobster' : '290 Lobster' }))),
], 'Hardcore', 3);
idle(infernal, 'Hardcore', 3, [
  ...[930, 860].map((hp, i) => kit(`Pre-God magic ${i ? 'Agility' : 'no Agility'}`, hp, 45, 15, `${robes('Air', 'Expert')} ${gloves} Fire_Cape Elite_Amulet_of_Magic ${ring} ${wand} Rune_Shield_T_G`, 'Augury Mystic_Mastery', 'SlicingWinds', { course: i ? 50 : undefined, potion: 'IV', surge: true, pair: 'Witch + Yak', familiar: 'Yak', gate: 100 })),
  ...[920, 850].map((hp, i) => kit(`Pre-God melee ${i ? 'Agility' : 'no Agility'}`, hp, 59, 5, infCross, 'Stone_Skin Piety', undefined, { course: i ? 50 : undefined, potion: 'IV', pair: 'Witch + Yak', familiar: 'Yak', gate: 100 })),
  ...[810, 740].map((hp, i) => kit(`Post-God Gust ${i ? 'Agility' : 'no Agility'}`, hp, 51, 15, `${god('Glacia')} Fire_Cape Elite_Amulet_of_Magic ${ring} Magic_Wand_Elite Rune_Shield_T_G`, 'Mystic_Mastery Augury', 'Gust', { course: i ? 50 : undefined, surge: true, pair: 'Witch + Yak', familiar: 'Yak', gate: 100, airClears: 100 })),
  ...[900, 830].map((hp, i) => kit(`Cloudburst ${i ? 'Agility' : 'no Agility'}`, hp, 46, 20, `${god('Glacia')} Fire_Cape Elite_Amulet_of_Magic ${ring} Cloudburst_Staff`, 'Mystic_Mastery Augury', 'WaterSurge', { course: i ? 50 : undefined, surge: true, pair: 'Witch + Yak', familiar: 'Yak', gate: 100, airClears: 100 })),
  ...[940, 870].map((hp, i) => kit(`Post-God melee ${i ? 'Agility' : 'no Agility'}`, hp, 58, 5, `${god('Terran')} Fire_Cape Elite_Amulet_of_Defence ${ring} Sunset_Rapier Ancient_Shield_T_G`, 'Stone_Skin Piety', undefined, { course: i ? 50 : undefined, pair: 'Witch + Yak', familiar: 'Yak', gate: 100 })),
], 'Pre/post-God Hardcore idle and 70-HP Agility alternatives are distinct from active clears.');

// A named comparison is made with the exact candidate subset, never advertised as the
// current-save recommendation. All decoded inputs are registered as a State so the
// worker's timed overview still runs on the corresponding state.
function scenario(group: Group, setup: Setup): State {
  const changes = `${group.mode}; Auto Eat ${group.tier}; HP level ${setup.hp / 10}; ` +
    `combat ${setup.levels ?? 99}, Magic ${setup.magic ?? setup.levels ?? 99}, Prayer ${setup.prayer ?? setup.levels ?? 99}, Slayer ${setup.slayer ?? setup.levels ?? 99}; ` +
    `owned gear ${setup.gear}; prayers ${setup.prayers || 'none'}; spell ${setup.spell ?? 'none'}; ` +
    `course ${setup.course ?? 'none'}; pet ${setup.pet ?? 'none'}; potion ${setup.potion ?? 'none'}; ` +
    `pair ${setup.pair ?? 'none'}; Volcanic clears ${setup.gate ?? 0}; Air clears ${setup.airClears ?? 0}. ` +
    `All named gear is granted conditionally, not obtained by a claimed route. ` +
    `Bank supplies are limited to the named gear, ammunition, food, spell runes and named consumables; ` +
    `extra shop bank slots are purchased only as needed. Prayer points are granted; unlisted pets, Astrology and course boosts are removed.`;
  return {
    base: 'fresh',
    changes,
    manual: setup.manual ?? false,
    prepare(save, catalog) {
      save.gameMode = group.mode === 'Hardcore' ? 'melvorF:Hardcore' : 'melvorD:Standard';
      save.header.gameMode = save.gameMode;
      const ids = Object.keys(catalog.data.combatCatalog.equipment);
      const bank: Record<string, number> = {};
      for (const name of setup.gear.trim().split(/\s+/)) {
        const found = ids.find(id => id.endsWith(`:${name}`));
        if (found) bank[found] = /_Arrows$|_Bolts$/.test(found) ? 1_000 : 1;
      }
      const spell = catalog.data.combatCatalog.spells.find(s => s.id.endsWith(`:${setup.spell}`));
      for (const rune of spell?.runesPerCast ?? []) bank[rune.itemId] = 1_000;
      if (setup.weakening) {
        for (const rune of catalog.data.combatCatalog.curses?.find(c => c.id.endsWith(':WeakeningIII'))?.runesPerCast ?? []) bank[rune.itemId] = 1_000;
      }
      if (setup.surge) {
        for (const rune of catalog.data.combatCatalog.auroras?.find(a => a.id.endsWith(':SurgeII'))?.runesPerCast ?? []) bank[rune.itemId] = 1_000;
      }
      for (const name of setup.pair?.split(' + ') ?? []) {
        const item = catalog.data.items.find(i => i.id.endsWith(`:Summoning_Familiar_${name}`));
        if (item) bank[item.id] = 1_000;
      }
      if (setup.potion) {
        const potion = setup.potion === 'Luck' ? 'Diamond_Luck_Potion_IV' : `Damage_Reduction_Potion_${setup.potion}`;
        const item = catalog.data.items.find(i => i.id.endsWith(`:${potion}`));
        if (item) bank[item.id] = 100;
      }
      const food = catalog.data.items.find(i => i.id.endsWith(`:${setup.food ?? 'Lobster'}`));
      if (food) bank[food.id] = 1_000;
      save.bank.tabs = [bank];
      save.combat.player.equipmentSet = 0;
      save.combat.player.equipmentSets[0]!.equipment = [];
      save.combat.player.equipmentSets[0]!.prayers = [];
      save.combat.player.equipmentSets[0]!.spells = {};
      save.combat.player.prayerPoints = 1_000_000;
      save.combat.event.dungeonCompletions = { [cave]: setup.gate ?? 0, [air]: setup.airClears ?? 0 };
      save.shop.itemsPurchased = {};
      const extraSlots = Math.max(0, Object.keys(bank).length - 20);
      if (extraSlots) save.shop.itemsPurchased['melvorD:Extra_Bank_Slot'] = extraSlots;
      for (const [i, name] of ['I', 'II', 'III'].entries()) {
        if (i < group.tier) save.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${name}`] = 1;
      }
      save.pets = setup.pet ? [`melvorD:${setup.pet}`] : [];
      save.potions.active = {};
      const levels: Record<string, number> = {
        Attack: setup.levels ?? 99, Strength: setup.levels ?? 99, Defence: setup.levels ?? 99,
        Ranged: setup.levels ?? 99, Magic: setup.magic ?? setup.levels ?? 99,
        Prayer: setup.prayer ?? setup.levels ?? 99, Slayer: setup.slayer ?? setup.levels ?? 99,
        Hitpoints: Math.min(99, setup.hp / 10), Summoning: setup.levels ?? 99,
        Agility: setup.course === 'lake' ? 50 : setup.course ?? 1,
      };
      for (const [name, level] of Object.entries(levels)) {
        const id = `melvorD:${name}`;
        if (!save.skills[id]) throw Error(`Missing decoded skill ${id}`);
        save.skills[id]!.xp = startingXp(level);
        save.skills[id]!.unlocked = true;
      }
      const course = setup.course ? ['CargoNet', 'RopeJump', 'PipeClimb', 'CoalStones', 'CliffBalance',
        setup.course === 'lake' ? 'LakeSwim' : 'RockyWaters',
        ...(typeof setup.course === 'number' && setup.course >= 70 ? ['BoulderTrap', 'RaftBuilding'] : []),
        ...(setup.course === 80 ? ['IceJump'] : [])] : [];
      const builtObstacles: Record<string, string> = {};
      for (const name of course) {
        const obstacle = catalog.data.agilityObstacles.find(o => o.base.id.endsWith(`:${name}`));
        if (!obstacle) throw Error(`Missing Agility obstacle ${name}`);
        builtObstacles[String(obstacle.base.category)] = obstacle.base.id;
      }
      save.skills['melvorD:Agility']!.skillSpecific = {
        courses: { 'melvorD:Melvor': { builtObstacles, builtPillars: {} } },
      };
      // Prevent a pre-existing checkpoint's Astrology and Summoning marks from
      // silently affecting a supposedly unboosted example.
      save.skills['melvorD:Astrology']!.skillSpecific = {};
      save.skills['melvorD:Summoning']!.skillSpecific = {};
    },
    verify(snapshot, save) {
      if (snapshot.gamemodeId !== save.gameMode) throw Error('Combat mode was not reconstructed');
      if (snapshot.combat.autoEatThresholdPct !== group.tier * 10 + 10) throw Error('Auto Eat tier was not reconstructed');
      const expectedHp = Math.min(99, setup.hp / 10);
      if (snapshot.skills['melvorD:Hitpoints']?.level !== expectedHp) throw Error('Hitpoints level was not reconstructed');
      for (const [id, level] of [
        ['Magic', setup.magic ?? setup.levels ?? 99], ['Prayer', setup.prayer ?? setup.levels ?? 99],
        ['Slayer', setup.slayer ?? setup.levels ?? 99],
      ] as const) {
        if (snapshot.skills[`melvorD:${id}`]?.level !== level) throw Error(`${id} level was not reconstructed`);
      }
      if ((snapshot.dungeons[cave]?.completions ?? 0) !== (setup.gate ?? 0)) throw Error('Volcanic clear count was lost');
      if ((snapshot.dungeons[air]?.completions ?? 0) !== (setup.airClears ?? 0)) throw Error('Air God clear count was lost');
      if (setup.course) {
        const expected = ['CliffBalance', setup.course === 'lake' ? 'LakeSwim' : 'RockyWaters',
          ...(typeof setup.course === 'number' && setup.course >= 70 ? ['RaftBuilding'] : []),
          ...(setup.course === 80 ? ['IceJump'] : [])];
        for (const obstacle of expected) {
          if (!snapshot.agilityBuiltObstacleIds.includes(`melvorF:${obstacle}`)) throw Error(`Agility ${obstacle} was not reconstructed`);
        }
      }
      const bank = save.bank.tabs[0] ?? {};
      for (const [id, quantity] of Object.entries(bank)) {
        if ((snapshot.items[id]?.bankQty ?? 0) !== quantity) throw Error(`Bank stock ${id} was not reconstructed`);
      }
    },
  };
}

function measured(group: Group, setup: Setup, ctx: Context): Observation {
  const snapshot = ctx.snapshot;
  const catalog = snapshot.combatCatalog;
  const dungeon = snapshot.dungeons[group.dungeon];
  const credit = ctx.timed.plan.grindCreditDetail?.dungeonClearsCredited[group.dungeon];
  const planner = credit === undefined
    ? `Timed roadmap ${ctx.timed.phases.roadmap}; no settled dungeon-clear credit shown.`
    : `Timed completion projection credits ${credit} clears; this is not a current-save gear recommendation.`;
  if (!catalog || !dungeon?.monsterIds.length) return {
    result: 'Encounter or combat catalog is unavailable.', planner, issue: 'coverage',
    reason: 'The frozen Base Game catalog contains no encounter; do not substitute a different dungeon.',
  };
  if (ctx.adapterLoss) return { result: 'The requested setup did not survive save reconstruction.', planner, issue: 'coverage', reason: ctx.adapterLoss };
  const names = setup.gear.trim().split(/\s+/);
  const found = names.map(name => Object.values(catalog.equipment).find(item => item.id.endsWith(`:${name}`)));
  const missing = names.filter((_, i) => !found[i]);
  if (missing.length) return {
    result: `Named gear not present in Base Game combat catalog: ${missing.join(', ')}.`, planner, issue: 'coverage',
    reason: 'Do not replace a missing weapon or amulet with a guessed equivalent; capture the missing item or verify its canonical ID.',
  };
  const gear = found.filter((item): item is NonNullable<typeof item> => item !== undefined);
  const spell = setup.spell && catalog.spells.find(s => s.id.endsWith(`:${setup.spell}`));
  const prayers = setup.prayers ? setup.prayers.split(' ').map(name => catalog.prayers.find(p => p.id.endsWith(`:${name}`))) : [];
  if (setup.spell && !spell || prayers.some(p => !p)) return {
    result: `Named spell ${setup.spell ?? 'none'} or prayers ${setup.prayers} not present.`, planner, issue: 'coverage',
    reason: 'The pinned combat catalog lacks an exact requested spell or prayer.',
  };
  const expected = gear.map(item => item.id);
  const limited: CompletionSnapshot = {
    ...snapshot,
    combatCatalog: {
      ...catalog, equipment: Object.fromEntries(gear.map(item => [item.id, item])),
      ownedEquipmentIds: expected, spells: spell ? [spell] : [], prayers: prayers.filter(p => p !== undefined),
      curses: [], auroras: [],
    },
  };
  const style: CombatStyle = setup.spell ? 'magic' :
    gear.some(item => item.attackType === 'ranged') ? 'ranged' : 'melee';
  const mods = emptySimModifiers();
  const ownedSupplies: OwnedCombatSupplies = { usePrayer: prayers.length > 0 };
  if (setup.potion) ownedSupplies.potion = setup.potion === 'Luck'
    ? { itemId: 'melvorF:Diamond_Luck_Potion_IV', diamondLuck: true }
    : { itemId: `melvorF:Damage_Reduction_Potion_${setup.potion}`, resistancePct: setup.potion === 'IV' ? 10 : 6 };
  // The direct API models one familiar, not two. Keep its supported contribution
  // measurable but never label the resulting numbers as the stated pair's outcome.
  if (setup.familiar) {
    const table = {
      Minotaur: { level: 25, maxHit: 7.8, accuracyPct: 3, maxHitPct: 3 },
      Centaur: { level: 35, maxHit: 9.7, accuracyPct: 3, maxHitPct: 3 },
      Witch: { level: 45, maxHit: 11.6, accuracyPct: 3, maxHitPct: 3 },
      Yak: { level: 65, maxHit: 15.4, resistancePct: 1 },
    } as const;
    ownedSupplies.familiar = { itemId: `melvorF:Summoning_Familiar_${setup.familiar}`, ...table[setup.familiar] };
  }
  const loadout = buildVirtualCombatLoadout({ snapshot: limited, style, mods, progressionMode: 'owned', ownedSupplies });
  const actual = Object.values(loadout.slots).map(item => item.id);
  const lost = expected.filter(id => !actual.includes(id));
  const prayerLost = prayers.filter(p => p && !loadout.prayers.some(actualPrayer => actualPrayer.id === p.id)).map(p => p!.id);
  if (lost.length || prayerLost.length || (spell && loadout.spell?.id !== spell.id)) return {
    result: `Ineligible or not selected: ${[...lost, ...prayerLost, ...(spell && loadout.spell?.id !== spell.id ? [spell.id] : [])].join(', ')}. Actual gear: ${actual.join(', ') || 'none'}.`,
    planner, issue: 'coverage',
    reason: 'The named level, slot compatibility or unlock does not permit this exact kit; no simulated result for a substituted loadout.',
  };
  const fights = dungeon.monsterIds.map(id => snapshot.monsters[id]).filter(m => m !== undefined)
    .map(monster => evaluateDetailedMonsterFight({ snapshot: limited, monster, loadout, mods, allowManualClears: setup.manual ?? false }));
  if (fights.length !== dungeon.monsterIds.length) return { result: 'An encounter wave is missing.', planner, issue: 'coverage', reason: 'Capture every wave before scoring a dungeon.' };
  const incomplete = Boolean(setup.pair || setup.weakening || setup.surge || setup.extra);
  const unavailable = fights.filter(f => f.eligibility !== 'idle');
  if (incomplete || unavailable.length) {
    const reasons = [...new Set(unavailable.map(f => `${f.eligibility}${f.safetyReason ? `: ${f.safetyReason}` : ''}`))];
    return {
      result: `Clear eligibility ${incomplete ? 'unresolved: named setup is incomplete' : reasons.join('; ')}. No repeat-clear rate established.`,
      planner,
      issue: incomplete || unavailable.some(f => f.eligibility === 'unresolved' || f.eligibility === 'manual-first-clear') ? 'coverage' : 'safety',
      reason: incomplete ? 'The named familiar pair or other requested effect is not represented; do not certify the substituted setup.' :
        `${reasons.join('; ')}. A manual first clear cannot establish an idle farm.`,
    };
  }
  const seconds = fights.reduce((sum, fight) => sum + fight.secondsPerKill, 0);
  if (!Number.isFinite(seconds) || seconds <= 0) return { result: 'No finite clear time.', planner, issue: 'coverage', reason: 'Do not report an invalid clear as a speed result.' };
  const peak = Math.max(...fights.map(fight => fight.enemyMaxHitAfterDr));
  const floor = Math.min(...fights.map(fight => fight.autoEatThresholdHp));
  const food = fights.reduce((sum, fight) => sum + fight.foodHpPerHour * fight.secondsPerKill / 3600, 0);
  const runes = fights.reduce((sum, fight) => sum + fight.runesPerHour * fight.secondsPerKill / 3600, 0);
  const points = fights.reduce((sum, fight) => sum + fight.prayerPointsPerHour * fight.secondsPerKill / 3600, 0);
  const fmt = (n: number) => Number(n.toFixed(2));
  const reference = [
    setup.dr !== undefined ? `guide ${setup.dr}% DR` : '',
    setup.rate !== undefined ? `guide ${Array.isArray(setup.rate) ? setup.rate.join('–') : setup.rate} clears/h` : '',
    setup.minutes !== undefined ? `guide ${Array.isArray(setup.minutes) ? setup.minutes.join('–') : setup.minutes} min` : '',
    setup.foodCount ? `guide ${setup.foodCount}/clear` : '',
  ].filter(Boolean).join(', ');
  return {
    result: `Verified idle component: ${fmt(seconds / 60)} min/clear on average, ${fmt(3600 / seconds)} clears/h, DR ${fmt(loadout.damageReductionPct)}%, peak ${fmt(peak)} HP, minimum Auto Eat floor ${fmt(floor)} HP. Estimated ${fmt(food)} food-healing HP, ${fmt(runes)} runes and ${fmt(points)} prayer points/clear. ${reference}.`,
    planner,
    comparison: `Conditional component probe forces ${style}, ${actual.join(', ')}, ${loadout.spell?.name ?? 'no spell'} and ${loadout.prayers.map(p => p.name).join(', ') || 'no prayers'}${setup.potion ? ` with ${setup.potion} potion effects` : ''}. Those are component inputs, not the empty active equipment set in the timed overview. The stock and replenishment chain is not established. ${setup.food ? `Food choice: ${setup.food}.` : ''}`,
    ...(setup.manual ? {
      issue: 'coverage' as const,
      reason: 'This idle-eligible component does not replay manual eating interruptions or successive-hit input timing.',
    } : {}),
  };
}

const byStem = new Map<string, Note>();
for (const group of groups) {
  const stem = group.stem ?? stemOf(group.dungeon);
  let note = byStem.get(stem);
  if (!note) {
    note = { stem, claims: [], exclusions: [noRelic] };
    byStem.set(stem, note);
  }
  const relicOnly = group.mode === 'Hardcore' && group.section.startsWith('Ancient Relics') && !group.slug.startsWith('universal-');
  const variants: Variant[] = (relicOnly ? [] : group.builds).map(setup => ({
    label: `${group.mode}: ${setup.label}`,
    state: scenario(group, setup),
    measure: ctx => measured(group, setup, ctx),
  }));
  note.claims.push({
    id: `${stem}:${group.slug}`, section: group.section, claim: group.claim,
    assumptions: 'Conditional build: unspecified combat stats are set to 99; listed HP, modes, food, prayers, course, clears and gear are stated per variant. Gear is granted, not earned. Manual first clears do not establish repeat idle.',
    output: 'Mode and prerequisites; actual selected kit, per-wave idle threshold and peak, clear time, food healing, prayer and rune usage; timed projection clear credit.',
    code, phases: variants.length ? ['roadmap'] : [], variants, evidence,
    ...(relicOnly ? { blocker: 'This source section is specific to Ancient Relics progression and its level caps. Hardcore is not an equivalent save mode; manual eating and relic unlocks are not replayed.' } : {}),
  });
}

function blocked(stem: string, slug: string, section: string, claim: string, reason: string): void {
  let note = byStem.get(stem);
  if (!note) {
    note = { stem, claims: [], exclusions: [noRelic] };
    byStem.set(stem, note);
  }
  note.claims.push({
    id: `${stem}:${slug}`, section, claim, assumptions: 'The snapshot is fixed and the source advice is a hypothesis, not verified mechanics.',
    output: 'Current-save eligibility, comparable time, safety and upkeep where representable.',
    code, phases: [], variants: [], blocker: reason, evidence,
  });
}
const manualBlock = 'The source describes Ancient Relics combat caps, its special unlock order and manual eating. The Base Game save model cannot represent that mode or replay interruptible eating. Translate only complete builds to a separately declared Standard/Hardcore conditional setup; do not label it a faithful Relics run.';
blocked(intro, 'shared', 'Shared dungeon setup assumptions',
  'Auto Eat I for Chicken/Graveyard, II for Spider, III elsewhere; compare ranked styles and verify DR/HP after substitutions; unlisted boosts excluded.',
  'Individual page overrides (notably Graveyard II) and specific setups must be measured under their own case; there is no one universal gear and HP state.');
blocked(intro, 'mode', 'Mode, Barrier and food differences',
  'Standard builds idle under the Normal triangle; Relics first clears use the Hardcore triangle with active eating; Barrier builds have explicit exceptions.',
  'The frozen Base Game catalog lacks Barrier combat and manual input timing; cross-mode reuse is not itself a safety guarantee.');
for (const [stem, claim] of [
  ['chicken-coop-guide', 'Relics cap-10 Earth Strike and Steel/Mirror Shield manual alternatives; skip Runecrafting-11 robes; task provides body and Slayer Coins.'],
  ['undead-graveyard-guide', 'Relics cap-15 Fire Strike preferred over Earth and Wind fallbacks; Steel/Mirror Shield and crafted accessories are an alternative.'],
  [spiderFirst, 'Relics cap-20 Earth Bolt/Fire Strike versus Mithril manual first clear; optional gilded body/shield, about 536 Mithril Knights, and source robe-table conflict.'],
  ['frozen-cove-guide', 'Relics cap-25 Fire Bolt/Strike versus Mithril manual first clear; Mummy and Wet Monster necklaces carry different drop risks.'],
  ['deep-sea-ship-guide', 'Relics cap-30 Water Blast/Fire Bolt/Strike versus Adamant manual first clear; idling here is impractical.'],
  ['bandit-base-guide', 'Relics cap-35 matching Earth/Fire spells, Adamant melee or rapid Willow ranged; Bandit Leader can accelerate attacks.'],
  ['hall-of-wizards-guide', 'Relics cap-40 Water/Fire spells versus Adamant/Rune Shield and rapid Willow ranged, all manual.'],
  ['miolite-caves-guide', 'Relics cap-45 Earth/Fire versus Adamant and Green D-hide ranged; skip until Slayer cap 40 is available.'],
] as const) blocked(stem, 'first-clear', 'Ancient Relics • manual first-clear branches', claim, manualBlock);

blocked('dragons-den-guide', 'loot', 'Loot goal and combat style',
  'Ancient Crossbow, Ancient D-hide Vambraces and Shield for God Dungeons; source simulation for all drops: mean 506, 75% by 657, 95% by 1,165 chests.',
  'The source does not specify its precise all-drop target set. Frozen Elder Chest has seven outcomes, including non-equipment hides and Twin Exiles; reproducing a different coupon set would not check the stated statistics. Compare individually named items only after the intended set is documented.');
blocked('volcanic-cave-guide', 'progression', 'Goals and progression',
  'One clear unlocks Air God and Fire Cape; 50/100 clear tasks, Infernal Stronghold and Ancient Magicks; Ancient Armour set probabilities 640/817/1,377 clears and alternative 2–5 manual Air clears.',
  'The set goal and full multi-stage route are not specified as a shared planner objective. Run 0/1/50/99/100 clear decision points and compare same-target stages only when unlocks, tasks, stock and manual transition can be tracked without inventing a sequence.');
blocked('infernal-stronghold-guide', 'hazards', 'Goals and hazards',
  'At 100 Volcanic clears, first Infernal Cape; ten cores for task and claw, 100 for Stronghold of Dragons. Malcs stun raises damage and multi-hit claws require early eating.',
  'The simulator approximates special attacks but does not replay player input, consecutive hit timing or the full task and equipment progression. Never use its average clear as a proof of manual survival.');
blocked('infernal-stronghold-guide', 'relic-pre-god', 'Ancient Relics • pre-God manual melee and magic',
  'Cap 90; Adamant or Rune and Ancient Claw manual, about 14 min and 790/690 Lobster; Adept/Expert Slicing Winds about 11/9 min and 690/520 Lobster.',
  manualBlock);
blocked('infernal-stronghold-guide', 'relic-post-god-magic', 'Ancient Relics • post-God magic idle',
  'Glacia Frostbite wand ~3.6 min/49 Lobster, Gust ~30 seconds slower; Cloudburst Water Surge ~2.8 min/56 Lobster only with the stated relic or Agility/pet/FEZ survival combination.',
  'Glacia, spells and basic kill math are in the Base Game catalog, but the source depends on named two-familiar synergies and a special relic or jointly required Agility plus pet/item. The current component loadout cannot represent the complete synergy and active setup.');
for (const [stem, sections] of [
  ['golem-territory-guide', [
    ['barrier', 'Barrier fundamentals and progression goal', 'Summons break barriers; compare interval reducers, early normal weapons and the 11 Draining Gem plus Township task objective.'],
    ['standard', 'Standard — Entry and Maximized farming', 'Entry survival, familiar ranking and optional Agility; max 125 chests/hour, Spider Forest POI +10/hour and Big ol Ron doubling.'],
    ['manual', 'Ancient Relics first clear — Melee, Ranged and Magic', 'Conditional Tier III idle versus manual, 37.5/15/9.5 minutes and Lobster costs; familiar pairs, weapons and spells change rates.'],
  ]],
  ['unholy-forest-guide', [
    ['unlock', 'Unlock and loot goal', 'Golem plus Old Route Chart; Ring of Malice (m) and Doubling Gem, melee triangle and no barrier items.'],
    ['standard', 'Standard — Basic and Endgame', 'Compare compatible weapon/offhand, familiar and optional Agility choices, checking HP and DR.'],
    ['manual', 'Ancient Relics first clear — Melee, Ranged and Magic', 'Tier III conditional idle, melee/ranged/magic and alternate familiar pairs; Magic source says 0.003 deaths/hour.'],
  ]],
  ['trickery-temple-guide', [
    ['basic', 'Standard: accessible ranged clear', 'Use low-hit javelins or knives, avoid reflect, compare Cult Grounds shard farm and four Summoner Defenders; do not assume safety.'],
    ['endgame', 'Standard: endgame crossbow', 'Feather Storm/Zephyte, Devouring Shield and Gem with stacked summon defenders is a separate high-level setup.'],
    ['relic', 'Ancient Relics: pre-God manual and post-God idle', 'Dragon versus Ancient Crossbow and specified familiar pairs; pre-God 20 min/750 Lobster/850 tablets; post-God 30 min/360 Lobster with alternatives.'],
  ]],
  ['cult-grounds-guide', [
    ['basic', 'Standard: bootstrap barrier gear', 'Potion requirement at HP 111 and below without Shade set; upgrade cheapest Aeris piece from Exalted Shards, Gems and 2,000 imbued bars in each dust step.'],
    ['dust', 'Standard: Cult Imp vs. Cult Member dust farming', 'With Big ol Ron compare Cult Imp against Cult Member; source estimates 2,400–5,200 dust/hour for two Imp setups.'],
    ['endgame', 'Standard: endgame ranged chest farming', 'Two distinct endgame ranged setups have equal chests/hour; swapping Weakness Exploiter for Ancient Infernal Cape costs about 0.3 chest/hour.'],
    ['relic', 'Ancient Relics: pre-God manual and post-God idle', 'Pre-God 33 min/2,450 Lobster/850 tablets and alternative weapon/pair; post-God four crossbow/pair combinations.'],
  ]],
] as const) {
  for (const [slug, section, claim] of sections) blocked(stem, slug, section, claim,
    'The pinned capture has only melvorD/melvorF dungeons and monsters; this Atlas Barrier encounter, barrier damage, familiar pairs, expansion gear and POIs are missing. The actual dungeon and full setup must be captured and modeled before deriving safety or a rate; no substitute is valid.');
}

// Chest draws are a separate, explicitly named target from the level/gear
// comparisons; one draw per chest, no assumed extra doubling.
for (const [stem, chest, target] of [
  ['volcanic-cave-guide', 'melvorD:Elite_Chest',
    ['melvorD:Ancient_Helmet', 'melvorD:Ancient_Platebody', 'melvorD:Ancient_Platelegs', 'melvorD:Ancient_Shield']],
  ['dragons-den-guide', 'melvorF:Elder_Chest',
    ['melvorF:Ancient_Crossbow', 'melvorF:Ancient_Dhide_Vambraces', 'melvorF:Ancient_Dhide_Shield']],
] as const) {
  byStem.get(stem)!.claims.push({
    id: `${stem}:named-chest`, section: 'Loot goals • named items',
    claim: stem === 'volcanic-cave-guide'
      ? 'Ancient Armour set probabilities are stated as 50% by 640 clears, 75% by 817 and 95% by 1,377.'
      : 'Ancient Crossbow, Ancient D-hide Vambraces and Shield support the God Dungeons; the source quotes 506 mean, 657 for 75% and 1,165 for 95% for all drops.',
    assumptions: `Only ${target.join(', ')} from ${chest}; one independent chest per clear, no doubling, no prior ownership. The source may mean a different all-drops set.`,
    output: 'Per-item chest probabilities and average opens for all named items.',
    code: 'rates.ts: computeCouponCollectorOpens; items-sim.ts: chestGroups and creditDungeon',
    phases: ['roadmap'],
    variants: [{
      label: 'Fresh, zero owned; one chest per clear',
      state: { base: 'fresh' },
      measure(ctx) {
        const probabilities = target.map(id => ctx.snapshot.items[id]?.sources.find(s => s.kind === 'chest' && s.sourceId === chest)?.probability);
        if (probabilities.some(p => p === undefined || p <= 0)) return {
          result: 'The pinned catalog is missing one of the named chest outcomes.',
          planner: 'No same-target projection available.', issue: 'coverage',
          reason: 'Capture each named item and chest probability; do not fill missing draws with guessed odds.',
        };
        const probs = probabilities as number[];
        const outcome = computeCouponCollectorOpens(probs);
        const shown = (n: number) => Number(n.toFixed(3));
        const visible = ctx.timed.plan.grindCreditDetail?.dungeonClearsCredited[
          stem === 'volcanic-cave-guide' ? cave : den
        ];
        return {
          result: `Named target drop probabilities: ${target.map((id, i) => `${id} ${shown(probs[i]! * 100)}%`).join(', ')}. Average ${shown(outcome.expectedOpens)} opens to collect the named set.`,
          planner: visible === undefined
            ? `Timed roadmap ${ctx.timed.phases.roadmap}; no dungeon-clear credit returned.`
            : `Timed Cape completion projection credits ${shown(visible)} dungeon clears for its own remaining completion goals, not necessarily the named equipment set.`,
          comparison: 'The probabilities are per chest, not a measured player clear rate; source figures may use a different set, loot doubling or other assumptions. The average does not establish a chance of completion by a given count.',
          issue: 'evidence',
          reason: 'Confirm the source simulation’s exact item set and loot-doubling assumptions before treating disagreement as a mechanics error.',
        };
      },
    }],
    evidence: 'combat-and-drops-mechanics.md § Multi-Item Chest / Drop-Table Coupon-Collector; pinned catalog chest sources.',
  });
}

for (const [stem, description, pairs] of [
  [spiderFirst, 'Mithril Knight platebody: the guide estimates about 536 kills on average for the task item.',
    [['melvorD:Mithril_Platebody', 'melvorD:MithrilKnight']]],
  ['frozen-cove-guide', 'Necklace fallbacks: the guide quotes 1.14% for Wet Monster Amulet of Defence, 9.43% for Mummy Amulet of Strength, and 536 Mithril Knights for a platebody.',
    [['melvorD:Amulet_of_Defence', 'melvorD:WetMonster'], ['melvorD:Amulet_of_Strength', 'melvorD:Mummy'], ['melvorD:Mithril_Platebody', 'melvorD:MithrilKnight']]],
] as const) {
  byStem.get(stem)!.claims.push({
    id: `${stem}:item-drop`, section: 'Optional equipment sourcing',
    claim: description,
    assumptions: 'Independent monster drop opportunities, one requested item, no loot modifiers or existing stock; not the full Township task or a risk-free route.',
    output: 'Captured per-kill probability and expected kills per first item; distinguish risk and time from drop odds.',
    code: 'snapshot.ts: item DropSourceSnapshot; rates.ts: independent drop expectation',
    phases: ['roadmap'],
    variants: [{
      label: 'Fresh • no assumed boost',
      state: { base: 'fresh' },
      measure(ctx) {
        const values = pairs.map(([item, monster]) => {
          const source = ctx.snapshot.items[item]?.sources.find(s => s.kind === 'monster' && s.sourceId === monster);
          return source && source.probability > 0
            ? `${item} from ${monster}: ${(source.probability * 100).toFixed(3)}%/kill, ${(1 / source.probability).toFixed(2)} expected kills`
            : `${item} from ${monster}: no captured probability`;
        });
        return {
          result: values.join('; '),
          planner: `Timed roadmap ${ctx.timed.phases.roadmap}; the source route is not automatically a planner recommendation.`,
          comparison: 'A drop average is not a kill-time estimate, Township unlock, acquisition sequence or survival guarantee.',
          issue: 'evidence',
          reason: 'Compare kill time and safety only for a verified equivalent owned loadout; the source does not specify one for these farms.',
        };
      },
    }],
    evidence: 'combat-and-drops-mechanics.md § Combat Rate & Idle-Safety Formulas; pinned catalog monster drop sources.',
  });
}

export const notes: Note[] = [...byStem.values()];
