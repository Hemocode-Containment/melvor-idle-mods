import { type CurrentMethod, type CurrentSupplyPlan, type Quantities } from '../../../estimator-core/src/current-method-model.ts';
import { affordableBatches, createCapeLedger, runActive } from '../../../estimator-core/src/skillcape-ledger.ts';
import { awardsToExceed, xpForLevel, xpToLevel } from '../../../estimator-core/src/rates.ts';
import type { ModEffectSpec } from '../../../estimator-core/src/types.ts';
import { getActiveSummoningSynergy } from '../save/modifiers.ts';
import { SIMULATION_WORK_LIMIT_MS } from '../worker/protocol.ts';
import type { CapeCatalogV2 } from '../save/catalog-capture.ts';
import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';
import { startingXp } from './scenarios.ts';

type Skill = 'Smithing' | 'Fletching' | 'Crafting' | 'Runecrafting' | 'Herblore';
type Leg = [from: number, to: number, recipe: string, ...alternatives: string[]];
type Topic = 'bars' | 'stockpile' | 'heads' | 'arrows' | 'bows' | 'hides' | 'essence' | 'runes' | 'herbs' | 'mastery' | 'potions' | 'gear';
interface Spec {
  slug: string;
  section: string;
  claim: string;
  legs?: Leg[];
  topic?: Topic;
  boosters?: string[];
  blocker?: string;
  figures?: Record<string, number>;
}
interface Source {
  skill: Skill;
  abyss?: boolean;
  specs: Spec[];
  exclusions: NonNullable<Note['exclusions']>;
}

const metals = ['Bronze', 'Iron', 'Steel', 'Mithril', 'Adamant', 'Rune', 'Dragon'];
const bars = ['Bronze', 'Iron', 'Steel', 'Mithril', 'Adamantite', 'Runite', 'Dragonite'];
const mixed: Leg[] = metals.flatMap<Leg>((metal, i) => {
  const start = i ? 15 * i : 1;
  const next = i ? start + 2 : 3;
  return [
    [start, next, `${metal}_Arrows`],
    [next, i ? start + 5 : 10, `${metal}_Javelin`, `${metal}_Arrows`],
    [i ? start + 5 : 10, Math.min(99, 15 * (i + 1)), i ? `${metal}_Crossbow` : 'Topaz_Bolts', `${metal}_Javelin`, `${metal}_Arrows`],
  ];
});
const leather: Leg[] = [[1, 7, 'Leather_Gloves'], [7, 9, 'Leather_Boots'], [9, 11, 'Leather_Cowl'], [11, 14, 'Leather_Vambraces'], [14, 18, 'Leather_Body'], [18, 28, 'Leather_Chaps']];
const harder: Leg[] = [[28, 33, 'Hard_Leather_Boots', 'Leather_Chaps'], [33, 39, 'Hard_Leather_Cowl', 'Leather_Chaps'], [39, 44, 'Hard_Leather_Vambraces', 'Leather_Chaps'], [44, 50, 'Hard_Leather_Body', 'Leather_Chaps'], [50, 60, 'Hard_Leather_Chaps', 'Leather_Chaps']];
const hides: Leg[] = [[60, 63, 'Green_Dhide_Chaps', 'Green_Dhide_Shield', 'Gold_Emerald_Necklace'], [63, 71, 'Green_Dhide_Body'], [71, 77, 'Blue_Dhide_Body', 'Green_Dhide_Body'], [77, 99, 'Red_Dhide_Body', 'Blue_Dhide_Body']];
const potions: Leg[] = [
  [1, 20, 'Bird_Nest_Potion'], [20, 32, 'Controlled_Heat_Potion', 'Ranged_Assistance_Potion'], [32, 40, 'Generous_Cook_Potion', 'Magic_Assistance_Potion'],
  [40, 42, 'Fishermans_Potion', 'Seeing_Gold_Potion', 'Regeneration_Potion'], [42, 49, 'Fletching_Potion', 'Seeing_Gold_Potion'], [49, 53, 'Crafting_Potion', 'Ranged_Strength_Potion'],
  [53, 62, 'Perfect_Swing_Potion', 'Ranged_Strength_Potion'], [62, 71, 'Performance_Enhancing_Potion', 'Melee_Strength_Potion'], [71, 74, 'Herblore_Potion', 'Magic_Damage_Potion'], [74, 99, 'Farming_Potion', 'Magic_Damage_Potion'],
];
const staff = 'The base projection cannot select an expansion recipe. Compare its named input, unlock and rate against eligible base choices, not a fabricated expansion batch.';
const noRelic = { section: 'Ancient Relics', reason: 'Mode-specific skill relics are not Standard or Hardcore bonuses; consumable Lesser Relics are separate.' };
const noAbyss = 'There is no Abyssal XP, skill-tree or Abyssal recipe target in the current-supplies, 120 (base methods) or Base Game Cape projection. Melvor-scope gear is tested separately.';
const outfit = ['Crown_of_Rhaelyx', 'Peasant_Shirt', 'Skillers_Hat', 'Skillers_Body', 'Skillers_Leggings', 'Skillers_Boots', 'Superior_Cape_Of_Completion', 'Lost_Ring_of_the_Abyss', 'Abyssal_Skilling_Gem', 'Aorpheats_Signet_Ring', 'Voidtaker_Amulet', 'Clue_Chasers_Insignia', 'Abyssal_Hourglass_Upright', 'Abyssal_Hourglass_Inverted', 'Candelabra_Lit'];
const craftClothes = (name: string) => ['Hat', 'Body', 'Leggings', 'Boots'].map(piece => `${name}_${piece}`);
const gear = (section: string, claim: string, boosters: string[], slug = 'boosters'): Spec => ({ slug, section, claim, boosters, topic: 'gear' });
const sources: Source[] = [
  { skill: 'Smithing', specs: [
    { slug: 'maximum-xp', section: 'Fast Smithing XP to 99', topic: 'bars', claim: 'Smelt then spend bars on the unlocked recipe using most bars; equal equipment XP/bar would favour Platebodies. Skip Steel (Mining time) and Adamantite (mastery); finish on Rune Platebody. No XP gear / charged Smithing Gloves: Bronze 78/49, Iron 437/274, Silver 1,591/995, Mithril 8,241/5,151, Runite 98,375/61,485 bars.',
      legs: [[1, 10, 'Bronze_Bar'], [10, 18, 'Iron_Bar'], [18, 27, 'Iron_Bar'], [27, 30, 'Iron_Bar'], [30, 40, 'Silver_Bar', 'Steel_Bar'], [40, 57, 'Mithril_Bar', 'Steel_Bar'], [57, 70, 'Mithril_Bar', 'Steel_Bar'], [70, 87, 'Runite_Bar', 'Adamantite_Bar'], [87, 99, 'Runite_Bar', 'Adamantite_Bar']], blocker: 'Silver has no named equipment sink; smelting only in that band. The guide does not prescribe smelt batch sizes or gear tie-breaks, and one-batch probes do not reconstruct full smelt/equipment progression.' },
    { slug: 'mithril-credit', section: 'Fast Smithing XP to 99 · footnote', topic: 'bars', claim: '40–55 only: compare 2,589 item-only Mithril Bars with about 1,523 crediting both 35 XP/smelt and 50 XP/bar used.', legs: [[40, 55, 'Mithril_Bar']] },
    { slug: 'useful-bars', section: 'Slower training with useful stockpiles', topic: 'stockpile', claim: 'Stock 900 Bronze (1–25) and 1,800 Steel (25–30) for Basic/Strong Furnace and Pot; 7,700+ Silver (30–40) and Gold (40–55) for upgrades instead of rushing XP.', legs: [[1, 25, 'Bronze_Bar'], [25, 30, 'Steel_Bar', 'Iron_Bar'], [30, 40, 'Silver_Bar'], [40, 55, 'Gold_Bar', 'Mithril_Bar']], figures: { Bronze_Bar: 900, Steel_Bar: 1800, Silver_Bar: 7700, Gold_Bar: 7700 } },
    { slug: 'summoning-inputs', section: 'Slower training with useful stockpiles · tablets', topic: 'stockpile', claim: '40–99: reserve Mithril, Adamant, Rune and Dragon bars, daggers, battleaxes or shields for tablet recipes. Compare actual alternatives and quantities rather than fixed demand.', legs: [[40, 55, 'Mithril_Bar'], [55, 70, 'Adamantite_Bar'], [70, 85, 'Runite_Bar'], [85, 99, 'Dragonite_Bar']], blocker: 'Future tablet mix, gear upgrades and volumes are unspecified; no common completion-time saving follows from producing a bar.' },
    gear('XP and interval alternatives', 'Iridan +8% skill/mastery/doubling and −5% interval; Blacksmiths Gloves +75% XP/−0.1 s ≠ Smithing Gloves. Ancient Magic Hammer +5%/−0.2 s, Tongs +4%/10% extra undoubled, Art of Control −15%. Mountain Trail −0.2 s and extra yield costs 20 preservation points; superior capes −75% coal and an extra bar chance.', ['Iridan', 'Blacksmiths_Gloves', 'Ancient_Magic_Hammer', 'Blacksmith_Tongs', 'Art_of_Control', 'Mountain Trail', 'Superior_Max_Skillcape', 'Superior_Cape_Of_Completion']),
  ], exclusions: [noRelic] },
  { skill: 'Smithing', abyss: true, specs: [
    gear('Interval-focused Smithing setup', 'Test transferable Blacksmith Potion IV, Ragnar Ruins (−0.1 s/extra output), Hammer −0.2 s, Blacksmiths Gloves −0.1 s, Art of Control −15%, Iridan −5%, Candelabra −3%, Salamander or Owl and Mountain Trail −0.2 s/−20 preservation. The ~0.5 s vs 2 s figure includes Abyss-only bonuses and lacks the stack.', ['Blacksmith_Potion_IV', 'Ragnar Dungeon Ruins', 'Ancient_Magic_Hammer', 'Blacksmiths_Gloves', 'Art_of_Control', 'Iridan', 'Candelabra_Lit', 'Salamander', 'Owl', 'Mountain Trail', 'Abyssal Agility 8-2'], 'interval'),
    gear('Preservation and doubling variant · Abyssal XP sources', 'Tongs, superior cape, gem, ring, passive Signet and Crown or Inverted hourglass versus Upright (−10 preservation), Voidtaker (−5 doubling) or Insignia and Abyssal versus Blacksmiths or Golem Gloves (+6% interval). Reported 80→83% preservation and 100% doubling have no exact Agility build.', ['Blacksmith_Tongs', ...outfit.filter(x => !x.includes('Skillers') && x !== 'Peasant_Shirt'), 'Abyssal_Smithing_Gloves', 'Golem_Gloves', 'Blacksmiths_Gloves'], 'preservation'),
  ], exclusions: [noRelic, { section: 'Abyssal Pig/Salamander, Master Relic, XP, skill tree and Abyssal costs', reason: noAbyss }] },
  { skill: 'Fletching', specs: [
    { slug: 'recipe-rates', section: 'Recommended recipe families: XP and sale value', claim: 'At 1,800 actions/h with no XP bonuses: 40 Crystal Javelin/Crossbow 198,000/216,000 vs Ruby Bolts 108,000 XP/h; 85 Pure Crystal 414,000/450,000 vs Diamond Bolts 450,000; 95 Dragon Crossbow 540,000 vs Jadestone Bolts 630,000. Gross sales are not profit.', legs: [[40, 41, 'Ruby_Bolts', 'Crystal_Javelin', 'Crystal_Crossbow'], [85, 86, 'Diamond_Bolts', 'Pure_Crystal_Javelin', 'Pure_Crystal_Crossbow', 'Rune_Crossbow'], [95, 96, 'Dragon_Crossbow', 'Jadestone_Bolts']], figures: { Ruby_Bolts: 108000, Diamond_Bolts: 450000, Dragon_Crossbow: 540000, Jadestone_Bolts: 630000 }, blocker: staff },
    { slug: 'headless', section: 'Prepare Headless Arrows', topic: 'heads', claim: 'Use the highest log for shafts then stock Headless Arrows. The 1–50 example spends 106,635 each Shafts and Feathers, at 15 XP/action; the separate mixed 1–99 tally is 109,635 each.', legs: [[1, 50, 'Headless_Arrows', 'Arrow_Shafts']] },
    { slug: 'mixed', section: 'Mixed fastest-experience route, 1–99', topic: 'arrows', claim: 'Use Bronze Arrows → Javelins → Topaz Bolts then Arrows → Javelins → Crossbows at every Iron through Dragon tier. Skip expensive Diamond Bolts at 85. Prepare heads and shop Bowstring first unless Smithing is untrained; 109,635 Shafts and Feathers.', legs: mixed },
    { slug: 'cheap', section: 'Cheap bows or useful arrows', topic: 'bows', claim: 'Cut the best unlocked unstrung bow, string with purchased Bowstring to conserve logs; compare useful Smithing-tipped arrows instead of assuming the fastest times.', legs: [[1, 99, 'Normal_Shortbow_U', 'Bronze_Arrows']] },
    { slug: 'crossbows', section: 'Crossbow-focused alternative', claim: 'Iron 20–30, Steel 35–45, Mithril 50–60, Adamant 65–75, Rune 80–90, Dragon 95–99. Adamant Bowstring 15,222 here vs 5,074 in the mixed table (before mastery).', legs: mixed.filter(([, , action]) => action.endsWith('_Crossbow')), blocker: 'Gaps are not a continuous guide route; use the mixed route only for conditional entry to each bracket.' },
    { slug: 'javelins', section: 'Javelin-focused alternative', claim: 'Use matching heads and logs on Bronze 3–17, Iron 17–32, Steel 32–47, Mithril 47–62, Adamant 62–77, Rune 77–92 and Dragon 92–99. No mastery preservation in source totals.', legs: metals.map((metal, i) => [i ? 15 * i + 2 : 3, Math.min(99, 15 * (i + 1) + 2), `${metal}_Javelin`, `${metal}_Arrows`]) },
    { slug: 'expansion-mix', section: 'Mixed fastest experience · 99–120 and recipe families', claim: 'Dragon Crossbow to 100 → Corundum to 102 → Onyx Bolts to 105 → Augite Crossbow to 108 → Meteorite Bolts to 115 → Meteorite Crossbow to 120 (Smithing 98/106/10/114/110/115). Meteorite Bar bolts 1,337,400 XP/h and 13,230,000 sales/h vs Decay (Onyx Bolts + Decaying Stem) 1,544,400 and 6,750,000 at 112. Meteorite Crossbow 1,832,400 at 115 vs Zephyte Bolts 1,683,000 at 118.', legs: [[99, 100, 'Dragon_Crossbow'], [100, 102, 'Corundum_Crossbow'], [102, 105, 'Onyx_Bolts'], [105, 108, 'Augite_Crossbow'], [108, 115, 'Meteorite_Bolts'], [112, 115, 'Decay_Bolts'], [115, 120, 'Meteorite_Crossbow'], [118, 120, 'Zephyte_Bolts']], blocker: staff },
    { slug: 'expansion-crossbows', section: 'Crossbow-focused alternative · 99–120', claim: 'Dragon to 100, Corundum to 105, Augite to 110, Divine to 115 and Meteorite to 120; expansion Smithing gates 106/114/119/115, plus heads, Bowstring and logs.', legs: [[99, 100, 'Dragon_Crossbow'], [100, 105, 'Corundum_Crossbow'], [105, 110, 'Augite_Crossbow'], [110, 115, 'Divine_Crossbow'], [115, 120, 'Meteorite_Crossbow']], blocker: staff },
    { slug: 'expansion-javelins', section: 'Javelin-focused alternative · 99–120', claim: 'Dragon to 103, Corundum to 107, Augite to 111, Divine to 114, Meteorite to 120 (Smithing 93/104/112/118/115). Final tier: 195,984 Mystic Logs and 326,640 Meteorite heads.', legs: [[99, 103, 'Dragon_Javelin'], [103, 107, 'Corundum_Javelin'], [107, 111, 'Augite_Javelin'], [111, 114, 'Divine_Javelin'], [114, 120, 'Meteorite_Javelin']], blocker: staff },
    gear('XP and action-time boosters', 'Syllia +8% XP/mastery/doubling with extra yield; Fletchers +2% each, Ancient Ring +8%, Sharp Fletcher +10%/−0.1 s. Mountain Trail −0.2 s/−20 preservation, Quill −0.2 s, Perpetual Haste −15%, Aeris Ruins or Lit Candelabra.', ['Syllia', ...craftClothes('Fletchers'), 'Ancient_Ring_Of_Skills', 'Sharp_Fletcher_Gloves', 'Mountain Trail', 'Quill', 'Perpetual_Haste', 'Aeris Dungeon Ruins', 'Candelabra_Lit']),
  ], exclusions: [noRelic] },
  { skill: 'Fletching', abyss: true, specs: [
    gear('Interval, preservation and mastery loadout', 'Potion IV at Aeris Ruins: Sharp vs Abyssal Fletching Gloves, Crown/Peasant vs Skillers or Inverted hourglass, Voidtaker vs Insignia, Upright, Signet, cape, ring, gem, Beaver with Void Wisp/Owl. Mountain Trail, Quill, Perpetual Haste and Golem trade interval against preservation; check Eagle + Beaver on Standard Arrows only. ~0.4 vs 2 s and 80% preservation/100% doubling have no complete stack.', [...outfit, 'Fletching_Potion_IV', 'Aeris Dungeon Ruins', 'Sharp_Fletcher_Gloves', 'Abyssal_Fletching_Gloves', 'Beaver', 'Void Wisp', 'Owl', 'Quill', 'Perpetual_Haste', 'Mountain Trail', 'Golem_Gloves', 'Eagle + Beaver']),
  ], exclusions: [noRelic, { section: 'Abyssal Bows and Javelins · A/B/C/D, Abyssal 95% pool, corrupted XP/cost, Abyssal ranged demand', reason: noAbyss }] },
  { skill: 'Crafting', specs: [
    { slug: 'leather', section: 'Levels 1–20 or 60: Leather Armour', claim: 'Buy Leather at 100 GP. Gloves, Boots, Cowl, Vambraces, Body, Chaps; switch to Hard Boots, Cowl, Vambraces, Body and Chaps from 28/33/39/44/50 for speed to 60 (16,259 Leather).', legs: [...leather, ...harder] },
    { slug: 'conserve-leather', section: 'Levels 1–20 or 60: Leather Armour', claim: 'Conserve Leather on Chaps from 18 to 57 rather than switching to Hard Leather gear.', legs: [[18, 57, 'Leather_Chaps']], blocker: 'No recipe given for 57–60.' },
    { slug: 'gold-jewellery', section: 'Levels 20–63: gold jewellery with gems on hand', claim: 'Stock Gold Bars and gems for Sapphire, Ruby and Emerald Necklaces (75, 1,159, 2,056 each). Compare Leather and equal-XP, lower-sale rings.', legs: [[20, 25, 'Gold_Sapphire_Necklace', 'Gold_Sapphire_Ring', 'Leather_Chaps'], [25, 50, 'Gold_Ruby_Necklace', 'Gold_Ruby_Ring', 'Leather_Chaps'], [50, 63, 'Gold_Emerald_Necklace', 'Gold_Emerald_Ring', 'Hard_Leather_Chaps']], figures: { Gold_Sapphire_Necklace: 75, Gold_Ruby_Necklace: 1159, Gold_Emerald_Necklace: 2056 } },
    { slug: 'dragonhide', section: 'Levels 60/63–99: store-bought Dragonhide', topic: 'hides', claim: 'Green Chaps or Shield to 63 (or enter after jewellery), Green Body to 71, Blue to 77 and Red to 99; body hides 9,038 / 11,806 / 185,439. Buy hides with Leather and GP, unlike Black.', legs: hides, figures: { Green_Dhide_Body: 9038, Blue_Dhide_Body: 11806, Red_Dhide_Body: 185439 } },
    { slug: 'break-even', section: 'Store-bought Dragonhide · margins and Mastery', topic: 'hides', claim: 'Green breaks even at 200 GP/hide; no doubling needs ≥15% Blue or ≥28% Red preservation. Red threshold (300−8D)/11 percent at D% doubling, +0.2 points per item mastery. Contrast Monkey + Pig (hide cost) with Monkey + Crow (+20% doubling).', legs: hides.slice(1) },
    { slug: 'stocked-rarities', section: 'Levels 80–84 or 84–99: spend stocked Diamonds or Black Dragonhide', topic: 'hides', claim: 'Try 3,862 Diamond Necklaces with equal Gold Bars then 117,246 Black Dragonhide for bodies. Compare Red, Black Dragon drops and reserving Diamonds for Diamond Luck Potions.', legs: [[80, 84, 'Gold_Diamond_Necklace', 'Red_Dhide_Body', 'Gold_Diamond_Ring'], [84, 99, 'Black_Dhide_Body', 'Red_Dhide_Body']], figures: { Gold_Diamond_Necklace: 3862, Black_Dhide_Body: 117246 }, blocker: 'No future combat or potion volume specified; faster training alone does not price Diamond Luck opportunity cost.' },
    { slug: 'red-120', section: 'Throne of the Herald levels 99–120 · hides', topic: 'hides', claim: 'Red Bodies from 99 to 120 at 3 s/action: 16 d 22 h 35 min 24 s, 1,463,724 hides, 2,927,448 Leather + 512,303,400 GP, or 805,048,200 GP buying Leather too.', legs: [[99, 120, 'Red_Dhide_Body']], figures: { Red_Dhide_Body: 1463724 } },
    { slug: 'hardwood', section: 'Throne of the Herald levels 100–120 · hardwood', claim: 'Stock Elderwood for Vambraces to 102 (185,500 logs), Chaps or Shield to 104 (141,375), Body to 110 (510,450), then Revenant Body (1,800,450 logs) to 120. No 99–100 bridge.', legs: [[100, 102, 'Elderwood_Vambraces'], [102, 104, 'Elderwood_Chaps', 'Elderwood_Shield'], [104, 110, 'Elderwood_Body'], [110, 120, 'Revenant_Body']], blocker: staff },
    { slug: 'superior-jewellery', section: 'Throne of the Herald levels 100–120 · jewellery', claim: 'At 100/102/105/108 use Iridium Onyx/Oricha/Cerulean/Runestone then Palladium Runestone Necklace at 115, five bars per gem. No 99–100 bridge.', legs: [[100, 102, 'Iridium_Onyx_Necklace'], [102, 105, 'Iridium_Oricha_Necklace'], [105, 108, 'Iridium_Cerulean_Necklace'], [108, 115, 'Iridium_Runestone_Necklace'], [115, 120, 'Palladium_Runestone_Necklace']], blocker: staff },
    gear('XP versus production speed', 'Hyden +8% XP/doubling and −5% interval; Crafters/Skillers +2% each, scroll +3%, Firemaking capes +5/+8%. Crafting capes −0.5/−0.8 s, Perpetual Haste −15%, Chisel/Aeris Ruins −0.1 s, Pouches −0.2/−0.3 s and +10/15% doubling; Mountain Trail or Tree Climb cost 20 or 10 preservation points.', ['Hyden', ...craftClothes('Crafters'), ...craftClothes('Skillers'), 'Crafting_Scroll_Of_XP', 'Firemaking_Skillcape', 'Superior_Firemaking_Skillcape', 'Crafting_Skillcape', 'Superior_Crafting_Skillcape', 'Perpetual_Haste', 'Chisel', 'Aeris Dungeon Ruins', 'Artisan_Pouch', 'Artisan_Pouch_II', 'Mountain Trail', 'Tree Climb']),
  ], exclusions: [noRelic] },
  { skill: 'Crafting', abyss: true, specs: [
    gear('Preservation and action-time loadout', 'Aeris Ruins, Crafting or Abyssal Consumable Potion IV. Check Monkey, Pig, Salamander and Owl alternatives, Crown/Peasant vs Skillers, Chisel −0.1 s vs hourglasses, Artisan Pouch II −0.3 s/+15% doubling vs Candelabra, Perpetual Haste −15% and Mountain Trail −0.2 s/−20 preservation.', [...outfit, 'Aeris Dungeon Ruins', 'Crafting_Potion_IV', 'Abyssal_Consumable_Potion_IV', 'Abyssal_Crafting_Gloves', 'Monkey', 'Pig', 'Owl', 'Salamander', 'Chisel', 'Artisan_Pouch_II', 'Perpetual_Haste', 'Mountain Trail']),
    { slug: 'charge-preservation', section: 'Jewelry and Consumables · D branch', claim: 'D nodes reportedly also preserve Melvor consumable-slot charges (+5 points per typical node).', blocker: 'No decoded branch allocation or consumable-slot charge schedule in the skill ledger. Compare a controlled Melvor charge count before/after one verified node, not potion or familiar charges.' },
  ], exclusions: [noRelic, { section: 'Abyssal Leather Boots, log coifs vs legs/body, Brumia gear/upgrades, gemstone drops, Abycite/Toxicity, A/B/C and Abyss-only thresholds', reason: noAbyss }] },
  { skill: 'Runecrafting', specs: [
    { slug: 'essence', section: 'Level 99 with a varied rune stock · Mining', topic: 'essence', claim: 'Mine roughly 200,000 Rune Essence with Crow + Mole and Scroll Of Essence together. Compare each part, their combination and Enhanced Township Rune Essence Scroll.' },
    { slug: 'varied', section: 'Level 99 with a varied rune stock', topic: 'runes', claim: 'Switch to the highest-level rune at each unlock through 99 (~200,000 Essence). Resolve ties and distinguish elementary from combination inputs.', legs: [[1, 5, 'Mind_Rune', 'Air_Rune'], [5, 9, 'Water_Rune', 'Mind_Rune'], [9, 14, 'Earth_Rune', 'Water_Rune'], [14, 20, 'Fire_Rune', 'Earth_Rune'], [20, 35, 'Body_Rune', 'Fire_Rune'], [35, 65, 'Chaos_Rune', 'Body_Rune'], [65, 75, 'Death_Rune', 'Chaos_Rune'], [75, 85, 'Blood_Rune', 'Death_Rune'], [85, 99, 'Ancient_Rune', 'Blood_Rune']], blocker: 'One-batch unlock probes are not a continuously simulated highest-rune sequence; supplies and mastery may change between checkpoints.' },
    { slug: 'lava', section: 'Level 99 with Lava Runes for speed', topic: 'runes', claim: 'Make equal Earth and Fire Rune stocks then Lava Runes. Compare speed and leftover stocks with varied and combat runes; Superheat and Crow tablets are possible later sinks.', legs: [[60, 99, 'Lava_Rune', 'Earth_Rune', 'Fire_Rune', 'Mist_Rune', 'Smoke_Rune']], blocker: 'No pre-60 route, Superheat cast count or Crow tablet target; measure recipe inputs and batches rather than crediting a future grind.' },
    { slug: 'combat-stock', section: 'Level 99 with runes for later combat', topic: 'runes', claim: 'Small Mind, Chaos, Death batches; larger Blood, Ancient, Air, Water, Earth and Fire. Make Mist and Smoke through 99, slower now for future combat supply.', legs: [[1, 5, 'Mind_Rune', 'Air_Rune'], [5, 9, 'Water_Rune'], [9, 10, 'Earth_Rune'], [10, 14, 'Mist_Rune'], [14, 35, 'Fire_Rune', 'Mist_Rune'], [35, 40, 'Chaos_Rune'], [40, 65, 'Smoke_Rune', 'Mist_Rune'], [65, 75, 'Death_Rune', 'Smoke_Rune', 'Lava_Rune'], [75, 85, 'Blood_Rune', 'Smoke_Rune', 'Lava_Rune'], [85, 99, 'Ancient_Rune', 'Mist_Rune', 'Smoke_Rune', 'Lava_Rune']], blocker: 'No small:large ratio or combat demand. Compare one batch at each decision; the conditional unlock ladder is not a recommended mix.' },
    gear('Level XP, faster crafts and more runes', 'Arachi +8% XP/doubling, Runecrafters or Skillers +2% each, Ring +8% and either scroll +3%; enhanced scroll also adds Essence. Cool Winds −0.1 s/+10% XP/+1 non-doubling rune, Expanded Knowledge −15%, Glacial Hoard −0.1 s, Lesser Relic −5%. Max/completion capes +5 and +15%, superior +8 and +25%; Tree Climb +4% XP/−10 preservation.', ['Arachi', ...craftClothes('Runecrafters'), ...craftClothes('Skillers'), 'Ancient_Ring_Of_Skills', 'Runecrafting_Scroll_Of_XP', 'Enhanced_Township_Rune_Essence_Scroll', 'Cool_Winds_Gloves', 'Expanded_Knowledge', 'The Secret Glacial Hoard', 'Runecrafting_Lesser_Relic', 'Max_Skillcape', 'Cape_of_Completion', 'Superior_Max_Skillcape', 'Superior_Cape_Of_Completion', 'Tree Climb']),
  ], exclusions: [noRelic] },
  { skill: 'Runecrafting', abyss: true, specs: [
    gear('Example loadout · XP, rune yield and intervals', 'Compare ordinary Crow/Salamander, Cool Winds vs Abyssal gloves, Voidtaker vs Insignia, Skillers vs Crown/Peasant, hourglasses, Candelabra vs Enhanced Township Rune Essence Scroll (+1 Essence, +5% staff preservation), Golem +6% interval, Secret Glacial Hoard −0.1 s, Expanded Knowledge −15%, Lesser Relic −5%.', [...outfit, 'Crow', 'Salamander', 'Abyssal_Runecrafting_Gloves', 'Cool_Winds_Gloves', 'Enhanced_Township_Rune_Essence_Scroll', 'Golem_Gloves', 'The Secret Glacial Hoard', 'Expanded_Knowledge', 'Runecrafting_Lesser_Relic']),
  ], exclusions: [noRelic, { section: 'Abyssal Combination Potion, ABCD1, Abyssal rune yield, XP and artisan costs', reason: noAbyss }] },
  { skill: 'Herblore', specs: [
    { slug: 'herb-efficiency', section: 'Farming-limited progression: XP per herb', topic: 'herbs', claim: 'Farm usable one-herb tiers; stop Garum when enough for 15 then plant Sourweed. At 40 keep Seeing Gold through 45 rather than Fishermans: prose 36 XP/two Lemontyle, table 33 XP and equal Lemontyle/Raw Crab. Compare XP/herb separately from XP/craft.', legs: [[1, 15, 'Bird_Nest_Potion'], [15, 20, 'Ranged_Assistance_Potion'], [36, 40, 'Seeing_Gold_Potion'], [40, 45, 'Seeing_Gold_Potion', 'Fishermans_Potion']] },
    { slug: 'stockpile', section: 'Herb-stockpile progression: XP per craft with manageable ingredients', topic: 'potions', claim: 'When herbs are abundant, check secondary supply for Bird Nest → Controlled Heat → Generous Cook → Fishermans → Skilled Fletching → Crafting → Perfect Swing → Performance Enhancing → Herblore → Generous Harvest. Contrast combat recipes. Final 74–99 budget 106,591 Pigtayle, 213,182 each Snape Grass and Carrot.', legs: potions, figures: { Farming_Potion: 106591 } },
    { slug: 'potion-tiers', section: 'Potion Mastery for planned use', topic: 'mastery', claim: 'Train a useful potion instead of always switching for XP. Compare product tiers at mastery 19/20, 49/50 and 89/90 and the cost of not switching.', blocker: 'No named potion or demand: use Bird Nest as a conditional starting recipe, not as a universally useful choice.' },
    gear('XP and faster actions without worsening the herb bottleneck', 'Qimican +8% XP/mastery/doubling, −5% interval. 25% pool +3% XP, clothing +2% each, either scroll +3%. Expanded Knowledge −15%, Stirrer/Hoard −0.1 s, Candelabra −3% with preservation. Mud Crawl +2% XP/+3 preservation vs −10% farm yield; Tree Climb +4% XP/−10 preservation; Abyssal 10-3 −5% at −16% evasion/accuracy.', ['Qimican', ...craftClothes('Potion_Makers'), ...craftClothes('Skillers'), 'Herblore_Scroll_Of_XP', 'Enhanced_Township_Herb_Scroll', 'Expanded_Knowledge', 'Potion_Stirrer', 'The Secret Glacial Hoard', 'Candelabra_Lit', 'Mud Crawl', 'Tree Climb', 'Abyssal Agility 10-3', '25% pool']),
  ], exclusions: [noRelic] },
  { skill: 'Herblore', abyss: true, specs: [
    gear('Abyssal potion-making setup', 'Compare Crown/Peasant vs Skillers; Voidtaker vs Insignia; Void Stabilisation, Alchemic Practice or Herblore IV; ordinary Bear/Owl, Candelabra or Enhanced Herb Scroll. Stirrer vs Upright/Inverted, Hoard −0.1 s/+10% extra undoubled, Expanded Knowledge −15%, Qimican and 10-3 −5%, Golem +6%, Pillar, hex, Harold, Zon and Conqueror bonuses.', [...outfit, 'Abyssal_Herblore_Gloves', 'Void_Stabilisation_Potion_IV', 'Alchemic_Practice_Potion_IV', 'Herblore_Potion_IV', 'Bear', 'Owl', 'Enhanced_Township_Herb_Scroll', 'Potion_Stirrer', 'The Secret Glacial Hoard', 'Expanded_Knowledge', 'Qimican', 'Abyssal Agility 10-3', 'Golem_Gloves', 'Elite Pillar of Expertise', '944 Hexes Mastered', 'Harold', 'Zon', 'The Unyielding Conqueror']),
  ], exclusions: [noRelic, { section: 'Abyssal XP, Esmé, Abyssal Octopus/Bear, skill tree, corrupted cost and Master Relic', reason: noAbyss }] },
];

const skillId = (skill: Skill) => `melvorD:${skill}`;
const number = (value: number) => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 3 }) : 'unavailable';
const quantities = (q: Quantities, catalog: CapeCatalogV2) => {
  const names = new Map(catalog.data.items.map(item => [item.id, item.name]));
  return Object.entries(q).map(([id, n]) => `${number(n)} ${names.get(id) ?? id}`).join(', ') || 'none';
};

function stateAt(skill: Skill, level: number, options: { recipes?: string[]; supplied?: boolean; mastery?: number; gloves?: boolean; monkey?: 'Pig' | 'Crow' } = {}): State {
  const id = skillId(skill);
  const cap = Math.min(120, Math.max(1, level));
  const xp = startingXp(cap);
  const recipes = options.recipes ?? [];
  const changes = [
    `${skill} XP set to level ${cap} (${number(xp)} XP), unlocked`,
    options.supplied ? `hypothetical large ingredient stocks for ${recipes.join(', ')}; no free future ingredients implied` : 'checkpoint bank unchanged',
    options.mastery === undefined ? '' : `Bird Nest Potion action mastery ${options.mastery}`,
    options.gloves ? 'charged Smithing Gloves equipped (10,000 charges), competing Gloves slot replaced' : '',
    options.monkey ? `Summoning 55, Monkey/${options.monkey} marks 31 and 25 tablets in each familiar slot; Red D-hide Body mastery 1` : '',
  ].filter(Boolean).join('; ');
  return {
    base: 'economy', changes,
    prepare(save, catalog) {
      const entry = save.skills[id];
      if (!entry) throw Error(`Checkpoint missing ${id}`);
      entry.unlocked = true;
      entry.xp = xp;
      if (options.mastery !== undefined) {
        if (!entry.mastery) throw Error(`Checkpoint missing ${id} mastery`);
        entry.mastery.actionMastery['melvorF:Bird_Nest_Potion'] = startingXp(options.mastery);
      }
      if (options.supplied) {
        const template = catalog.skillTemplates.find(s => s.id === id);
        if (!template) throw Error(`Catalog missing ${id}`);
        const tab = save.bank.tabs[0];
        if (!tab) throw Error('Checkpoint missing bank tab');
        for (const suffix of recipes) {
          const action = template.actions.find(a => a.id.split(':')[1] === suffix);
          if (!action) continue;
          for (const input of [...action.itemCosts, ...(action.alternativeCosts ?? []).flatMap(alt => alt.itemCosts)]) {
            tab[input.itemId] = 100_000_000;
          }
        }
      }
      if (options.monkey) {
        const summon = save.skills['melvorD:Summoning'];
        if (!summon?.skillSpecific || !entry.mastery) throw Error('Checkpoint missing Summoning or Crafting mastery');
        summon.unlocked = true;
        summon.xp = startingXp(55);
        const summoning = summon.skillSpecific as { marksUnlocked?: Record<string, number> };
        summoning.marksUnlocked ??= {};
        summoning.marksUnlocked['melvorF:Monkey'] = 31;
        summoning.marksUnlocked[`melvorF:${options.monkey}`] = 31;
        entry.mastery.actionMastery['melvorF:Red_Dhide_Body'] = startingXp(1);
        const set = save.combat.player.equipmentSets[save.combat.player.equipmentSet];
        if (!set) throw Error('Checkpoint missing active equipment set');
        for (const [slotId, familiar] of [['melvorD:Summon1', 'Monkey'], ['melvorD:Summon2', options.monkey]] as const) {
          let slot = set.equipment.find(s => s.slot === slotId);
          if (!slot) {
            slot = { slot: slotId, equipped: false, quickEquip: [] };
            set.equipment.push(slot);
          }
          slot.equipped = true;
          slot.item = `melvorF:Summoning_Familiar_${familiar}`;
          slot.quantity = 25;
        }
      }
      if (options.gloves) {
        const set = save.combat.player.equipmentSets[save.combat.player.equipmentSet];
        if (!set) throw Error('Checkpoint missing active equipment set');
        let slot = set.equipment.find(s => s.slot === 'melvorD:Gloves');
        if (!slot) {
          slot = { slot: 'melvorD:Gloves', equipped: false, quickEquip: [] };
          set.equipment.push(slot);
        }
        slot.equipped = true;
        slot.item = 'melvorD:Smithing_Gloves';
        slot.quantity = 1;
        save.itemCharges['melvorD:Smithing_Gloves'] = 10_000;
      }
    },
    verify(snapshot, save) {
      const actual = snapshot.skills[id];
      if (!actual?.unlocked || actual.xp !== xp) throw Error(`${id}: requested XP/unlock lost in adapter`);
      if (actual.virtualLevel !== cap || actual.level !== Math.min(99, cap)) throw Error(`${id}: requested level lost in adapter`);
      if (options.mastery !== undefined) {
        const action = actual.masteryActions.find(a => a.id === 'melvorF:Bird_Nest_Potion');
        if (!action || action.masteryLevel !== options.mastery) throw Error('Bird Nest mastery setup lost in adapter');
      }
      if (options.monkey) {
        const expected = [`melvorF:Monkey`, `melvorF:${options.monkey}`].sort().join('|');
        if (snapshot.activeSummoningSynergyKey !== expected) throw Error(`Familiar synergy not active: expected ${expected}, got ${snapshot.activeSummoningSynergyKey}`);
        const action = actual.masteryActions.find(a => a.id === 'melvorF:Red_Dhide_Body');
        if (!action || action.masteryLevel !== 1 || snapshot.skills['melvorD:Summoning']?.level !== 55) {
          throw Error('Paired hide setup lost Crafting mastery or Summoning level');
        }
      }
      if (options.gloves) {
        if (!snapshot.items['melvorD:Smithing_Gloves']?.equipped ||
            (save.itemCharges['melvorD:Smithing_Gloves'] ?? 0) !== 10_000) throw Error('Charged gloves setup lost in adapter');
      }
      if (options.supplied) {
        const template = snapshot.skills[id]!;
        for (const suffix of recipes) {
          const action = template.masteryActions.find(a => a.id.split(':')[1] === suffix);
          for (const input of action?.inputs ?? []) {
            if ((snapshot.items[input.itemId]?.bankQty ?? 0) < 100_000_000) throw Error(`Supplied ingredient ${input.itemId} lost`);
          }
        }
      }
    },
  };
}

function stageMethods(ctx: Context, skill: Skill, leg: Leg, topic?: Topic): CurrentMethod[] {
  const id = skillId(skill);
  const [from, , recipe, ...alternatives] = leg;
  const methods = ctx.methods.forSkill(id);
  let wanted = [recipe, ...alternatives];
  if (topic === 'bars') {
    const metal = bars.indexOf(recipe.replace(/_Bar$/, ''));
    if (metal >= 0) {
      const equipment = metals[metal]!;
      wanted = [...wanted, ...ctx.snapshot.skills[id]!.masteryActions
        .filter(a => a.id.split(':')[1]?.startsWith(`${equipment}_`) && a.inputs.some(i => i.itemId.split(':')[1] === recipe))
        .map(a => a.id.split(':')[1]!)];
    }
  }
  if (topic === 'bows') {
    wanted = [...wanted, ...ctx.snapshot.skills[id]!.masteryActions
      .filter(a => /_(Shortbow|Longbow)(_U)?$/.test(a.id)).map(a => a.id.split(':')[1]!)];
  }
  if (topic === 'runes' && from === 1 && recipe === 'Mind_Rune') {
    wanted = [...wanted, ...ctx.snapshot.skills[id]!.masteryActions
      .filter(a => a.id.endsWith('_Rune') && a.inputs.length === 1 && a.inputs[0]?.itemId === 'melvorD:Rune_Essence')
      .map(a => a.id.split(':')[1]!)];
  }
  return methods.filter(m => wanted.some(name => m.id === `skill:${id}:melvorD:${name}` || m.id === `skill:${id}:melvorF:${name}` ||
    m.id.startsWith(`skill:${id}:melvorD:${name}:`) || m.id.startsWith(`skill:${id}:melvorF:${name}:`)));
}

/** A focused search gets its own full worker budget; stopping does not prove infeasibility. */
interface SupplyProbe { plans?: readonly CurrentSupplyPlan[]; stopped?: true }
function supply(ctx: Context, method: CurrentMethod, stock: Quantities | undefined): SupplyProbe {
  const search = ctx.methods.solve(method, { ...(stock ? { stock, discrete: true } : { economy: true }), batches: 1 });
  const end = performance.now() + SIMULATION_WORK_LIMIT_MS;
  while (performance.now() < end) {
    const step = search.next();
    if (step.done) return { plans: step.value };
  }
  search.return?.([]);
  return { stopped: true };
}

function describePlan(ctx: Context, found: SupplyProbe): string {
  if (found.stopped) return 'inconclusive: focused component supply search exhausted its separate simulation work limit';
  const plans = found.plans ?? [];
  if (!plans.length) return 'no supply plan in the completed current-eligible frontier';
  const ranked = [...plans].sort((a, b) => a.activeHours - b.activeHours || a.batchHours - b.batchHours);
  const plan = ranked[0]!;
  const relevant = new Set(plan.steps.flatMap(({ method }) => [...Object.keys(method.inputs), ...Object.keys(method.outputs)]));
  const remaining = Object.fromEntries(Object.entries(plan.stock).filter(([id]) => relevant.has(id)));
  return `${number(plans.length)} frontier option(s), one minimum-active plan: active ${number(plan.activeHours)} h, passive ${number(plan.passiveHours)} h, sum of batch clocks ${number(plan.batchHours)} h, GP cost ${number(plan.gpCost)}, GP earned ${number(plan.gp)}, starting GP required ${number(plan.startingGp)} (check against available cash); steps ${plan.steps.map(s => `${number(s.batches)} × ${s.method.name}`).join(' → ')}; ending relevant stock ${quantities(remaining, ctx.catalog)}`;
}

function visible(ctx: Context, skill: Skill): string {
  const id = skillId(skill);
  const row = ctx.timed.skills.find(s => s.skillId === id);
  const focused = ctx.analysis({ kind: 'skill', skillId: id });
  const focusedTargets = focused?.kind === 'skill' ? focused.targets : [];
  const overview = row?.targets.map(t => {
    const route = t.currentStock;
    return `${t.level}: ${t.reached ? 'reached' : route ? `${route.steps.map(s => s.action).join(' → ') || 'no steps'}${route.blockedBy ? `; stops: ${route.blockedBy}` : ''}` : 'no current-stock route'}`;
  }).join(' | ') ?? 'skill absent from timed overview';
  const extra = focusedTargets.map(t => `${t.level}: ${t.stretches.map(s => `${s.name} (${number(s.xpPerHour)} XP/h, ${number(s.trainingHours)} h, missing ${s.missing.map(x => `${number(x.quantity)} ${x.itemId}`).join(', ') || 'none'}, ${number(s.missingGp)} GP)`).join(' / ') || t.reason || 'no training-only stretch'}`).join(' | ');
  return `Timed routes phase ${ctx.timed.phases.routes}; ${overview}${row?.summaryStopped ? '; summary stopped' : ''}. Focused skill analysis ${extra || (focused ? 'no targets' : 'not completed within budget')}. These are visible current-stock and next-stretch choices, not forced recipe selections.`;
}

function batch(ctx: Context, method: CurrentMethod, skill: Skill): string {
  const id = skillId(skill);
  const xp = method.xp[id] ?? 0;
  const sale = ctx.methods.saleValue(method.outputs, 'recurring');
  const efficiencies = Object.entries(method.inputs).filter(([, amount]) => amount > 0)
    .map(([item, amount]) => `${number(xp / amount)} XP per expected ${item}`).join(', ') || 'no item input';
  const sideXp = Object.fromEntries(Object.entries(method.xp).filter(([other]) => other !== id));
  return `${method.name} [${method.id}]: ${number(xp)} XP/batch, ${number(method.hours * 3600)} s, ${number(xp / method.hours)} XP/h at this state, side-skill XP/batch ${quantities(sideXp, ctx.catalog)}; inputs/batch ${quantities(method.inputs, ctx.catalog)}; first batch ${quantities(method.firstBatchInputs ?? method.inputs, ctx.catalog)}; ${efficiencies}; outputs/batch ${quantities(method.outputs, ctx.catalog)}, gross sale ${number(sale)} GP/batch; direct ${number(method.gpCost)} GP cost and ${number(method.gp)} GP received. This is one batch, not a cross-level route.`;
}

/** Force the named sequence on the real stock ledger, refreshing at every model boundary.
 * A stopped prefix is not a full route or a claim that the planner chose it. */
function stockSequence(ctx: Context, skill: Skill, legs: Leg[]): string {
  const id = skillId(skill);
  const factory = createCapeLedger(ctx.snapshot, ctx.methods, ctx.config);
  const state = factory.initial();
  const end = performance.now() + SIMULATION_WORK_LIMIT_MS;
  const steps: string[] = [];
  let blocker = '';
  while (performance.now() < end) {
    const xp = state.xp[id] ?? 0;
    const level = xpToLevel(xp, 120);
    const next = legs.find(([from, to]) => level >= from && level < to);
    if (!next) {
      const last = legs.at(-1);
      if (last && level >= last[1]) return `Forced saved-stock sequence reached level ${last[1]}: ${steps.join(' → ') || 'no training'}; actual active training ${number(state.trainingHours)} h, elapsed ${number(state.elapsed)} h. No additional supplies were injected or purchased during the sequence.`;
      blocker = `no guide-named continuation for ${number(xp)} XP`;
      break;
    }
    const [, target, action] = next;
    const method = state.rate.methods.forSkill(id).find(m =>
      m.id === `skill:${id}:melvorD:${action}` || m.id === `skill:${id}:melvorF:${action}`);
    if (!method || !(method.xp[id]! > 0) || method.lane !== 'active') {
      blocker = `${action} is not currently eligible as a single active method`;
      break;
    }
    const boundary = Math.min(xpForLevel(target), factory.nextBoundary(id, xp));
    if (boundary < xp) {
      blocker = `no advancing XP boundary at ${number(xp)} XP`;
      break;
    }
    const wanted = awardsToExceed(xp, boundary, method.xp[id]!);
    const count = affordableBatches(state, method, wanted);
    if (!(count > 0) || !runActive(state, method, count, 'train', id, 'Guide choice forced for audit', factory.activeScale)) {
      blocker = `${action}: current stock or GP cannot pay its full next batch`;
      break;
    }
    steps.push(`${method.name}: ${number(count)} batches`);
    if (count < wanted) {
      blocker = `${action}: current stock or GP stops before next unlock`;
      break;
    }
    const refresh = factory.refresh(state);
    for (;;) {
      if (performance.now() >= end) {
        blocker = 'focused progression budget expired during rate refresh';
        break;
      }
      if (refresh.next().done) break;
    }
    if (blocker) break;
  }
  if (!blocker) blocker = 'focused progression budget expired';
  return `Forced saved-stock prefix: ${steps.join(' → ') || 'none'}; active training ${number(state.trainingHours)} h, elapsed ${number(state.elapsed)} h; stopped at ${number(state.xp[id] ?? 0)} XP: ${blocker}. This is not an end-to-end or player-selected route.`;
}

function measureStage(ctx: Context, skill: Skill, leg: Leg, spec: Spec): Observation {
  const [from, to, recipe, ...alternatives] = leg;
  const methods = stageMethods(ctx, skill, leg, spec.topic);
  const nominal = ctx.snapshot.skills[skillId(skill)]?.masteryActions.find(a => a.id.split(':')[1] === recipe);
  const names = [recipe, ...alternatives];
  const missing = names.filter(name => !methods.some(m => m.id.includes(`:${name}`)));
  const primary = methods.find(m => m.id.includes(`:${recipe}`));
  const actionRows = methods.map(m => batch(ctx, m, skill));
  let comparison = `Target ${from}→${to}, current XP ${number(ctx.snapshot.skills[skillId(skill)]?.xp ?? 0)}. Missing/locked/unmodeled named actions: ${missing.join(', ') || 'none'}.`;
  let issue: Observation['issue'];
  let reason: string | undefined;
  const choices = methods.filter(m => names.some(name => m.id.includes(`:${name}`)));
  if (choices.length) {
    const stock = Object.fromEntries(Object.entries(ctx.snapshot.items).filter(([, item]) => item.bankQty > 0).map(([id, item]) => [id, item.bankQty]));
    for (const method of choices) {
      const supplied = supply(ctx, method, stock);
      const recurring = supply(ctx, method, undefined);
      comparison += ` ${method.name}: one batch from current bank: ${describePlan(ctx, supplied)}. Recurring one-batch self-supply, no free bank liquidation: ${describePlan(ctx, recurring)}.`;
      const inputs = new Set([...Object.keys(method.inputs), ...Object.keys(method.firstBatchInputs ?? {})]);
      for (const item of inputs) {
        const suppliers = ctx.methods.producing(item);
        comparison += ` Suppliers of ${item}: ${suppliers.slice(0, 8).map(s => `${s.name} [${s.sourceKind ?? 'unknown'}]`).join(', ') || 'none currently eligible'}${suppliers.length > 8 ? `; ${suppliers.length - 8} further indexed candidates` : ''}.`;
      }
      if (supplied.stopped || recurring.stopped) {
        issue = 'inconclusive';
        reason = 'A separately bounded dependency frontier did not finish; no winner or infeasibility inferred.';
      }
    }
    if (spec.figures?.[recipe] !== undefined) comparison += ` Guide planning figure for ${recipe}: ${number(spec.figures[recipe]!)} (guide quantity, not assumed to be the model batch count).`;
  }
  if (!primary && !issue) {
    issue = 'coverage';
    reason = nominal ? `Named recipe ${recipe} requires level ${nominal.levelReq}; it is not current-eligible.` : `Named recipe ${recipe} is not in the captured Base Game action catalog.`;
  }
  if (spec.topic === 'hides') comparison += ` Active familiar synergy ${ctx.snapshot.activeSummoningSynergyKey ?? 'none'}. The guide’s preservation thresholds are not automatic profit; compare first-batch and expected recurring hide requirements under the paired familiar setups.`;
  if (spec.topic === 'herbs') comparison += ' The current catalog uses 36 XP, 2 Lemontyle and 2 Raw Crab for Fishermans, whereas the source table says 33 XP and equal quantities; the 33-XP row is not substituted into the recipe.';
  if (spec.legs && ['mixed', 'javelins', 'leather', 'dragonhide', 'gold-jewellery', 'varied', 'stockpile'].includes(spec.slug)) {
    const sequence = stockSequence(ctx, skill, spec.legs);
    comparison += ` ${sequence}`;
    if (sequence.includes('budget expired')) {
      issue = 'inconclusive';
      reason = 'The separately budgeted forced stock sequence expired before settlement; its prefix is not a full route.';
    }
  }
  if (spec.blocker && !issue) {
    issue = 'coverage';
    reason = spec.blocker;
  }
  return {
    result: actionRows.join('\n') || `No named current-eligible method at this state; ${missing.join(', ')} absent. ${spec.blocker ?? ''}`,
    planner: visible(ctx, skill), comparison, ...(issue ? { issue } : {}), ...(reason ? { reason } : {}),
  };
}

function effects(ctx: Context, name: string): string {
  const item = Object.entries(ctx.catalog.allItemModifiers).filter(([id, value]) =>
    id.split(':')[1] === name || value.name?.toLowerCase() === name.toLowerCase());
  const pets = Object.entries(ctx.catalog.petModifiers).filter(([id]) => id.split(':')[1] === name);
  const shops = (ctx.catalog.data.shopCatalog ?? []).filter(s => s.id.split(':')[1] === name || s.name.toLowerCase() === name.toLowerCase());
  const obstacles = Object.entries(ctx.catalog.allAgilityObstacleModifiers ?? {}).filter(([id]) => id.split(':')[1]?.replaceAll('_', ' ').toLowerCase() === name.toLowerCase());
  if (!item.length && !pets.length && !shops.length && !obstacles.length) return `${name}: absent from captured stat registry or requires a separate mode/POI/relic; no inferred effect`;
  const show = (e: ModEffectSpec[]) => e.map(x => `${x.modifierId}=${x.value}${x.skillId ? ` skill=${x.skillId}` : ''}${x.actionId ? ` action=${x.actionId}` : ''}${x.categoryId ? ` category=${x.categoryId}` : ''}${x.subcategoryId ? ` subcategory=${x.subcategoryId}` : ''}${x.realmId ? ` realm=${x.realmId}` : ''}`).join(', ') || 'no captured effects';
  return [
    ...item.map(([id, v]) => `${id}: ${show([...v.modifiers, ...v.statModifiers])}; conditional ${v.conditionalModifiers?.map(c => `${c.conditionType}/${c.itemId ?? id}: ${show(c.modifiers)}`).join('; ') || 'none'}`),
    ...pets.map(([id, v]) => `${id}: ${show(v)}`),
    ...shops.map(s => `${s.id}: ${show(s.modifiers)}, ${number(s.gpCost)} GP and ${number(s.scCost)} Slayer Coins`),
    ...obstacles.map(([id, v]) => `${id}: ${show(v)}`),
  ].join(' | ');
}

function measureGear(ctx: Context, skill: Skill, spec: Spec): Observation {
  const id = skillId(skill);
  const snapshot = ctx.snapshot.skills[id]!;
  const selected = ctx.methods.forSkill(id).filter(m => m.sourceKind === 'skill').sort((a, b) => (b.xp[id] ?? 0) / b.hours - (a.xp[id] ?? 0) / a.hours)[0];
  const plan = ctx.timed.plan;
  const roadmap = plan.totalExpectedHours === undefined || plan.totalActiveHours === undefined ||
    plan.totalConcurrentWallHours === undefined || plan.capePending || plan.blockers?.length
    ? [] : [plan.bestLongTermUnlock, plan.bestRoiUnlock, ...plan.runnerUpUnlocks].filter(x => x !== null);
  return {
    result: `Effective ${skill} level ${snapshot.level}, XP modifier ${number(snapshot.xpModPct)}%, interval ${number(snapshot.intervalModPct)}% and ${number(snapshot.flatIntervalModMs)} ms, preservation ${number(snapshot.preservationPct)}%, cap bonus ${number(snapshot.preservationCapPct)}%, doubling ${number(snapshot.doublingPct)}%. ${selected ? batch(ctx, selected, skill) : 'No eligible batch.'}\nCaptured named effects (not equipped merely because they appear here): ${(spec.boosters ?? []).map(name => effects(ctx, name)).join('\n')}`,
    planner: `${visible(ctx, skill)} Timed roadmap phase ${ctx.timed.phases.roadmap}; visible best/runner-up unlocks: ${roadmap.map(r => r!.name).join(', ') || 'none in timed result'}.`,
    comparison: 'Catalog effects are scoped, gated and may conflict in the same slot. Separate additive lines do not establish a legal combined setup or total duration; unmodeled effects, missing acquisition, duration/charges, mode and action scopes cannot be treated as zero.',
    issue: 'coverage', reason: 'The complete guide setup has unspecified or expansion-only pieces; captured individual effects are evidence, not a reconstructed loadout or recommendation.',
  };
}

function measureEssence(ctx: Context): Observation {
  const method = ctx.methods.forSkill('melvorD:Mining').find(m => m.id.endsWith(':melvorD:Rune_Essence'));
  const synergy = getActiveSummoningSynergy(ctx.save, ctx.catalog);
  return {
    result: `${method ? `${method.name}: ${number(method.hours * 3600)} s/action, outputs ${quantities(method.outputs, ctx.catalog)} per action, Mining XP ${number(method.xp['melvorD:Mining'] ?? 0)} per action` : 'Rune Essence mining unavailable at this Mining level.'} Captured Crow + Mole: ${JSON.stringify((ctx.catalog.data.synergyCatalog ?? []).find(s => s.key === 'melvorF:Crow|melvorF:Mole') ?? null)}. ${effects(ctx, 'Scroll_Of_Essence')} ${effects(ctx, 'Enhanced_Township_Rune_Essence_Scroll')}. Active synergy: ${synergy?.key ?? 'none'}.`,
    planner: visible(ctx, 'Runecrafting'),
    comparison: method && (method.outputs['melvorD:Rune_Essence'] ?? 0) > 0
      ? `Guide estimate: approximately 200,000 Rune Essence to reach 99. Current expected output per mining action is ${number(method.outputs['melvorD:Rune_Essence']!)}; do not extrapolate that rate over Mining progression.`
      : 'Cannot assess the guide stock target without a modeled current Essence yield.',
    issue: 'coverage', reason: 'No acquired Crow/Mole marks or scroll is silently injected; separate charge, summon and consumable costs remain necessary to evaluate the recommended combination.',
  };
}

function stem(source: Source): string {
  return `${source.skill.toLowerCase()}-${source.abyss ? 'abyssal-training' : 'training'}`;
}

function makeClaim(source: Source, spec: Spec): Claim {
  const skill = source.skill;
  const variants: Variant[] = [];
  if (spec.legs) {
    for (const leg of spec.legs) {
      const [from, to, recipe, ...alternatives] = leg;
      // Every actual decoded state has its own timed overview. At entry, measure
      // all named alternatives in the same state and against the same XP target.
      const selected = [recipe, ...alternatives];
      variants.push({
        label: `${from}–${to} checkpoint bank`,
        state: stateAt(skill, from),
        measure: ctx => measureStage(ctx, skill, leg, spec),
      });
      if (from > 1 && from <= 99 && spec.topic !== 'bars') variants.push({
        label: `immediately below ${from} unlock`,
        state: stateAt(skill, from - 1),
        measure: ctx => measureStage(ctx, skill, leg, spec),
      });
      variants.push({
        label: `${from}–${to} hypothetical supplied ingredients`,
        state: stateAt(skill, from, { recipes: selected, supplied: true }),
        measure: ctx => measureStage(ctx, skill, leg, spec),
      });
    }
  } else if (spec.topic === 'gear') {
    for (const base of ['fresh', 'economy', 'combat'] as const) {
      variants.push({ label: `${base} unchanged equipment`, state: { base }, measure: ctx => measureGear(ctx, skill, spec) });
    }
  } else if (spec.topic === 'essence') {
    for (const base of ['fresh', 'economy', 'combat'] as const) {
      variants.push({ label: `${base} unchanged equipment`, state: { base }, measure: measureEssence });
    }
  } else if (spec.topic === 'mastery') {
    for (const mastery of [19, 20, 49, 50, 89, 90]) variants.push({
      label: `Bird Nest mastery ${mastery}`,
      state: stateAt(skill, 40, { mastery }),
      measure: ctx => measureStage(ctx, skill, [40, 42, 'Bird_Nest_Potion', 'Fishermans_Potion', 'Seeing_Gold_Potion'], spec),
    });
  }
  if (skill === 'Crafting' && spec.slug === 'break-even') {
    for (const familiar of ['Pig', 'Crow'] as const) variants.push({
      label: `Red D-hide 77: Monkey + ${familiar}, 25 tablets each`,
      state: stateAt(skill, 77, { monkey: familiar }),
      measure: ctx => measureStage(ctx, skill, [77, 99, 'Red_Dhide_Body', 'Blue_Dhide_Body'], spec),
    });
  }
  if (skill === 'Smithing' && spec.slug === 'maximum-xp') variants.push({
    label: '40–70 charged Smithing Gloves',
    state: stateAt(skill, 40, { gloves: true }),
    measure: ctx => measureStage(ctx, skill, [40, 70, 'Mithril_Bar', 'Steel_Bar'], spec),
  });
  const blocker = spec.blocker ?? (!variants.length ? 'The stated prerequisite, decision or target is not represented in the frozen Base Game snapshot and current advice API.' : undefined);
  return {
    id: `${stem(source)}:${spec.slug}`,
    section: spec.section, claim: spec.claim,
    assumptions: 'Fixed pinned guide revision; synthetic economy checkpoint with declared skill XP and optional explicit stock or gear. Current game modifier state and all other prerequisites retained. Base Game catalog, expected batches and discrete first-batch requirements; no personal save or live game.',
    output: spec.topic === 'gear' ? 'Timed roadmap and skill advice; captured named modifier scopes and actual current batch.' : 'Timed current-stock skill advice, focused next-stretch advice, eligible named actions, batch XP/inputs/yield and current-stock versus recurring supply frontier.',
    code: 'current-skill-methods.ts: ordinaryActionBatch/currentSkillMethods; current-methods.ts: forSkill/producing/solve; skillcape-routes.ts: skill analysis; ui/views.ts: buildCapeTarget; save/game-adapter.ts and modifiers.ts.',
    phases: spec.topic === 'gear' ? ['methods', 'routes', 'roadmap'] : ['methods', 'routes'],
    variants,
    ...(blocker ? { blocker } : {}),
    ...(skill === 'Crafting' && spec.slug === 'break-even' ? { evidence: 'Before the Pig+Monkey input correction, a controlled economy checkpoint at Crafting 77, Summoning 55, Monkey and Pig marks 31, 25 tablets each, Red D-hide Body mastery 1 produced 3 first-batch and 2.994 expected recurring Red Dragonhide. The Monkey+Crow control was the same. This is the preserved pre-correction observation; recompute the variants above after any fix.' } : {}),
  };
}

export const notes: Note[] = sources.map(source => ({
  stem: stem(source),
  claims: source.specs.map(spec => makeClaim(source, spec)),
  exclusions: source.exclusions,
}));
