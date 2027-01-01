import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';
import type { CurrentMethod, CurrentSupplyPlan, Quantities } from '../../../estimator-core/src/current-method-model.ts';
import type { GpPick, SkillSnapshot } from '../../../estimator-core/src/types.ts';
import { finishSupplySearch } from '../../../estimator-core/src/current-methods.ts';
import { emptySimModifiers, simulateSkillMastery } from '../../../estimator-core/src/mastery-sim.ts';
import { currentFarmingCropBatch, currentTownshipTick, simulateFarmingLeveling, simulateTownshipProgression } from '../../../estimator-core/src/farming-township-sim.ts';
import { effectivePreservationRatio, masteryFormulaCounts, masteryTokenPoolXpPerAction } from '../../../estimator-core/src/rates.ts';
import { startingXp } from './scenarios.ts';
import { thievingEconomyCycle, thievingEconomyIntervalMs } from '../../../estimator-core/src/skilling-economy-rates.ts';

const farm = 'melvorD:Farming', town = 'melvorD:Township', thief = 'melvorD:Thieving';
const realm = 'melvorD:Melvor';
const fresh: State = { base: 'fresh' }, economy: State = { base: 'economy' }, combat: State = { base: 'combat' };
const capeGuide = 'ghostly-parrot-guide', money = 'money-making', preservation = 'preservation-chance';
const planting = 'farming-training', abyssFarm = 'farming-abyssal-training';
const leveling = 'township-training-leveling', trading = 'township-training-trading', waves = 'township-abyssal-training';
const training = 'thieving-training', abyssThief = 'thieving-abyssal-training';
const gpCode = 'current-gp-comparison.ts:createGpComparisonJob; current-methods.ts:solve';
const farmCode = 'farming-township-sim.ts:currentFarmingCropBatch, simulateFarmingLeveling; current-skill-methods.ts:farmingMethods';
const townCode = 'game-adapter.ts:buildTownship; farming-township-sim.ts:currentTownshipTick, simulateTownshipProgression; items-sim.ts:townHallAdvice';
const thiefCode = 'current-gp-activities.ts:thievingMethods, thievingFailureProfile; skilling-economy-rates.ts:thievingEconomyCycle';
const masteryCode = 'mastery-sim.ts:simulateSkillMastery; rates.ts:masteryTokenPoolXpPerAction';
const supplyCode = 'current-skill-methods.ts:currentSkillMethods; current-methods.ts:producing, solve';
const tradeCode = 'snapshot.ts:BaseItemSnapshot.sources; current-methods.ts:saleValue, producing';
const preserveCode = 'rates.ts:effectivePreservationRatio, effectiveDoublingMultiplier; current-skill-methods.ts:ordinaryActionBatch';
const gpView = 'Current-save GP (idle and manual), before any bank liquidation';
const farmView = 'Farming XP, crop/seed supply, passive Cape hours and skill routes';
const townView = 'Township passive hours, Town Hall advice and recurring tax';
const thiefView = 'Thieving skill routes, pickpocket GP, loot and idle eligibility';
const gpTerms = 'Conditional: table lists minimums, not builds. GP/h uses replenishment, not current-bank liquidation; a maximum is not a guaranteed rate. Expansion entitlements retained; Base Game means methods, not an expansion-free account.';
const farmTerms = 'Melvor plots in parallel; uninterrupted 24 h check-ins. A supplied planting and an independently renewable seed route answer different questions.';
const townTerms = 'Hourly Melvor ticks, not legacy ticks. Current buildings, population, health and season; no implied repairs, worship transitions or construction purchases.';
const thiefTerms = 'Successful picks, including failures and stuns but excluding resupply unless specified. Compare the same checkpoint NPCs. Equipment and consumables supplied, not assumed earned by the route.';
const abyssOnly = 'Abyssal XP, AP, wave or crop progression is not a Base Game Cape or normal 99/120 skill-route goal. Retain transferable effects separately.';
const tier = ['I', 'II', 'III', 'IV'];
type Measure = Variant['measure'];
type Levels = Record<string, number>;
interface Setup {
  levels?: Levels; gear?: Record<string, string>; potions?: Record<string, string>; pool?: Record<string, number>;
  ranks?: Record<string, number>; story?: string; course?: string[]; marks?: Record<string, number>; autoEat?: number;
  prayers?: string[]; astro?: string; poi?: boolean; hp?: number; halls?: number; health?: number; season?: string;
  stock?: Record<string, number>; gp?: number; plots?: boolean; hardcore?: boolean;
}
const upper = { Woodcutting: 99, Fishing: 99, Firemaking: 99, Cooking: 99, Mining: 99, Smithing: 99, Thieving: 99, Farming: 99, Fletching: 99, Crafting: 99, Runecrafting: 99, Herblore: 99, Agility: 99, Summoning: 99, Astrology: 99, Township: 99 };
const late = scenario({ levels: upper });
const parrot = scenario({ levels: upper, gear: { Cape: 'melvorAoD:Ghostly_Parrot' } });
const masteryRows = [
  ['Woodcutting', 'Skillcape for speed despite few token rolls'], ['Cooking', 'Skillcape for more cooks and token rolls'],
  ['Thieving', 'Skillcape for faster attempts and more token rolls'], ['Crafting', 'Skillcape for faster crafting'],
  ['Summoning', 'Skillcape for speed, preservation and tablet yield'], ['Fishing', 'Parrot unless doubled fish matter'],
  ['Firemaking', 'Parrot except when stocking task #17'], ['Mining', 'Parrot if Township supplies coal after 99'],
  ['Smithing', 'Parrot if Township supplies coal after 99'], ['Fletching', 'Parrot unless arrows, bolts or javelins matter'],
  ['Runecrafting', 'Parrot if runes are surplus; expect mastery by 120'], ['Herblore', 'Parrot unless extra potions matter'],
  ['Agility', 'Parrot with short obstacles for token rolls'], ['Astrology', 'Parrot when both dust stocks suffice; mastery may outlast leveling'],
] as const;
const agilityBase = { Agility: 99, Attack: 95, Strength: 95, Defence: 95, Prayer: 95, Firemaking: 80, Woodcutting: 80, Astrology: 70, Herblore: 62, Farming: 60, Mining: 60, Slayer: 60, Thieving: 60 };
const agilityHigh = { Agility: 120, Crafting: 115, Fletching: 115, Smithing: 115, Prayer: 100, Firemaking: 99, Woodcutting: 99, Cooking: 60, Mining: 60, Slayer: 60, Thieving: 60 };
const shortCourse = ['CargoNet', 'RopeJump', 'PitJump', 'CoalStones', 'RooftopRun'];
const longCourse = ['RopeClimb', 'BalanceBeam', 'PipeBalance', 'CaveClimb', 'MountainClimb'];
const farmingCourse = ['CargoNet', 'RopeJump', 'PitJump', 'CoalStones', 'TreeClimb', 'RaftDrifting', 'HeatTrap', 'ALovelyJog'];
const javelin = { Runecrafting: 80, Woodcutting: 90, Fletching: 92, Smithing: 93, Mining: 95, Magic: 95 };
const markLevels = { Leprechaun: 31, Monkey: 16 };
const monkey = { Hitpoints: 27, Thieving: 34, Summoning: 55, Crafting: 10 };
const combo = scenario({ levels: monkey, marks: markLevels }, 'fresh');
const hands = (level: string) => ({ Thieving: `melvorF:Gentle_Hands_Potion_${level}` });
const above = scenario({ levels: { Thieving: 75 } });
const ranks = { LUMBERJACK: 50, SQUIRE: 50, ACOLYTE: 50 };
const crop15 = scenario({ levels: { Farming: 15 } }, 'fresh');
const boosters = ['melvorItA:Golem_Gloves', 'melvorItA:Abyssal_Hourglass_Upright', 'melvorItA:Voidtaker_Amulet', 'melvorAoD:Candelabra_Lit'] as const;
const gp = (slug: string, section: string, text: string, states: State[], fn: Measure, blocker?: string) =>
  entry(money, slug, section, text, gpTerms, gpView, gpCode, ['gp'], states, fn, blocker, 'gp-modifiers.md');
const farmEntry = (slug: string, section: string, text: string, states: State[], fn: Measure, blocker?: string) =>
  entry(planting, slug, section, text, farmTerms, farmView, farmCode, ['routes', 'roadmap'], states, fn, blocker, 'farming.md; non-combat-skills-completion.md');
const townEntry = (slug: string, section: string, text: string, states: State[], fn: Measure, blocker?: string) =>
  entry(leveling, slug, section, text, townTerms, townView, townCode, ['roadmap', 'gp', 'routes'], states, fn, blocker, 'township-economy.md; township-tasks.md');
const steal = (slug: string, section: string, text: string, states: State[], fn: Measure, blocker?: string) =>
  entry(training, slug, section, text, thiefTerms, thiefView, thiefCode, ['routes', 'gp'], states, fn, blocker, 'thieving-targets.md; gp-modifiers.md');
const trade = (slug: string, section: string, text: string, fn: Measure, blocker?: string) =>
  entry(trading, slug, section, text, 'One supplied trade output. No sale of initial bank as recurring income.', 'GP, skill supplies and drops', tradeCode, ['gp'], [economy], fn, blocker);
const noTrading = 'No resource-to-Trader exchange, task/skill trade gates, Trading Post repair or output-per-tick function. Unit prices cannot rank trades per resource or per hour.';
const noBuilding = 'No production chains, storage, repair, worship or build-order controls in the projection. Do not assign a modeled bracket time to the guide’s construction sequence.';
const noAbyss = 'No Abyssal NPCs, hits, food efficiencies or XP route in the Base Game action set. A Melvor control cannot validate Abyssal safety or XP.';
const inventory: Note[] = [
  { stem: capeGuide, claims: [
    ...masteryRows.map(([skill, preference], i) => entry(capeGuide, skill.toLowerCase(), i < 5 ? 'Skillcape when interval or dig chance drives mastery' : 'Ghostly Parrot when extra output is not the goal',
      `${skill}: ${preference}.`, 'Conditional level 99, fresh action mastery, all Base artisan/gathering skills 99. Compare identical material budgets; isolated mastery clock omits sourcing. Parrot and cape occupy the same slot.', 'Mastery to 99, resource byproducts and token rate', masteryCode, ['roadmap'],
      [late, parrot, scenario({ levels: upper, gear: { Cape: `${['Woodcutting', 'Cooking', 'Fishing', 'Firemaking', 'Mining', 'Smithing'].includes(skill) ? 'melvorD' : 'melvorF'}:${skill}_Skillcape` } })],
      c => mastery(c, skill), undefined, 'skill-and-mastery-formulas.md')),
    entry(capeGuide, 'short-obstacles', 'Ghostly Parrot when extra output is not the goal', 'Short courses give more token rolls with Parrot.', 'Same five tiers, equal mastery; already built; not a rebuilding recommendation.', 'Agility tokens/h and GP', masteryCode, ['roadmap', 'gp'], [shortCourse, longCourse].flatMap(course => [false, true].map(on => scenario({ levels: agilityBase, course, ...(on ? { gear: { Cape: 'melvorAoD:Ghostly_Parrot' } } : {}) }))), courseTokens),
    entry(capeGuide, 'archaeology', 'Skillcape when interval or dig chance drives mastery', 'Prefer Archaeology Skillcape until dig chance exceeds 100% without it (guide expects 120), then Parrot.', 'Atlas dig chance, not Base Game item mastery.', 'Museum supply for bank advice', 'bank-slot.ts:computeBankSlotAdvice', ['bank'], [economy], archaeology, 'Bank advice cannot simulate dig chance, excavations or a cape switch at 120.'),
  ], exclusions: [{ section: 'Cartography Skillcape', reason: 'No ordinary item-mastery/token goal. Hex mastery is a different objective; this note provides no hex route.' }] },
  { stem: money, claims: [
    gp('endgame-ita', 'Combat / Endgame ItA', '110–225 billion GP/h, not AP; all three expansions, Summoning 110 and Agility, Attack, Corruption, Hitpoints, Strength 60.', [combat], c => expansion(c, 'Corruption', /Abyssal|Corruption/, 'combat'), 'No Corruption stat or ItA combat encounters; no target, loadout or GP conversion specified.'),
    gp('slayer-coins', 'Combat / Mid-High Level Slayer Coin Farming', '148–480M GP/h, not coins/h. Atlas + Herald, Farming 25, Herblore 68, Strength 70, Prayer 80, Agility 99, Magic 100, HP/Slayer 102, Summoning 110, RC 112, Ranged OR Defence 100, Spider 4/Cyclops 6.', ['Ranged', 'Defence'].map(branch => scenario({ levels: { Farming: 25, Herblore: 68, Strength: 70, Prayer: 80, Agility: 99, Magic: 100, Hitpoints: 102, Slayer: 102, Summoning: 110, Runecrafting: 112, [branch]: 100 }, marks: { Cyclops: 61 } }, 'combat')), slayer, 'No economic conversion of Slayer Coins into the guide’s GP. Spider synergy and expansion Slayer targets are not ordinary Base Game task methods.'),
    gp('base-combat', 'Combat / Base Game Combat', '18M GP/h maximum with HP and Prayer 99 and Magic or Attack 85.', [combat, scenario({ levels: { Attack: 85, Magic: 85 } }, 'combat')], baseCombat),
    gp('vampires', 'Thieving / Thieving Vampires', 'Herald; Thieving 115, Herblore 45, Astrology 70. 15.4–105M GP/h.', [114, 115].map(Thieving => scenario({ levels: { Thieving, Herblore: 45, Astrology: 70 } })), c => expansion(c, 'Thieving', /Vampire/i), 'No Herald vampire target in Base Game Thieving.'),
    gp('leprechaun-monkey', 'Thieving with Leprechaun + Monkey Synergy', '4.6–72M GP/h. HP 27, Thieving 34, Summoning 55, Crafting 10, marks 4 and 3. Target unspecified.', [scenario({ levels: monkey, marks: { Leprechaun: 30, Monkey: 16 } }, 'fresh'), scenario({ levels: monkey, marks: { Leprechaun: 31, Monkey: 15 } }, 'fresh'), combo, scenario({ levels: { Summoning: 55, Crafting: 10 }, marks: markLevels })], synergy),
    gp('meteor-bolts', 'Fletching Meteor Bolts', 'Herald; Fletching 108, Smithing 110, Mining 112. 80M GP/h maximum.', [107, 108].map(Fletching => scenario({ levels: { Fletching, Smithing: 110, Mining: 112 } })), c => expansion(c, 'Fletching', /Meteor.*Bolt/i), 'No Meteor Bolt recipe or its Herald upstream chain.'),
    gp('dragon-javelins', 'Fletching Dragon Javelins with Alt. Magic', '18M GP/h maximum. RC 80, Woodcutting 90, Fletching 92, Smithing 93, Mining/Magic 95.', [scenario({ levels: { ...javelin, Fletching: 91 } }), scenario({ levels: javelin })], dragon, 'Alt. Magic spell and cycle unspecified. Do not compare sale-only revenue as combined income.'),
    ...[false, true].map(high => gp(high ? 'high-agility' : 'base-agility', high ? 'High Level Agility' : 'Base Game Agility', high ? 'Herald 120 Agility, Crafting/Fletching/Smithing 115, Prayer 100, Firemaking/Woodcutting 99 and Cooking/Mining/Slayer/Thieving 60: 16.8–63M GP/h.' : 'Agility 99, Attack/Strength/Defence/Prayer 95, Firemaking/Woodcutting 80, Astrology 70, Herblore 62, Farming/Mining/Slayer/Thieving 60: 1.1–6.3M GP/h.', [shortCourse, longCourse].map(course => scenario({ levels: high ? agilityHigh : agilityBase, course })), c => agilityIncome(c, high), 'No layout supplied. The same two built Base Game prefixes isolate course dependence; no expansion obstacle pricing.')),
    gp('pure-crystal', 'Gathering / Mining Pure Crystal', 'Atlas and Herald; Mining 85, Herblore 53. 4–39.5M GP/h.', [84, 85].map(Mining => scenario({ levels: { Mining, Herblore: 53 } })), c => expansion(c, 'Mining', /Pure Crystal/i), 'No Pure Crystal vein in the captured Base Game rocks.'),
    gp('whales', 'Gathering / Fishing Whales', 'Fishing 95; 310,000–3M GP/h.', [94, 95].map(Fishing => scenario({ levels: { Fishing } })), whales),
    gp('gem-gloves', 'Gathering / Mining with Gem Gloves', 'Mining 50; 306,000–2M GP/h, no ore specified.', [49, 50].map(Mining => scenario({ levels: { Mining } })).concat(economy), gemGloves),
  ], exclusions: [{ section: 'Endgame ItA Abyssal Pieces', reason: 'The ≈943M/h maximum is AP, not GP. Neither current GP nor bank-slot prices accept AP income.' }] },
  { stem: preservation, claims: [
    entry(preservation, 'daggers', 'Compare input use and output yield', 'Expected actions a/(1−r): 120 bars, one per dagger, 80% preservation and no doubling → 600 daggers. Doubling changes output, not actions.', 'Constant probability and recipe; compare an ordinary action with independent cap and doubling sensitivities, not a guaranteed batch count.', 'Smithing material budget, output and XP', preserveCode, ['routes'], [scenario({ stock: { 'melvorD:Bronze_Bar': 120 } }, 'fresh')], daggers, undefined, 'skill-and-mastery-formulas.md'),
    entry(preservation, 'separate-pools', 'Compare input use and output yield / Sources', 'Do not preserve potion charges, equipped tablets, Prayer, Soul Points, Magic runes, ammo or Archaeology excavations as generic crafting inputs.', 'Compare supply vectors at zero and +80 percentage points of artisan preservation, holding dedicated consumption modifiers fixed.', 'Upkeep versus crafting cost', `${supplyCode}; current-gp-activities.ts:summoningSynergyUse`, ['gp'], [combo, combat, scenario({ potions: hands('I') })], separatePreservation, 'No Soul Point or excavation upkeep in Base Game methods; missing consumption is not proof of immunity.'),
    ...['Fletching', 'Herblore'].map(skill => entry(preservation, skill.toLowerCase(), 'Raise the preservation cap', skill === 'Fletching' ? 'Bear + Beaver: 80% → 85% ceiling.' : 'Bear + Fox and Township Herblore Preservation Scroll: +5 points each, 90% together.', 'Compare the current chance with an over-cap input; extra headroom alone grants no chance.', 'Crafting inputs and replenishment', preserveCode, ['routes'], skill === 'Herblore' ? [late, scenario({ levels: upper, gear: { Consumable: 'melvorF:Herblore_Preservation_Scroll' } })] : [late], c => cap(c, skill), 'Bear + Beaver/Fox are absent from the captured synergy effects. Isolate cap arithmetic, not an inferred unlock.', 'skill-and-mastery-formulas.md')),
  ] },
  { stem: planting, claims: [
    farmEntry('planting', 'General planting and seed supply', 'Plant the highest seed in each category; first costs 3 allotment, 2 herb, 1 tree. Compare XP per quantity with fixed tree XP.', [fresh, scenario({ levels: { Farming: 14 } }, 'fresh'), crop15, late], crops),
    farmEntry('compost', 'General planting and seed supply', 'Compost reduces failure; Weird Gloop improves harvest and quantity-based XP.', [crop15, ...['Compost', 'Weird_Gloop'].map(item => scenario({ levels: { Farming: 15 }, stock: { [`melvorD:${item}`]: 1 } }, 'fresh'))], crops, 'No explicit compost choice or supply billing: the harvest model infers Gloop from stock or wealth.'),
    farmEntry('seed-sources', 'General planting and seed supply', 'Compare Bob, Bird Nest Potion plus Woodcutting, and Junior, Adult and Master Farmers for early seed variety, not one seed.', [economy, scenario({ potions: { Woodcutting: 'melvorF:Bird_Nest_Potion_I' } }), combat], seeds),
    farmEntry('herald-seeds', 'Expansion seed and plot access', 'Trees 100+ → Raven Nests; Madremonte 116 for Grove/Banana/Elderwood; Exotic Herb Sacks from Sage 110 or Madremonte; Slayer 100+ alternative.', [scenario({ levels: { Farming: 120, Woodcutting: 100, Thieving: 110, Slayer: 100 } }), scenario({ levels: { Farming: 120, Woodcutting: 100, Thieving: 116, Slayer: 100 } })], heraldSeeds, 'No expansion seed recipes, sack loot or Slayer targets in the Base action catalog. Post-99 skill analysis may still be offered.'),
    farmEntry('plots', 'Expansion seed and plot access', 'Buy additional plots when available. Eight Atlas plots consume 1,340 Giant Clay Pots and 22,720,000 GP across 5/25/55/85.', [late, scenario({ levels: upper, plots: true, gp: 2_280_000 })], plots, 'Compare the already-purchased state to locked plots. Level-inferred capacity is not proof of payment.'),
    farmEntry('generous-harvest', 'General planting / XP and yield boosters', 'Herblore 74, Snape Grass and Carrot seeds; Generous Harvest I/II/III/IV list 10/15/20/30% doubling.', [scenario({ levels: { Farming: 15, Herblore: 73 } }), scenario({ levels: { Farming: 15, Herblore: 74 } }), ...tier.map(i => scenario({ levels: { Farming: 15, Herblore: 74 }, potions: { Farming: `melvorF:Farming_Potion_${i}` } }))], harvestPotion),
    farmEntry('yield', 'XP and yield boosters', 'Deedree +8% XP/doubling and +5% yield; Raft Drifting +10%; normal/superior cape +25/+40% and superior +20% doubling; Ancient Scythe +8% yield/+15% doubling; Seed Pouch −1 allotment seed (minimum one).', [late, scenario({ levels: upper, astro: 'melvorF:Deedree' }), scenario({ levels: upper, gear: { Cape: 'melvorD:Farming_Skillcape' } }), scenario({ levels: { ...upper, Farming: 120 } }), scenario({ levels: { ...upper, Farming: 120 }, gear: { Cape: 'melvorTotH:Superior_Farming_Skillcape' } }), scenario({ levels: upper, gear: { Weapon: 'melvorAoD:Ancient_Scythe' } }), scenario({ levels: upper, gear: { Consumable: 'melvorF:Seed_Pouch' } })], farmBoost),
    farmEntry('agility', 'XP and yield boosters', 'Pit Jump +3%, Tree Climb +4% but −10 points ammo/rune/resource preservation, Raft Drifting +10% base yield, A Lovely Jog +5% but −6% mastery.', [late, ...[3, 5, 6, 8].map(n => scenario({ levels: upper, course: farmingCourse.slice(0, n) }))], farmBoost, 'Prefixes require intervening obstacles. Compare actual combined effects, not the named obstacle in isolation.'),
    farmEntry('pool', 'XP and yield boosters', '95% pool reduces growth interval by 10%.', [94.99, 95].map(p => scenario({ levels: upper, pool: { Farming: p } })), farmBoost),
  ], exclusions: [{ section: 'Farming Relics 3 and 4', reason: 'Ancient Relics-only interval and seed discounts are unavailable in Standard/Hardcore.' }] },
  { stem: abyssFarm, claims: [
    transferable(abyssFarm, 'Abyssal Farming booster reference', 'Compare Golem Gloves (+6% time), upright Hourglass (preservation), Voidtaker (−5% doubling) and lit Candelabra (−3% time) on Melvor crops.'),
    entry(abyssFarm, 'global-interval', 'Crop interval', 'Test Elite Pillar of Expertise and 944 Hexes (−3% each), Harold (−2%) and Zon (−0.1s) separately from the ordinary 95% pool.', 'Isolated interval changes on the same crops, not ownership, stacking, or Abyssal timing.', farmView, farmCode, ['routes'], [late], interval),
  ], exclusions: [{ section: 'XP and harvest / crop interval', reason: `${abyssOnly} No route or node order provided. Exclude A–D XP nodes, corrupted Deedree, Abyssal Scythe, Abyssal XP gear, AB1/2, Abyssal pool, realm-only obstacles/pets and mode-only relics.` }] },
  { stem: leveling, claims: [
    townEntry('progression', 'Aeris resource-first progression to 99 or 120', 'Build production/storage before housing. About 2–3 weeks to 99 then 3–4 more to 120. Buildings 123,948,850 + 220,322,010 GP; 50 statues and 8 halls +850M (1,194,270,860 total).', [fresh, economy, late], progression, noBuilding),
    ...[
      ['shelter', 1, 15, '20 shelters/camps and 4→10–20 workshops before 20 huts; retain Wood.'],
      ['housing', 15, 35, 'Gatherers Hut for health, huts/workshops to 20, 20 pits at 1,500–2,000 Stone, balance Logging/Miners. Leather ≥150/h, Tailor each tick, Food ≥600/h, Arid/Grassland housing to 2,500 population, not Aeris Water docks.'],
      ['worship', 35, 60, '2,500 population opens Jungle, Desert and Snowlands; Houses over Gardens/Taverns. Factory, Logging, medical stock, Worship 28–30% or 50% (None skips Chapels), Bars ≈200/h. Snowlands Field→Clothier→Cottage. Delay cats/hats repairs to 100–110.'],
      ['quarries', 60, 80, 'Food 2–4k/h (7,200 per Large Cottage), Essence 200–300→2k/h. Snowlands then Mountains/Desert quarries, Foundry, education, optional Cemetery versus Herbs/Bars.'],
      ['markets', 80, 99, 'Academies, Markets, housing; save Essence for 100/110. Add Cool Rocks alongside Estate for pets and +5% mastery; leave Repositories until doubled season and Posts until 100–110.'],
    ].map(([slug, lo, hi, text]) => townEntry(String(slug), `Aeris progression / ${lo}–${Number(hi) - 1}`, String(text), [lo === 1 ? fresh : lo === 80 ? economy : scenario({ levels: { Township: Number(lo) } }, 'fresh')], c => stage(c, Number(hi)), noBuilding)),
    townEntry('check-ins', 'General Info and Quick Tips', 'Check daily or more, reserve overnight room and use 10k–75k Casual Task rewards after first clears (Planks/Bars from Dragons Den); avoid overflow, build instead of repair until ≈90. Biomes may give 1.5× or 2× output.', [fresh, combat], tasks, 'Dungeon counts and tasks exist, but no Casual Task schedule, overflow loss, storage, biome output or free-repair transition.'),
    townEntry('health', 'General Info / Health', '75% health means 75% population; heal with Herbs or Potions from level 15.', [economy, scenario({ health: 75 })], health),
    townEntry('town-halls', 'Town Hall income at level 80', 'At level 80 and 40,000 population compare no hall, one and eight. Each costs 100M GP plus 100k Wood/Stone/Bar and 50k Herbs/Potions; 10% tax per hall.', [scenario({ levels: { Township: 79 } }), scenario({ levels: { Township: 80 } }, 'fresh'), economy, scenario({ halls: 1 }), scenario({ halls: 8 })], halls),
    townEntry('discounts', 'Town Hall income / Cost Reduction Boosts', 'Regular/superior Township capes −15/−20%, Aeris statues −25% (Spring doubled), other starters −15%, Haemir −5%, cap −80%; exclude GP construction, not necessarily GP repairs. Markets −25% repairs.', [late, scenario({ levels: upper, gear: { Cape: 'melvorF:Township_Skillcape' } }), scenario({ levels: { Township: 120 }, gear: { Cape: 'melvorTotH:Superior_Township_Skillcape' } }), scenario({ levels: { Astrology: 105 }, astro: 'melvorTotH:Haemir' })], discounts, 'No non-GP building invoice, repairs or statue-stack simulation. Superior Max/Completion list the same discount; check catalog scopes separately.'),
    townEntry('seasons', 'Worship alternatives and optional leveling boosts', 'Spring −25% repairs, +50% happiness and education; Fall/Summer −15/−10%, Eternal Darkness −99%.', [economy, ...['Fall', 'Summer', 'Winter'].map(season => scenario({ season }))], health, 'No repair invoices or worship-locked season transitions.'),
    townEntry('worship-chart', 'Which worship is best?', 'Aeris 916k vs None 742k net GP/tick at 99; Herald 5.27M vs Aeris 4.59M at 120. Bane Nightfall halves Astrology interval, Herald Eclipse cuts respawn 1s. Switch costs 50M, worship buildings and 50% repairs. Food Glacia, Wood/Planks Terran, Essence Ragnar.', [scenario({ levels: { Township: 99 }, halls: 8 }), scenario({ levels: { Township: 120 }, halls: 8 })], worship, 'No worship switch, seasonal average, resource output or repairs; control is gross tax without the chart’s pets, cape or 120 Astrology.'),
    townEntry('xp-boosts', 'XP Boosts and Misc Boosts', 'Haemir +8% XP/production/storage, +5% education/happiness; Ancient Ring or superior Firemaking/Max/Completion cape +8%, regular capes +5%. Malcs Cats +1% doubling and +5% global GP.', [economy, scenario({ gear: { Ring: 'melvorD:Ancient_Ring_Of_Skills' } }), scenario({ levels: { Astrology: 105 }, astro: 'melvorTotH:Haemir' })], townBoosts, 'No storage or building repair effects. Isolate the cape XP percentages from the construction route.'),
  ], exclusions: [{ section: 'Township Master Relic, Relics 2/3, Abyssal 4/5', reason: 'Mode-only health, education, happiness and storage effects.' }] },
  { stem: trading, claims: [
    trade('posts', 'Convert surplus / Sell trader outputs', 'One post only after Warehouses cap, 150 at 100–110: 49.5% discount vs unqualified 16.5%. Aeris Box II 438k→865k GP/tick at 99; III 3.27M→6.43M at 120. Bane leads I. Net chart includes repairs, pets and 120 Astrology, not tax.', posts, noTrading),
    ...['Food', 'Wood', 'Ore', 'Bar', 'Herb', 'Potion'].map(box => trade(`${box.toLowerCase()}-boxes`, 'Sell trader outputs / opening boxes', `Compare selling ${box} Boxes I–III unopened or as contents. Guide favors opening ${box === 'Bar' || box === 'Potion' ? 'all tiers' : box === 'Herb' ? 'II–III' : 'III only'}.`, c => boxes(c, box), 'Tier III contents outside Base catalog; per-box expected GP is independent of Trading Post costs.')),
    trade('healing', 'Convert surplus', 'Prefer Food Box I to II/III for healing per resource. Compare Pig and Wolf secondary use separately.', healing, noTrading),
    trade('secondaries', 'Convert surplus', 'Wood→Ent; Ore/Bar→Mole or Salamander or gear; Potion Boxes for inaccessible potions or Diamond Luck I versus saving Potions for Enhancer after upgrades.', secondaries, noTrading),
    trade('consumables', 'Convert surplus', 'Monster Hunter Scroll for respawn, Quick Burner before Kindling Pouch/II, Scroll Of Essence for mining, Looter Pouch for loot, Gem Preserver for Monkey and three Hinder Scrolls for an idle slot.', consumables, noTrading),
    trade('liquidation', 'Sell trader outputs', 'Food→Dragonbreath Deterer, Wood→Quick Burner, Stone→Gem Finder, Coal→ore, Herbs/Essence/Clothing→Herblore/Runecrafting/Crafting XP scrolls, Potions→Enhancer, Planks→any Burning Scroll. Leather only via Green Dragonhide, else Slayer Blinding Scroll.', liquidation, noTrading),
  ] },
  { stem: waves, claims: [transferable(waves, 'Wave XP gear and building discounts', 'Compare transferable Hourglass, Golem and Voidtaker effects on Melvor skilling, not wave XP.'),
    entry(waves, 'township-capes', 'Building versus wave gear', 'Normal/superior Township capes −15/−20%, Haemir −5%, non-GP cap −80%; Markets and seasons affect repairs.', townTerms, townView, townCode, ['roadmap'], [late, scenario({ levels: upper, gear: { Cape: 'melvorF:Township_Skillcape' } }), scenario({ levels: { Township: 120 }, gear: { Cape: 'melvorTotH:Superior_Township_Skillcape' } })], discounts, 'No wave preparation, Abyssal resource costs or repair bill.'),
  ], exclusions: [{ section: 'Aeris wave progression 1–9 through 50–60', reason: `${abyssOnly} The walls, Fortification, Armour & Weaponry thresholds, Enhancer choices and 20–25 days to 60 refer only to waves.` }, { section: 'Wave XP gear / skills, seasons and relics', reason: 'Wave XP, Skill Tree, Abyssal seasonal resources, mode relics and conflicting Enhancer percentages do not set normal hourly XP.' }] },
  { stem: training, claims: [
    steal('targets', 'Leveling by success-adjusted XP', 'Compare Lumberjack 61, Squire 66, Acolyte 75 with the newest unlock and available alternatives; avoid wasting an extra mastery investment.', [60, 61, 65, 66, 74, 75, 79].map(Thieving => scenario({ levels: { Thieving } })), targets),
    steal('mastery', 'Leveling by success-adjusted XP', 'Invest pool XP to mastery 50+ when switching for stealth, interval and GP.', [above, ...[49, 50].map(rank => scenario({ levels: { Thieving: 75 }, ranks: Object.fromEntries(Object.keys(ranks).map(k => [k, rank])) }))], targets, 'Independent already-trained NPCs, not a free pool purchase. Report pool cost and remaining balance separately.'),
    steal('gear-drops', 'Side targets for Thieving gear and Farming', 'Stay on Golbin Chief for Mask (+20 Stealth) or Bandit Thug for Thiever’s Cape (+25 Stealth, +2% XP).', [economy, scenario({ gear: { Helmet: 'melvorF:Golbin_Mask' } }), scenario({ gear: { Cape: 'melvorF:Thievers_Cape' } })], drops),
    steal('strawberries', 'Side targets for Thieving gear and Farming', 'Return to Bob after higher XP targets unlock; stock Strawberry Seeds for Gentle Hands.', [economy, scenario({ levels: { Herblore: 45 } })], drops),
    steal('pool', 'XP, GP, Stealth', '10% pool adds 3% XP and 30 Stealth; 50% adds 100% GP.', [9.99, 10, 49.99, 50].map(p => scenario({ pool: { Thieving: p } })), thiefBoost),
    steal('gentle-hands', 'Stealth', 'Gentle Hands I–IV adds 15/30/50/75 Stealth.', [economy, ...tier.map(i => scenario({ potions: hands(i) }))], thiefBoost),
    steal('agility', 'XP, GP, Action Time, Stealth', 'Coal Stones +20% GP/−4% XP; Rooftop Run −0.2s/+35 Stealth/+3% XP/+20% GP; Rooftop Climb +75 Stealth/+50% GP/−30 points doubling.', [economy, ...[3, 4, 5].map(n => scenario({ levels: agilityBase, course: shortCourse.slice(0, n) }))], thiefBoost, 'Rooftop Climb is not a Base course candidate. Compare its transferable modifier components separately.'),
    steal('ko-hideout', 'XP, Action Time, Stealth', 'Ko −5% interval/+50 Stealth/+8% XP; occupy Bandit Hideout +25 Stealth/−0.1 s.', [economy, scenario({ levels: { Astrology: 70 }, astro: 'melvorF:Ko' }), scenario({ poi: true })], thiefBoost),
    steal('rings', 'XP, GP', 'Ancient Ring of Skills +8% non-combat XP versus Aorpheat +100% GP or Signet Ring of Corrupted Souls +150% GP. Do not multiply sales by pickpocket bonuses.', [economy, ...['melvorD:Ancient_Ring_Of_Skills', 'melvorD:Aorpheats_Signet_Ring', 'melvorItA:Signet_Ring_of_Corrupted_Souls'].map(Ring => scenario({ gear: { Ring } }))], thiefBoost),
    steal('capes', 'XP, GP, Action Time, Stealth', 'Thieving/Max/Completion cape −0.5s/+150 Stealth/+100% GP; superior −0.8s/+270/+150% and Melvor-only avoidance.', [late, scenario({ levels: upper, gear: { Cape: 'melvorF:Thieving_Skillcape' } }), scenario({ levels: { Thieving: 120 } }), scenario({ levels: { Thieving: 120 }, gear: { Cape: 'melvorTotH:Superior_Thieving_Skillcape' } })], thiefBoost, 'Compare matching Max and Completion modifier records; not the cost to earn those capes.'),
    steal('auto-eat', 'Food and Auto Eat for unsuccessful attempts', 'Bring food below 100% success. Compare post-DR maximum to Auto Eat; HP and armor matter. Separate unattended from manual and lethal.', [scenario({ levels: { Thieving: 75 } }, 'fresh'), economy, ...[1, 2, 3].map(autoEat => scenario({ autoEat })), scenario({ autoEat: 2, hardcore: true }), scenario({ autoEat: 2, levels: { Hitpoints: 99 } }), scenario({ autoEat: 2, gear: { Platebody: 'melvorD:Dragon_Platebody_T_G' }, levels: { Defence: 60 } })], safety),
    steal('gloves', 'Food / Stealth', 'Thieving Gloves are optional; Gloves of Silence add +50 Stealth and −0.1s.', [economy, ...['melvorF:Thieving_Gloves', 'melvorF:Gloves_of_Silence'].map(Gloves => scenario({ gear: { Gloves } }))], thiefBoost),
    steal('prayers', 'Food and Auto Eat', 'Protect Item plus Safeguard or Stone Skin with sufficient Prayer, reportedly without Prayer Point cost.', [scenario({ levels: { Prayer: 99 }, autoEat: 2 }), ...['Safeguard', 'Stone_Skin'].map(p => scenario({ levels: { Prayer: 99 }, autoEat: 2, prayers: ['Protect_Item', p] }))], safety, 'No item-loss/death or prayer drain model for Thieving. Absence of an input is not verification of free prayers.'),
  ], exclusions: [{ section: 'Calculators', reason: 'External outdated/experimental sheets are outside the fixed local snapshot.' }, { section: 'Thieving Relic 3', reason: 'Ancient Relics-only +50% GP.' }] },
  { stem: abyssThief, claims: [
    entry(abyssThief, 'entry-kit', 'Entry survival and fast pickpocketing', 'Pre-entry speed stack: superior cape, Rooftop Run, Ko, Gloves of Silence, Bandit Hideout. About 1 vs 3 seconds/attempt. Compare mask, shorts, Sneak-Ers, gloves, Hunter’s Journal, Gentle Hands IV versus Silent Thief IV, Chapeau, lit Candelabra vs Masquerade and later Silent Top/Skeleton Key.', thiefTerms, thiefView, thiefCode, ['gp', 'routes'], entryKits(), thiefBoost, noAbyss, 'thieving-targets.md'),
    transferable(abyssThief, 'Rare drops for Abyssal XP or AP', 'Golem Gloves (+6% interval; conflicting +6.6% vs +13% AXP), Hourglass and Voidtaker affect normal methods too; do not apply the AXP percentages as ordinary XP.'),
  ], exclusions: [{ section: 'Abyssal entry survival, familiars and skill tree', reason: `${noAbyss} Abyssal Leprechaun/Bear, alternate partners, food penalties, unwearable Grappling Hook, realm checkpoint and obstacles do not define a Melvor route.` }, { section: 'Rare drops for Abyssal XP or AP', reason: 'AP amulets, XP-only Shade Key/Gem and Lost Ring, rare acquisition order, corrupted Ko, scroll, Enhancer, relics and node XP are expansion-only objectives.' }] },
];

export const notes: Note[] = inventory;

/** Each variant changes the decoded save before the timed overview is constructed. */
function scenario(options: Setup, base: State['base'] = 'economy'): State {
  return {
    base,
    changes: JSON.stringify(options),
    prepare(save, catalog) {
      if (options.hardcore) save.header.gameMode = save.gameMode = 'melvorF:Hardcore';
      for (const [name, level] of Object.entries(options.levels ?? {})) {
        const skill = save.skills[`melvorD:${name}`];
        if (!skill) throw new Error(`Missing ${name}`);
        skill.unlocked = true; skill.xp = startingXp(level);
      }
      if (options.gp !== undefined) {
        save.header.gp = options.gp;
        if (save.currencies['melvorD:GP']) save.currencies['melvorD:GP'].quantity = options.gp;
      }
      const set = save.combat.player.equipmentSets[save.combat.player.equipmentSet] ?? save.combat.player.equipmentSets[0];
      if (!set) throw new Error('Missing equipment set');
      for (const [name, item] of Object.entries(options.gear ?? {})) {
        if (!catalog.allItemModifiers[item] && !catalog.data.items.some(entry => entry.id === item)) throw new Error(`Missing ${item}`);
        const id = `melvorD:${name}`;
        const slot = set.equipment.find(entry => entry.slot === id);
        if (slot) Object.assign(slot, { equipped: true, item, quantity: 1 });
        else set.equipment.push({ slot: id, equipped: true, item, quantity: 1, quickEquip: [] });
        save.stats.items[item] = { ...(save.stats.items[item] ?? {}), TimesFound: 1 };
        if (item === 'melvorF:Thieving_Gloves') save.itemCharges[item] = 2000;
      }
      for (const [name, item] of Object.entries(options.potions ?? {})) save.potions.active[`melvorD:${name}`] = { item, charges: 10000 };
      if (options.prayers) set.prayers = options.prayers.map(id => `melvorF:${id}`);
      if (options.autoEat) for (const id of ['I', 'II', 'III'].slice(0, options.autoEat)) save.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${id}`] = 1;
      for (const [name, percent] of Object.entries(options.pool ?? {})) {
        const sk = save.skills[`melvorD:${name}`], template = catalog.skillTemplates.find(entry => entry.name === name);
        if (!sk?.mastery || !template?.baseMasteryPoolCap) throw new Error(`Missing ${name} pool`);
        sk.mastery.masteryPool[realm] = template.baseMasteryPoolCap * percent / 100;
      }
      if (options.ranks) {
        const sk = save.skills[thief];
        if (!sk?.mastery) throw new Error('Missing Thieving mastery');
        for (const [id, rank] of Object.entries(options.ranks)) sk.mastery.actionMastery[`melvorF:${id}`] = startingXp(rank);
      }
      if (options.stock) {
        const tab = save.bank.tabs[0]; if (!tab) throw new Error('Missing bank');
        for (const [id, qty] of Object.entries(options.stock)) tab[id] = qty;
      }
      if (options.marks) {
        const sk = save.skills['melvorD:Summoning']; if (!sk?.skillSpecific) throw new Error('Missing Summoning state');
        const marks = (sk.skillSpecific.marksUnlocked ?? {}) as Record<string, number>;
        for (const [id, qty] of Object.entries(options.marks)) {
          const mark = `melvorF:${id}`;
          marks[mark] = qty;
          const tablet = catalog.summoningTemplates.find(item => item.id === mark)?.productItemId;
          if (qty > 1 && tablet) save.stats.items[tablet] = { ...(save.stats.items[tablet] ?? {}), TimesFound: 1 };
        }
        sk.skillSpecific.marksUnlocked = marks;
      }
      if (options.course) {
        const sk = save.skills['melvorD:Agility']; if (!sk?.skillSpecific) throw new Error('Missing Agility state');
        const courses = (sk.skillSpecific.courses ?? {}) as Record<string, unknown>;
        courses[realm] = { builtObstacles: Object.fromEntries(options.course.map((id, i) => [String(i), `melvorF:${id}`])), builtPillars: {} };
        sk.skillSpecific.courses = courses;
      }
      if (options.astro) {
        const sk = save.skills['melvorD:Astrology'], template = catalog.astrologyTemplates.find(item => item.id === options.astro);
        if (!sk?.skillSpecific || !template || !sk.mastery) throw new Error(`Missing constellation or mastery ${options.astro}`);
        sk.mastery.actionMastery[template.id] = startingXp(99);
        const actions = (sk.skillSpecific.actions ?? []) as Array<{ recipe?: string; standardModsBought?: number[]; uniqueModsBought?: number[] }>;
        sk.skillSpecific.actions = [...actions.filter(a => a.recipe !== options.astro), { recipe: options.astro, standardModsBought: template.standardModifiers.map(s => s.maxCount), uniqueModsBought: template.uniqueModifiers.map(s => s.maxCount) }];
      }
      if (options.poi) {
        const sk = save.skills['melvorAoD:Cartography'], poi = catalog.cartographyPois['melvorAoD:BanditHideout'];
        if (!sk?.skillSpecific || !poi || poi.q === undefined || poi.r === undefined || !poi.mapId) throw new Error('Missing POI');
        const maps = (sk.skillSpecific.worldMaps ?? {}) as Record<string, unknown>;
        maps[poi.mapId] = { position: [poi.q, poi.r], pois: { [poi.id]: { discovered: true } } };
        sk.skillSpecific.worldMaps = maps;
      }
      if (options.plots) {
        const sk = save.skills[farm]; if (!sk?.skillSpecific) throw new Error('Missing plots');
        const plots = (sk.skillSpecific.plots ?? {}) as Record<string, { state?: number }>;
        for (const [kind, start, end] of [['AllotmentPlot', 16, 19], ['HerbPlot', 13, 16]] as const) for (let i = start; i <= end; i++) plots[`melvorAoD:${kind}${i}`] = { state: 1 };
        sk.skillSpecific.plots = plots;
      }
      if (options.halls !== undefined || options.health !== undefined || options.season) {
        const sk = save.skills[town]; if (!sk?.skillSpecific) throw new Error('Missing town');
        const data = sk.skillSpecific as { townData?: { health?: number; season?: string }; biomes?: Record<string, { buildingsBuilt?: Record<string, number>; buildingEfficiency?: Record<string, number> }> };
        data.townData ??= {};
        if (options.health !== undefined) data.townData.health = options.health;
        if (options.season) data.townData.season = `melvorF:${options.season}`;
        if (options.halls !== undefined) {
          const b = data.biomes?.['melvorF:Grasslands']; if (!b) throw new Error('Missing Grasslands');
          b.buildingsBuilt ??= {}; b.buildingEfficiency ??= {};
          b.buildingsBuilt['melvorF:Town_Hall'] = options.halls; b.buildingEfficiency['melvorF:Town_Hall'] = 100;
        }
      }
    },
    verify(snapshot) {
      for (const [name, expected] of Object.entries(options.levels ?? {})) {
        const actual = snapshot.skills[`melvorD:${name}`]?.virtualLevel;
        if (actual !== expected) throw new Error(`${name}: expected ${expected}, got ${actual}`);
      }
      for (const item of Object.values(options.gear ?? {})) {
        if (!snapshot.items[item]) return `Adapter does not expose equipped ${item} in the Base Game item snapshot; inspect reconstructed modifiers.`;
        if (!snapshot.items[item]!.equipped) throw new Error(`${item} was not equipped`);
      }
      if (options.halls !== undefined && snapshot.townHallCount !== options.halls) throw new Error('Town Hall count lost');
      if (options.health !== undefined && snapshot.townshipCatalog?.healthPct !== options.health) throw new Error('Township health lost');
      if (options.hardcore && !snapshot.isHardcore) throw new Error('Hardcore mode lost');
      for (const [id, rank] of Object.entries(options.ranks ?? {})) if (snapshot.skills[thief]?.masteryActions.find(a => a.id === `melvorF:${id}`)?.masteryLevel !== rank) throw new Error(`${id} mastery lost`);
      for (const [name, item] of Object.entries(options.potions ?? {})) if (snapshot.activePotions?.[`melvorD:${name}`]?.itemId !== item) throw new Error(`${name} potion lost`);
      for (const [name, count] of Object.entries(options.marks ?? {})) if (snapshot.summoningMarkCounts[`melvorF:${name}`] !== count) throw new Error(`${name} mark count lost`);
      for (const name of options.course ?? []) if (!snapshot.agilityBuiltObstacleIds.includes(`melvorF:${name}`)) throw new Error(`${name} obstacle lost`);
      if (options.astro && options.astro.startsWith('melvorF:') && !((snapshot.astrologyPurchasedLevels[options.astro] ?? 0) > 0)) throw new Error(`${options.astro} constellation upgrades lost`);
    },
  };
}
function entry(stem: string, slug: string, section: string, claim: string, assumptions: string, output: string, code: string, phases: Claim['phases'], states: State[], measure: Measure, blocker?: string, evidence?: string): Claim {
  return { id: `${stem}:${slug}`, section, claim, assumptions, output, code, phases, variants: states.map((state, i) => ({ label: `${state.base} ${state.changes ?? 'unchanged'} [${i + 1}]`, state, measure })), ...(blocker ? { blocker } : {}), ...(evidence ? { evidence } : {}) };
}
function fmt(n: number): string { return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 3 }) : 'nonfinite'; }
function pickText(pick?: GpPick): string { return pick ? `${pick.name}: ${fmt(pick.gpPerHour)} GP/h; ${pick.setup.join('; ')}` : 'none'; }
function visible(c: Context, name?: string): string {
  const gp = c.timed.plan.gpComparison, row = gp?.rows.find(r => r.skillId === `melvorD:${name}`);
  const route = c.timed.skills.find(r => r.skillId === `melvorD:${name}`);
  return `timed GP=${c.timed.phases.gp}, routes=${c.timed.phases.routes}; active ${pickText(gp?.active)}; passive ${pickText(gp?.passive)}${row ? `; ${name} direct ${pickText(row.direct)}, best ${pickText(row.best)}, ${row.reason ?? ''}` : ''}; ${route?.targets.map(t => `${t.level}: ${t.currentStock?.steps[0]?.action ?? t.currentStock?.blockedBy ?? 'no current-stock step'}`).join('; ') ?? ''}${gp?.searchStopped ? `; GP stopped ${gp.searchStopped.evaluatedMethods}/${gp.searchStopped.totalMethods}` : ''}`;
}
function focused(c: Context): string {
  const gp = c.focused.gpComparison;
  return gp ? `focused active ${pickText(gp.active)}; passive ${pickText(gp.passive)}${gp.searchStopped ? `; stopped ${gp.searchStopped.evaluatedMethods}/${gp.searchStopped.totalMethods}` : ''}` : 'focused GP unavailable';
}
interface Resolved { rate: number; supply: CurrentSupplyPlan }
function resolved(c: Context, method: CurrentMethod): Resolved | undefined {
  if (Object.keys(method.inputs).some(id => id.startsWith('unresolved:'))) return undefined;
  let best: Resolved | undefined;
  for (const supply of finishSupplySearch(c.methods.solve(method, { economy: true, manual: true }))) {
    if (!(supply.batchHours > 0) || supply.steps.some(s => Object.keys(s.method.inputs).some(id => id.startsWith('unresolved:')))) continue;
    const rate = (supply.gp + c.methods.saleValue(supply.stock, 'recurring') - supply.gpCost) / supply.batchHours;
    if (Number.isFinite(rate) && (!best || rate > best.rate)) best = { rate, supply };
  }
  return best;
}
function describeMethod(c: Context, m: CurrentMethod, solve = false): string {
  const route = solve ? resolved(c, m) : undefined, vector = (v: Quantities) => Object.entries(v).map(([id, n]) => `${id} ${fmt(n)}`).join(', ') || 'none';
  return `${m.name} [${m.id}; ${m.idleSafe ? 'idle-safe' : m.manualReason ?? 'manual'}]; ${fmt(m.hours)}h/batch; XP ${vector(m.xp)}; GP ${fmt(m.gp)}, output sales ${fmt(c.methods.saleValue(m.outputs, 'recurring'))}, GP cost ${fmt(m.gpCost)}; outputs ${vector(m.outputs)}, inputs ${vector(m.inputs)}${route ? `; recurring ${fmt(route.rate)} GP/h over ${fmt(route.supply.batchHours)}h; active ${fmt(route.supply.activeHours)}h, passive ${fmt(route.supply.passiveHours)}h, starting GP ${fmt(route.supply.startingGp)}; ${route.supply.steps.map(s => `${s.method.name}×${fmt(s.batches)}`).join(' → ')}` : solve ? '; recurring supply unresolved' : ''}`;
}
function bySkill(c: Context, name: string): readonly CurrentMethod[] { return c.methods.forSkill(`melvorD:${name}`); }
function findMethods(c: Context, name: string, pattern: RegExp): CurrentMethod[] { return bySkill(c, name).filter(m => pattern.test(`${m.id} ${m.name}`)); }
function describeList(c: Context, methods: readonly CurrentMethod[], max = 20, solve = false): string {
  return methods.length ? methods.slice(0, max).map(m => describeMethod(c, m, solve)).join(' | ') + (methods.length > max ? ` | ${methods.length - max} further variants omitted` : '') : 'No eligible modeled method.';
}
function skill(c: Context, name: string): SkillSnapshot {
  const sk = c.snapshot.skills[`melvorD:${name}`]; if (!sk) throw new Error(`Missing ${name} snapshot`); return sk;
}
function report(c: Context, result: string, name?: string, comparison?: string, reason?: string, issue: Observation['issue'] = 'coverage'): Observation {
  return { result, planner: visible(c, name), ...(comparison ? { comparison } : {}), ...(reason ? { issue, reason } : {}) };
}

function mastery(c: Context, name: string): Observation {
  const sk = skill(c, name);
  const plan = simulateSkillMastery({ snapshot: c.snapshot, skill: sk, mods: emptySimModifiers(), unitHours: new Map(), dailyUptimeHours: c.config.dailyUptimeHours }).plan;
  const count = masteryFormulaCounts(sk);
  const token = masteryTokenPoolXpPerAction({ realmUnlockedActions: count.unlockedActions, offItemChancePct: c.snapshot.globalModifiers.offItemChancePct, baseMasteryPoolCap: sk.baseMasteryPoolCap, flatMasteryTokens: c.snapshot.globalModifiers.flatMasteryTokens });
  const sample = bySkill(c, name).find(m => m.masteryByAction && m.hours > 0);
  return report(c, `${name}: ${plan.supplyWarning ? `time unavailable: ${plan.supplyWarning}` : `${fmt(plan.totalActiveHours)} active h, ${fmt(plan.totalWallHours)} wall h, ${fmt(plan.totalGatherHours)} gather h`}, ${plan.remainingActionsCount} actions; ${plan.nextActionSummary}; ${plan.poolSummary}; off-item ${fmt(c.snapshot.globalModifiers.offItemChancePct)}%, token pool ${fmt(token)} XP/action. ${sample ? describeMethod(c, sample) : 'No current action.'}`, name, 'Separate timed cape states. Component mastery assumes current modifiers and supplied inputs; it is not a discrete upstream ledger.', plan.supplyWarning ?? (name === 'Summoning' ? 'Captured cape has preservation, charge preservation and tablet output but no interval modifier.' : undefined));
}
function courseTokens(c: Context): Observation {
  const m = bySkill(c, 'Agility').find(m => m.id.endsWith(':built-course')), sk = skill(c, 'Agility');
  if (!m) return report(c, 'No eligible built course.', 'Agility', undefined, 'All selected tiers must be eligible.');
  const token = masteryTokenPoolXpPerAction({ realmUnlockedActions: masteryFormulaCounts(sk).unlockedActions, offItemChancePct: c.snapshot.globalModifiers.offItemChancePct, baseMasteryPoolCap: sk.baseMasteryPoolCap, flatMasteryTokens: c.snapshot.globalModifiers.flatMasteryTokens });
  const rolls = Object.keys(m.masteryByAction ?? {}).length;
  return report(c, `${describeMethod(c, m)}; ${rolls} obstacles/cycle, ${fmt(token * rolls / m.hours)} token pool XP/h.`, 'Agility', focused(c), 'Partial already built course; rebuilding costs excluded.');
}
function archaeology(c: Context): Observation {
  return report(c, `Bank advice ${JSON.stringify(c.bank)}.`, undefined, undefined, 'No Archaeology dig chance or Cape switch model.');
}
function expansion(c: Context, name: string, pattern: RegExp, kind = 'skill'): Observation {
  const sk = c.snapshot.skills[`melvorD:${name}`], matches = c.methods.candidates.filter(m => pattern.test(`${m.id} ${m.name}`));
  return report(c, `${name} virtual ${sk?.virtualLevel ?? 'absent'}, modeled ${sk?.level ?? 'absent'}; ${kind} matches: ${describeList(c, matches)}.`, name, focused(c), 'Expansion activity and stated maximum are not represented.');
}
function slayer(c: Context): Observation {
  return report(c, `Slayer candidate methods: ${describeList(c, c.methods.candidates.filter(m => /slayer/i.test(m.id)), 8)}; marks ${JSON.stringify(c.snapshot.summoningMarkCounts)}.`, 'Slayer', focused(c), 'Unspecified target and expansion economics prevent reproducing the guide rate.');
}
function baseCombat(c: Context): Observation {
  const methods = c.methods.candidates.filter(m => m.id.startsWith('combat:') && /:magic:|:melee:/.test(m.id));
  const ranked = methods.map(method => ({ method, route: resolved(c, method) })).filter((x): x is { method: CurrentMethod; route: Resolved } => !!x.route).sort((a, b) => b.route.rate - a.route.rate);
  return report(c, `${methods.length} eligible owned combat variants; ${ranked.slice(0, 5).map(x => describeMethod(c, x.method, true)).join(' | ') || 'none replenishable'}. Guide maximum 18M GP/h.`, 'Attack', focused(c), 'No target or loadout supplied; these are conditional comparisons.');
}
function synergy(c: Context): Observation {
  const methods = bySkill(c, 'Thieving').filter(m => m.id.includes('leprechaun-monkey'));
  const ranked = methods.map(method => ({ method, route: resolved(c, method) })).filter((x): x is { method: CurrentMethod; route: Resolved } => !!x.route).sort((a, b) => b.route.rate - a.route.rate);
  return report(c, `Unlocked synergies ${JSON.stringify(c.snapshot.unlockedSummoningSynergies)}; ${methods.length} eligible. ${ranked.slice(0, 4).map(x => describeMethod(c, x.method, true)).join(' | ') || 'No fully replenishable route.'}`, 'Thieving', `${focused(c)}. Tablet and food resupply included; 15× common-sale GP is not affected by item doubling.`, !methods.length ? 'Marks, Summoning level or target eligibility prevent this variant.' : undefined);
}
function dragon(c: Context): Observation {
  return report(c, `Fletching ${skill(c, 'Fletching').virtualLevel}; ${describeList(c, findMethods(c, 'Fletching', /Dragon.Javelin/i), 8, true)}. Magic ${describeList(c, bySkill(c, 'Magic').filter(m => /javelin|superheat|alchemy/i.test(m.name)), 6, true)}.`, 'Fletching', focused(c), 'Spell and production cycle unspecified; do not sum independent routes.');
}
function agilityIncome(c: Context, high: boolean): Observation {
  return report(c, `Agility ${skill(c, 'Agility').virtualLevel}; ${describeList(c, bySkill(c, 'Agility').filter(m => m.id.endsWith(':built-course')), 4, true)}.`, 'Agility', focused(c), `${high ? 'Herald obstacles are not in the Base catalog. ' : ''}Only an already built partial course; guide did not supply a layout.`);
}
function whales(c: Context): Observation {
  const m = findMethods(c, 'Fishing', /Whale/i);
  return report(c, `Fishing ${skill(c, 'Fishing').virtualLevel}; ${describeList(c, m, 6, true)}. Guide 310,000–3M GP/h.`, 'Fishing', focused(c), !m.length ? 'Whales require level 95 and area access.' : undefined);
}
function gemGloves(c: Context): Observation {
  const ranked = findMethods(c, 'Mining', /gem.gloves/i).map(method => ({ method, route: resolved(c, method) })).filter((x): x is { method: CurrentMethod; route: Resolved } => !!x.route).sort((a, b) => b.route.rate - a.route.rate);
  return report(c, `Mining ${skill(c, 'Mining').virtualLevel}; ${ranked.slice(0, 5).map(x => describeMethod(c, x.method, true)).join(' | ') || 'no resolved ore supply'}. Replacement is purchased in 2,000-charge packs for 500,000 GP; charge inputs and starting GP are included in the resolved supply route.`, 'Mining', focused(c), 'The guide does not name an ore. Charged Gem Gloves add to the normal gem chance rather than adding another roll.');
}
function daggers(c: Context): Observation {
  const m = findMethods(c, 'Smithing', /Bronze.Dagger/i)[0];
  return report(c, `120 bars: 120 expected actions at 0%, 600 at 80%; with 100% doubling, 1,200 outputs but still 600 actions. Current method ${m ? describeMethod(c, m) : 'unavailable'}.`, 'Smithing', 'Finite saved stock uses whole-production constraints; expectation is not a guarantee.');
}
function cap(c: Context, name: string): Observation {
  const sk = skill(c, name), m = bySkill(c, name).find(method => Object.keys(method.inputs).length > 0);
  const values = [0, 5, 10].map(b => `${80 + b}% cap: current chance ${fmt(effectivePreservationRatio(sk.preservationPct, b) * 100)}%, hypothetical 100% chance ${fmt(effectivePreservationRatio(100, b) * 100)}%`).join('; ');
  return report(c, `Current ${fmt(sk.preservationPct)}% chance, ${fmt(sk.preservationCapPct)}% cap. ${values}. ${m ? describeMethod(c, m) : 'No recipe.'}`, name, undefined, 'Cap probes are hypothetical arithmetic, not a synergy unlock.');
}
function separatePreservation(c: Context): Observation {
  const methods = c.methods.candidates.filter(m => /leprechaun-monkey|combat:|Potion/.test(m.id)).slice(0, 6);
  return report(c, `Dedicated-use methods: ${describeList(c, methods, 6)}. Generic artisan preservation does not apply to tablet charges, potion charges, prayers, ammunition or combat runes.`, 'Herblore', undefined, 'No Soul Point or excavation upkeep model; absent inputs are not proof of immunity.');
}

function crops(c: Context): Observation {
  const sk = skill(c, 'Farming'), methods = bySkill(c, 'Farming');
  const rows = methods.map(m => ({ m, xp: (m.xp[farm] ?? 0) / m.hours })).sort((a, b) => b.xp - a.xp);
  const route = simulateFarmingLeveling(c.snapshot, sk, emptySimModifiers(), 99, c.config.dailyUptimeHours);
  const perCategory = ['Allotment', 'Herb', 'Tree'].map(cat => {
    const actions = sk.masteryActions.filter(a => a.category?.endsWith(cat) && a.levelReq <= sk.level).sort((a, b) => b.levelReq - a.levelReq);
    const highest = actions[0], method = highest && methods.find(m => m.id.endsWith(highest.id));
    const best = rows.find(row => row.m.setup.some(s => s.includes(cat)));
    const batch = highest ? currentFarmingCropBatch(c.snapshot, sk, highest, emptySimModifiers(), c.config.dailyUptimeHours) : undefined;
    return `${cat} highest ${highest?.name ?? 'none'}; ${method ? describeMethod(c, method) : 'no method'}; metrics ${JSON.stringify(batch)}; best XP/h ${best ? `${best.m.name} ${fmt(best.xp)}` : 'none'}`;
  });
  return report(c, `Farming level ${sk.virtualLevel}; ${perCategory.join(' | ')}; projected 99 ${route.blocker !== undefined ? `unavailable: ${route.blocker}` : `${fmt(route.wallHours)} wall h / ${fmt(route.activeHours)} attention h`}.`, 'Farming', 'Current batches require full seed cost on captured empty plots, not an assumed seed return or acquisition. Passive categories are parallel; do not add their durations.', route.blocker);
}
function seeds(c: Context): Observation {
  const ids = ['melvorD:Strawberry_Seed', 'melvorD:Carrot_Seeds', 'melvorD:Snape_Grass_Seed', 'melvorD:Bird_Nest'];
  const out = ids.map(id => `${id}: ${describeList(c, c.methods.producing(id).filter(m => /Farmer|Bob|Woodcutting/i.test(`${m.name} ${m.id}`)), 8)}`);
  const bob = findMethods(c, 'Thieving', /Bob.the.Farmer/i);
  return report(c, `${out.join(' | ')}; Bob ${describeList(c, bob, 4)}.`, 'Farming', 'Compare outputs per batch and elapsed time; combat targets can have different safety and per-seed availability.', 'Bird Nest opening and potion supply must be resolved before making a variety-per-hour claim.');
}
function heraldSeeds(c: Context): Observation {
  return report(c, `Woodcutting ${skill(c, 'Woodcutting').virtualLevel}, Thieving ${skill(c, 'Thieving').virtualLevel}, Slayer ${skill(c, 'Slayer').virtualLevel}; ${describeList(c, c.methods.candidates.filter(m => /Sage|Madremonte|Raven.Nest/i.test(m.name)))}.`, 'Farming', undefined, 'No Herald trees, sacks, NPCs or Slayer targets in Base catalog.');
}
function plots(c: Context): Observation {
  const sk = skill(c, 'Farming');
  const potatoes = sk.masteryActions.find(a => a.id === 'melvorD:Potatoes');
  const batch = potatoes && currentFarmingCropBatch(c.snapshot, sk, potatoes, emptySimModifiers(), c.config.dailyUptimeHours);
  return report(c, `Recorded plots ${JSON.stringify(c.snapshot.farmingPlotsByCategory)}, total ${c.snapshot.farmingPlotCount}; potatoes batch ${JSON.stringify(batch)}; Atlas total 1,340 pots + 22,720,000 GP; current GP ${fmt(c.snapshot.gp)}.`, 'Farming', `Bank advice ${JSON.stringify(c.bank)}.`, 'Only captured empty plots can be planted; occupancy, unlock costs and later harvests require separate accounting.');
}
function farmBoost(c: Context): Observation {
  const sk = skill(c, 'Farming');
  const ids = ['melvorD:Potatoes', 'melvorD:Oak_Logs', 'melvorD:Garum_Herb'];
  const rows = ids.map(id => {
    const act = sk.masteryActions.find(a => a.id === id);
    return `${id}: ${act ? JSON.stringify(currentFarmingCropBatch(c.snapshot, sk, act, emptySimModifiers(), c.config.dailyUptimeHours)) : 'not found'}`;
  });
  return report(c, `Farming XP ${fmt(sk.xpModPct)}%, mastery ${fmt(sk.masteryXpModPct)}%, doubling ${fmt(sk.doublingPct)}%, yield ${fmt(sk.primaryQtyPct)}%, interval ${fmt(sk.intervalModPct)}% + ${fmt(sk.flatIntervalModMs)}ms; ${rows.join(' | ')}.`, 'Farming', 'Different states equip one alternative at a time. Yield, crop time and XP are direct current batches; sourcing and opportunity costs remain separate.');
}
function harvestPotion(c: Context): Observation {
  const pot = findMethods(c, 'Herblore', /Generous.Harvest|Farming.Potion/i);
  return report(c, `${farmBoost(c).result} Potion recipe: ${describeList(c, pot, 8, true)}. Active ${JSON.stringify(c.snapshot.activePotions)}.`, 'Farming', 'Potion consumption is upstream of sustained harvests; tiers are distinct states.', !pot.length ? 'Recipe is locked at Herblore 74 or its ingredients are not renewable.' : undefined);
}
function interval(c: Context): Observation {
  const sk = skill(c, 'Farming');
  const rows = sk.masteryActions.filter(a => a.levelReq <= sk.level).map(a => ({
    name: a.name,
    batch: currentFarmingCropBatch(c.snapshot, sk, a, emptySimModifiers(), c.config.dailyUptimeHours),
  }));
  return report(c, `Current interval modifier ${fmt(sk.intervalModPct)}% and ${fmt(sk.flatIntervalModMs)}ms. Eligible crop batches: ${JSON.stringify(rows)}.`, 'Farming', undefined, 'The Pillar, Hex, Harold and Zon are not set up as owned, separately decoded controls, so this baseline does not establish their effects or combined ownership.');
}
function transferable(stem: string, section: string, claim: string): Claim {
  const states = [economy, ...boosters.map(id => scenario({ gear: { [id.includes('Gloves') ? 'Gloves' : id.includes('Amulet') ? 'Amulet' : 'Weapon']: id } }))];
  return entry(stem, 'transferable', section, claim, 'Current normal-realm comparison; expansion gear is granted and equipped, not acquired.', 'Normal skilling and resource rates', `${supplyCode}; ${farmCode}`, ['routes', 'gp'], states, c => {
    const methods = [findMethods(c, 'Mining', /Iron|Coal/i)[0], findMethods(c, 'Farming', /Potatoes/i)[0], findMethods(c, 'Thieving', /Acolyte/i)[0]].filter((m): m is CurrentMethod => !!m);
    return report(c, `${describeList(c, methods, 4)}; equipped normal-realm modifiers: global interval effects reflected in method batches.`, 'Farming', focused(c), 'Expansion-only AXP/AP and wave performance remain unmeasured.');
  });
}
function progression(c: Context): Observation {
  const sk = skill(c, 'Township'), plan = simulateTownshipProgression(c.snapshot, sk, emptySimModifiers(), 99);
  return report(c, `Current level ${sk.virtualLevel}, population ${c.snapshot.townshipPopulation === undefined ? 'unknown' : fmt(c.snapshot.townshipPopulation)}, health ${c.snapshot.townshipCatalog?.healthPct ?? 'unknown'}%, GP/h ${c.snapshot.townshipGpPerHour ?? 'unknown'}; 99 projection ${plan.blocker !== undefined ? `unavailable: ${plan.blocker}` : `${fmt(plan.wallHours)} wall h, ${fmt(plan.activeHours)} attention h`}. Guide totals 2–3 weeks to 99, another 3–4 to 120, 1,194,270,860 GP including statues and halls.`, 'Township', undefined, [plan.blocker, noBuilding].filter(Boolean).join(' '));
}
function stage(c: Context, target: number): Observation {
  const sk = skill(c, 'Township');
  const p = simulateTownshipProgression(c.snapshot, sk, emptySimModifiers(), target);
  return report(c, `Current ${sk.virtualLevel}; component target ${target}: ${p.blocker !== undefined ? `unavailable: ${p.blocker}` : `${fmt(p.wallHours)} wall h, ${fmt(p.activeHours)} attention h`}; population ${c.snapshot.townshipPopulation ?? 'unknown'}, tick ${JSON.stringify(currentTownshipTick(c.snapshot, sk, emptySimModifiers()))}.`, 'Township', undefined, [p.blocker, noBuilding].filter(Boolean).join(' '));
}
function tasks(c: Context): Observation {
  return report(c, `Completed Township tasks ${c.snapshot.townshipTasksCompleted}; incomplete task records ${JSON.stringify(c.snapshot.townshipCatalog?.incompleteTasks ?? [])}.`, 'Township', undefined, 'No Casual Task reward selection, claim overflow, resource storage or biome production model.');
}
function health(c: Context): Observation {
  const sk = skill(c, 'Township');
  return report(c, `Health ${c.snapshot.townshipCatalog?.healthPct ?? 'unknown'}%, population ${c.snapshot.townshipPopulation ?? 'unknown'}, education ${c.snapshot.townshipCatalog?.educationPct ?? 'unknown'}%, tick ${JSON.stringify(currentTownshipTick(c.snapshot, sk, emptySimModifiers()))}.`, 'Township', undefined, 'Season/worship resource output and repair costs are not simulated.');
}
function halls(c: Context): Observation {
  const s = c.snapshot;
  const advice = c.timed.plan.economySummary?.townHallAdvice;
  return report(c, `Township ${skill(c, 'Township').level}, population ${s.townshipPopulation ?? 'unknown'}, halls ${s.townHallCount ?? 'unknown'}, current modeled tax ${s.townshipCatalog?.taxRate ?? 'unknown'}%, current modeled GP/h ${s.townshipGpPerHour ?? 'unknown'}. Town Hall status ${JSON.stringify(advice) ?? 'not returned'}.`, 'Township', focused(c), 'Current tax is not projected income. Degradation, rounding and repair costs prevent a verified payback estimate.');
}
function discounts(c: Context): Observation {
  const ids = ['melvorF:Township_Skillcape', 'melvorTotH:Superior_Township_Skillcape', 'melvorTotH:Haemir'];
  const effects = ids.map(id => `${id}: ${JSON.stringify(c.catalog.allItemModifiers[id]?.modifiers ?? c.catalog.astrologyTemplates.find(a => a.id === id)?.uniqueModifiers ?? [])}`);
  return report(c, `Town Hall status ${JSON.stringify(c.timed.plan.economySummary?.townHallAdvice) ?? 'not returned'}; ${effects.join(' | ')}.`, 'Township', undefined, 'No non-GP building invoice, statue stacking or repair calculation; GP construction cost is not discounted by the cape.');
}
function worship(c: Context): Observation {
  return report(c, `${health(c).result} Current gross tax ignores worship chart assumptions; guide: Aeris/None 916k/742k at 99, Herald/Aeris 5.27M/4.59M at 120 net per tick.`, 'Township', undefined, 'Worship, seasonal averages, output bottlenecks, switching loss and repairs are not modeled.');
}
function townBoosts(c: Context): Observation {
  return report(c, `${health(c).result} Township XP mod ${fmt(skill(c, 'Township').xpModPct)}%.`, 'Township', undefined, 'Production, storage, repairs and full town-building modifiers are not modeled.');
}

function posts(c: Context): Observation {
  return report(c, `Current Township buildings ${c.snapshot.townshipBuildingCount}, tax ${c.snapshot.townshipGpPerHour ?? 'unknown'} GP/h. Guide Box II (99) 438k/865k, Box III (120) 3.27M/6.43M GP per tick for 1/150 posts.`, 'Township', focused(c), noTrading);
}
function boxes(c: Context, box: string): Observation {
  const result = ['I', 'II', 'III'].map(t => {
    const id = `melvorF:${box}_Box_${t}`, item = c.snapshot.items[id];
    if (!item) return `${id}: missing`;
    const outputs = Object.values(c.snapshot.items).flatMap(item => item.sources.filter(source => source.kind === 'chest' && source.sourceId === id).map(source => ({ item, source })));
    const expected = outputs.reduce((n, x) => n + x.source.probability * x.source.quantity * x.item.sellsForGp, 0);
    return `${id}: unopened ${fmt(item.sellsForGp)} GP; ${outputs.length} captured content entries; expected contents ${fmt(expected)} GP/box; ${outputs.map(x => `${x.item.id} ${fmt(x.source.probability * x.source.quantity)}`).join(', ')}`;
  });
  return report(c, result.join(' | '), 'Township', 'Expected per opened box, not GP per hour or cost per Township resource.', noTrading);
}
function healing(c: Context): Observation {
  const lines = ['I', 'II', 'III'].map(t => boxes(c, 'Food').result.split(' | ')[['I', 'II', 'III'].indexOf(t)]);
  return report(c, lines.join(' | '), 'Cooking', undefined, 'No Trader resource price or healing-value aggregation per resource; separate Pig/Wolf tablet demand from sales.');
}
function secondaries(c: Context): Observation {
  const ids = ['melvorF:Summoning_Familiar_Ent', 'melvorF:Summoning_Familiar_Mole', 'melvorF:Summoning_Familiar_Salamander', 'melvorF:Summoning_Familiar_Pig', 'melvorF:Summoning_Familiar_Wolf'];
  return report(c, ids.map(id => `${id}: ${describeList(c, c.methods.producing(id), 4)}`).join(' | '), 'Summoning', undefined, noTrading);
}
function consumables(c: Context): Observation {
  const ids = ['melvorF:Monster_Hunter_Scroll', 'melvorF:Quick_Burner', 'melvorTotH:Kindling_Pouch', 'melvorTotH:Kindling_Pouch_II', 'melvorF:Scroll_Of_Essence', 'melvorF:Looter_Pouch', 'melvorF:Gem_Preserver_Scroll', 'melvorF:Ranged_Hinder_Scroll', 'melvorF:Magic_Hinder_Scroll', 'melvorF:Melee_Hinder_Scroll', 'melvorF:Consumable_Enhancer'];
  return report(c, ids.map(id => `${id}: ${JSON.stringify(c.catalog.allItemModifiers[id] ?? c.snapshot.items[id]?.modifiers ?? 'not captured')}`).join(' | '), 'Township', undefined, 'Trader prices, task gates and charged-use production are not available; conditional effects are not always active.');
}
function liquidation(c: Context): Observation {
  const ids = ['melvorF:Dragonbreath_Deterer', 'melvorF:Quick_Burner', 'melvorF:Gem_Finder_Scroll', 'melvorD:Coal_Ore', 'melvorF:Herblore_Scroll_Of_XP', 'melvorF:Runecrafting_Scroll_Of_XP', 'melvorF:Consumable_Enhancer', 'melvorF:Burning_Scroll_Of_Gold', 'melvorF:Burning_Scroll_Of_Stardust', 'melvorF:Burning_Scroll_Of_Ash', 'melvorF:Crafting_Scroll_Of_XP', 'melvorD:Green_Dragonhide', 'melvorF:Slayer_Blinding_Scroll'];
  return report(c, ids.map(id => `${id}: ${c.snapshot.items[id] ? `${fmt(c.snapshot.items[id]!.sellsForGp)} GP/unit` : 'not captured'}`).join(' | '), 'Township', undefined, noTrading);
}
function targets(c: Context): Observation {
  const sk = skill(c, 'Thieving'), names = ['Lumberjack', 'Squire', 'Acolyte'];
  const rows = names.map(name => {
    const action = sk.masteryActions.find(a => a.name === name);
    if (!action) return `${name}: absent`;
    const interval = thievingEconomyIntervalMs(sk, action, emptySimModifiers());
    const cycle = thievingEconomyCycle(c.snapshot, sk, action, emptySimModifiers(), sk.level, interval);
    const methods = findMethods(c, 'Thieving', new RegExp(name, 'i')).filter(m => !/leprechaun|devil/.test(m.id));
    const xp = methods[0] ? (methods[0].xp[thief] ?? 0) / methods[0].hours : undefined;
    return `${name}: required ${action.levelReq}, mastery ${action.masteryLevel}, perception ${action.perception}, stealth ${fmt(cycle.stealth)}, success ${fmt(cycle.successRate * 100)}%, effective cycle ${fmt(cycle.expectedSecondsPerSuccess)}s; ${xp === undefined ? 'no eligible safe/manual method' : `${fmt(xp)} XP/h`}; ${describeList(c, methods, 2)}`;
  });
  const ranked = bySkill(c, 'Thieving').filter(m => !/leprechaun|devil/.test(m.id)).sort((a, b) => ((b.xp[thief] ?? 0) / b.hours) - ((a.xp[thief] ?? 0) / a.hours));
  const spent = names.map(name => {
    const action = sk.masteryActions.find(a => a.name === name);
    return action ? `${name}: mastery ${action.masteryLevel}, XP ${fmt(action.masteryXp)}, 1→50 from zero XP costs ${fmt(startingXp(50))} pool XP` : '';
  });
  return report(c, `Thieving ${sk.virtualLevel}, remaining pool ${fmt(sk.masteryPoolXp)}. ${rows.join(' | ')}. Highest modeled XP/h ${describeList(c, ranked, 3)}. ${spent.join('; ')}.`, 'Thieving', 'Raw success-adjusted XP excludes food resupply. Pool purchases happen before these controlled states; compare their cost with remaining pool.', 'An absent method can reflect locked, lethal or manual-disabled eligibility, not zero XP.');
}
function drops(c: Context): Observation {
  const names = /Golbin.Chief|Bandit.Thug|Bob.the.Farmer/i;
  const methods = bySkill(c, 'Thieving').filter(m => names.test(m.name) && !/leprechaun|devil/.test(m.id));
  const ids = ['melvorF:Golbin_Mask', 'melvorF:Thievers_Cape', 'melvorD:Strawberry_Seed', 'melvorF:Gentle_Hands_Potion_I'];
  return report(c, `${describeList(c, methods, 12)}. Sources: ${ids.map(id => `${id} ${JSON.stringify(c.snapshot.items[id]?.sources ?? [])}`).join(' | ')}.`, 'Thieving', 'Expected drop output per success, not a guaranteed drop stopping time. Production and potions require supply resolution.');
}
function thiefBoost(c: Context): Observation {
  const sk = skill(c, 'Thieving'), act = sk.masteryActions.find(a => a.name === 'Acolyte') ?? sk.masteryActions[0];
  if (!act) return report(c, 'No Thieving targets.', 'Thieving');
  const mods = emptySimModifiers(), interval = thievingEconomyIntervalMs(sk, act, mods), cycle = thievingEconomyCycle(c.snapshot, sk, act, mods, sk.level, interval);
  const methods = findMethods(c, 'Thieving', new RegExp(act.name, 'i'));
  return report(c, `${act.name}: skill XP modifier ${fmt(sk.xpModPct)}%, stealth ${fmt(cycle.stealth)}, success ${fmt(cycle.successRate * 100)}%, interval ${fmt(interval)}ms, success cycle ${fmt(cycle.expectedSecondsPerSuccess)}s, global doubling ${fmt(c.snapshot.globalModifiers.globalDoublingPct)}%; ${describeList(c, methods, 5)}.`, 'Thieving', focused(c), 'Pickpocket GP, sale value and upkeep are separate; current action may be excluded for failure lethality.');
}
function safety(c: Context): Observation {
  const combat = c.snapshot.combat, sk = skill(c, 'Thieving');
  const names = ['Man', 'Bob the Farmer', 'Acolyte', 'King'];
  const rows = names.map(name => {
    const a = sk.masteryActions.find(x => x.name === name), methods = findMethods(c, 'Thieving', new RegExp(name, 'i'));
    if (!a) return `${name}: absent`;
    const interval = thievingEconomyIntervalMs(sk, a, emptySimModifiers()), cycle = thievingEconomyCycle(c.snapshot, sk, a, emptySimModifiers(), sk.level, interval);
    return `${name}: level req ${a.levelReq}, success ${fmt(cycle.successRate * 100)}%; ${describeList(c, methods, 3)}`;
  });
  return report(c, `HP ${fmt(combat.maxHitpoints)}, DR ${fmt(combat.damageReductionPct)}%, Auto Eat threshold ${fmt(combat.autoEatThresholdPct)}% = ${fmt(combat.maxHitpoints * Math.min(100, combat.autoEatThresholdPct) / 100)} HP; ${rows.join(' | ')}.`, 'Thieving', 'Melvor post-DR maximum must fit the threshold and be strictly below HP. Manual alternatives and lethal exclusions are not idle-safe.');
}
function entryKits(): State[] {
  return [
    economy,
    scenario({ gear: { Helmet: 'melvorF:Golbin_Mask' } }),
    scenario({ gear: { Platelegs: 'melvorTotH:Thieving_Shorts' } }),
    scenario({ gear: { Gloves: 'melvorF:Gloves_of_Silence' } }),
    scenario({ gear: { Helmet: 'melvorTotH:Masquerade_Mask' } }),
    scenario({ gear: { Helmet: 'melvorF:Chapeau_Noir' } }),
    scenario({ gear: { Weapon: 'melvorAoD:Candelabra_Lit' } }),
    scenario({ potions: hands('IV') }),
    scenario({ potions: { Thieving: 'melvorItA:Silent_Thief_Potion_IV' } }),
    scenario({ poi: true }),
    scenario({ levels: { Astrology: 70 }, astro: 'melvorF:Ko' }),
    scenario({ levels: { Thieving: 120 }, gear: { Cape: 'melvorTotH:Superior_Thieving_Skillcape' } }),
  ];
}
 
