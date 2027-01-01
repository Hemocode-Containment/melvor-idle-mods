import type { CurrentSupplySearch } from '../../../estimator-core/src/current-methods.ts';
import type { CurrentMethod, Quantities } from '../../../estimator-core/src/current-method-model.ts';
import { createCapeLedger, runActive } from '../../../estimator-core/src/skillcape-ledger.ts';
import { awardsToExceed, fishingActionChances, fishingCatchChances, modifyXp, xpForLevel, xpToLevel } from '../../../estimator-core/src/rates.ts';
import { emptySimModifiers, rawActionIntervalMs } from '../../../estimator-core/src/mastery-sim.ts';
import { currentSkillMethods } from '../../../estimator-core/src/current-skill-methods.ts';
import { buildRoutedUnlocks } from '../../../estimator-core/src/unlocks.ts';
import { createModifierTable, getActiveSummoningSynergy } from '../save/modifiers.ts';
import { SIMULATION_WORK_LIMIT_MS } from '../worker/protocol.ts';
import type { Claim, Context, Note, Observation, Phase, State, Variant } from './model.ts';
import { startingXp } from './scenarios.ts';

const wood = 'melvorD:Woodcutting', fish = 'melvorD:Fishing', fire = 'melvorD:Firemaking';
const cook = 'melvorD:Cooking', mine = 'melvorD:Mining', coal = 'melvorD:Coal_Ore';
const realm = 'melvorD:Melvor';
const routes: Phase[] = ['methods', 'routes'];
const sales: Phase[] = [...routes, 'gp'];
const unlocks: Phase[] = [...routes, 'roadmap'];
const baseEvidence = 'non-combat-skills-completion.md';
const fishEvidence = 'fishing-areas.md; fishing-thresholds.md; non-combat-skills-completion.md';
const sequence = 'skillcape-ledger.ts createCapeLedger, runActive, refresh; current-skill-methods.ts skillMethods';
const supply = 'current-methods.ts CurrentMethods.solve; current-skill-methods.ts skillMethods';
const gearCode = 'modifiers.ts createModifierTable; rates.ts modifyInterval, modifyXp; unlocks.ts buildRoutedUnlocks; current-skill-methods.ts currentSkillMethods';
const expansion = 'The web catalog supplies Base Game actions only. The 120 goal continues with those methods; expansion recipes cannot enter the comparison.';
const abyss = 'The estimator models Melvor skill XP, not Abyssal XP, skill trees or Abyssal training actions. Cross-realm modifiers are tested separately.';
const isolated = 'Conditional independent modifier probes on the same Melvor batch, not owned gear, an acquisition order or a reproduced stack. No Abyssal XP is credited.';

type Entry = [slug: string, section: string, claim: string, assumptions: string, output: string, code: string,
  phases: Phase[], experiment: () => Variant[], blocker?: string, evidence?: string];
interface Source { stem: string; entries: Entry[]; exclusions?: Note['exclusions'] }

const woodBase = 'Base Game: level 1–99 XP';
const woodCash = 'Base Game: fund upgrades without starving Firemaking';
const woodAtlas = 'Atlas of Discovery: level 40–99/100 with Ritual Site';
const woodHerald = 'Throne of the Herald: level 99–120 and mastery tradeoff';
const fishBase = 'Melvor — choose a leveling route by junk and access';
const side = 'Side goals — specials, Prayer, food or Strength';
const fireBase = 'Base Game: reach 99 with bonfires';
const cookingBase = 'Levels 1–99: Fish into baked goods or soup';
const mineBase = 'Leveling and ore stockpiles through Runite';
const mineCash = 'Gem profit versus ore output';
const boosters = 'Optional XP vs interval boosts';
const traits = 'XP, interval and pool bonuses';
const historical = 'Historical 1.2.2 figures, not current game rules.';

const inventory: Source[] = [
  { stem: 'woodcutting-training', entries: [
    ['tree-pairs', woodBase, 'Start Normal (3.33 XP/s, 3 s); at 10/25/35/45/55/60/90 pair Oak/Willow/Teak/Maple/Mahogany/Yew/Redwood with the preceding tree. Yew + Mahogany 11.67 XP/s (12 s), Redwood + Yew 17.33 (15 s). Skip Magic. Without Multi-Tree use only the first tree.', 'Conditional 1→99 with or without Multi-Tree already paid for; axe purchases isolated below. Compare on a single shared cycle, not independent logs.', 'Woodcutting 99, log stocks and elapsed time', sequence, routes, woodRoutes],
    ['axes', woodBase, 'Buy progressively better axes and Multi-Tree as funds allow, selling logs to pay for them. Dragon Axe lists −10%.', 'Separate purchase eligibility, cumulative price, opportunity cost in logs and speed; no free sale of starting supplies.', 'Shop unlock, GP and per-tree intervals', gearCode, unlocks, () => tools(wood, 'Axe')],
    ['magic-cash', woodCash, 'Switch to Magic before Redwood for cash, or keep Yew for XP and Firemaking fuel.', 'Compare sales and the same logs retained, not sold and burned twice.', 'GP/h, Woodcutting XP/s and Firemaking inputs', supply, sales, woodMoney],
    ['bird-nests', woodCash, 'Reserve nests for Township, open for Farming, sell surplus unopened rather than selling seeds. Keep Potato/Strawberry seeds for Bird Nest/Gentle Hands potions. Reserve 300 Magic Tree Seeds for a task or grow for XP, GP and logs.', 'One expected opening versus a sale. Farming plots are passive; task and potion demands compete for seed stock.', 'Expected GP, seed yield, Farming and item sources', 'current-methods.ts transformations, producing, saleValue; current-skill-methods.ts farmingMethods', sales, nests, 'The guide gives no surplus target or Farming allocation; no optimal split follows from the expected sale value.'],
    ['ritual-site', woodAtlas, 'Cartography 80 Ritual Site: Unholy + Teak 40 (11.67), Maple 45 (12.78; overlaps Teak through 55), Mahogany 55 (13.50). At 90 Redwood + Cursed or Yew (17.33 XP/s); favor Cursed for unavailable farm logs, or Unholy with interval boosts.', 'Compare represented trees at the same milestones; do not count unavailable pairs as slow.', 'Woodcutting XP, log supply and access', sequence, routes, atlasTrees, expansion],
    ['wreath-candelabra', woodAtlas, 'Golden Wreath prose +4% versus table +3% XP; lit Candelabra +4% XP, −3% interval, preferred above 15 s for upkeep.', isolated, 'Action interval, XP and uses per hour at 15 s and on slower trees', gearCode, unlocks, () => gear(wood, ['Redwood', 'Magic'], ['Golden_Wreath', 'Candelabra_Lit']), 'Archaeology time and the value of a consumed charge are not priced for these expansion items.'],
    ['herald-trees', woodHerald, '99 Redwood + Yew; 100 Redwood + Spruce, 105 Grove + Hornbeam, 108 Linden + Redwood, 110 Elderwood + Grove, 115 Revenant + Elderwood (23.53 XP/s, 30 s); swap mastered trees. A 100+ tree permits Raven Nests, seeds and Meteorite amulet/ring fragments; accessories claim 10% XP to Firemaking.', 'Track modeled post-99 choice and independent XP/mastery outputs. No assumed Raven Nest odds.', 'Woodcutting 120, mastery and Firemaking overlap', sequence, routes, heraldTrees, expansion],
    ['speed-or-xp', boosters, 'Stepping Stones −6% reportedly changes fully boosted Redwood 989k→3,758k XP/h. Compare Deedree and Ancient Ring +8%, four +2% outfits, 5/8% XP and 15/20% interval capes, Master of Nature −15%, Elite Pillar and 944 hexes −3%, Harold −2%, Terran Ruins −0.1 s. A Lovely Jog trades +5% XP for −6% mastery; Tree Climb trades preservation for +4% XP/+3% mastery.', isolated, 'Woodcutting XP, interval and mastery incentives', gearCode, unlocks, woodBoosts, 'The fully boosted stack is unspecified. No 944-hex survey transition appears in the Base Game route.'],
  ], exclusions: [{ section: 'Ancient Relics: up to three trees', reason: 'The relic-only third slot, Lesser Relic and 1.2.2 three-tree table are not Standard/Hardcore rules.' }] },
  { stem: 'woodcutting-abyssal-training', entries: [
    ['melvor-gear', 'Two-tree XP or logs Farming does not cover; Optional boosts and skill-tree limits', 'Compare Crown of Madremonte/Lumberjack’s Top with Skillers pieces, Terran Ruins −0.1 s and 10% extra, Candelabra, Ent, capes, Stepping Stones, Dragon Axe, Master of Nature, Zon, trinkets and Golem Gloves speed penalty.', isolated, 'Melvor tree speed and yields; potential shared bonuses', gearCode, unlocks, () => crossRealm(wood)],
  ], exclusions: [{ section: 'Training, XP, Action Time and Skill Tree — Abyssal portion', reason: `${abyss} This includes the unspecific two-tree vs farmed-log choice, Shadow Raven Nests, wood-scroll Firemaking AXP, coatings, relics, Corrupted Deedree and node bonuses.` }] },
  { stem: 'fishing-training', entries: [
    ['salmon', fishBase, 'Revision 85817 at 35: with junk Leaping Salmon 5.07 > Raw Salmon 4.06 XP/s; without junk Raw Salmon 5.71 > Leaping Salmon 5.33 XP/s. Barbarian Gloves gate Leaping Salmon.', `${historical} Same level and no rod; 25% pool boundary or no gloves. Guide credits 1 XP to junk. Do not conflate fish and special rolls.`, 'Eligibility, XP/s, ranking and Fishing 99', 'current-skill-methods.ts fishingActionBatch; rates.ts fishingCatchChances; game-adapter.ts buildFishing', routes, salmon, undefined, fishEvidence],
    ['catch-order', fishBase, 'Shrimp, Sardine, Blowfish, Herring; Seahorse at 15, Leaping Salmon 35, Halibut 40, Skeleton Fish 45, Fanfish 55, Tilapia 75, Manta Ray 85, Whale 95. Bridge via Herring→Trout→Poison Fish→Salmon→Lobster→Swordfish or Anglerfish→Cave Fish.', `${historical} Compare access branches separately; bridge unavailable Atlas stops, never silently substitute.`, 'Fishing 99, carry-over catches and XP', sequence, routes, fishingRoutes, 'Halibut/Tilapia are absent even with Fisherman’s Enclave (guide: Cartography 20, 22,22); measure the stated alternatives instead.', fishEvidence],
    ['junk-mastery', fishBase, 'Stay or spend pool to reach mastery 65 on Fanfish, Cave Fish, Manta Ray and Whale; alternatively retain 25% pool. Initial junk cited as 10–29%; Fanfish 12.17 with junk and 17.14 XP/s without it.', `${historical} Paired 64/65 and below/at pool; distinguish sale rates and XP.`, 'Fishing roll eligibility, XP and GP', 'game-adapter.ts buildFishing; current-skill-methods.ts fishingActionBatch', sales, fishingMastery, 'The route ledger cannot spend a chosen amount of pool XP on a selected fish.', fishEvidence],
    ['fishing-gear', 'Later boosters — reduce interval or increase XP per action', 'Prioritize Treasure Chest Amulet of Fishing −15%, rods through Dragon, then Pirates Lost Ring +15% over Ancient Ring +8%. Compare Ameria +8%/−5%, Fishermans or Skillers +2% per piece, XP scroll +3%, Firemaking cape +5%, Agility tradeoffs, Fisherman’s Bounty −3%, Octopus + Eagle −0.5 s.', isolated, 'Fishing 99, purchase costs, XP and drops', gearCode, unlocks, fishingGear, 'No Octopus + Eagle entry in the captured active synergy table; do not import Abyssal bonuses.'],
    ['cook-or-sell', fishBase, 'Sell fish to pay for gear, or cook first for extra sale GP and Cooking XP at an extra time cost.', 'Resolve a recurring catch and a paired one-batch cook, not free saved stock.', 'GP and XP/h including inputs', supply, sales, cookOrSell],
    ['secret', side, 'Read the Bottle for early Seahorse/Skeleton Fish; for resource farming consider waiting until Fishing 99 for the Fishing Skillcape. Compare Seahorse specials and food, Skeleton Fish for Prayer, Magic Fish for GP and food without Cooking.', 'Separate never found, discovered but unread, read, and 99 with/without cape. Measure raw items, not fabricated Prayer points.', 'Fishing access, expected special rolls and resources/h', 'current-skill-methods.ts fishingActionBatch; rates.ts fishingCatchChances', sales, secret, 'The Fishing batch does not award Prayer points for burying or assign a utility to food.', fishEvidence],
    ['strength', side, 'Leaping Broad Fish is the preferred incidental Strength option; returns said to become marginal around Strength 40.', 'Compare available Leaping fish and active Strength methods at 39 and 40 under the same gear.', 'Strength XP/h alongside Fishing and Strength route', 'current-skill-methods.ts fishingActionBatch; current-combat-methods.ts currentCombatMethods', routes, strength, undefined, fishEvidence],
    ['herald-fish', 'Throne of the Herald — extend the XP route from 100 to 120', 'At 100/101/104/105/106/110/115/118 use Lava Fish, Spike Fish, Blue Crab, Magma Fish, Large Blowfish, Frost Crab, Ghost Fish, Terrorfish (72.77 without junk, 50.21 with it).', historical, 'Fishing 120 and junk-sensitive choices', sequence, routes, () => later(fish, ['Raw_Lava_Fish','Raw_Spike_Fish','Raw_Blue_Crab','Raw_Magma_Fish','Raw_Large_Blowfish','Raw_Frost_Crab','Raw_Ghost_Fish','Raw_Terrorfish']), expansion],
  ], exclusions: [{ section: 'Later boosters — relics and Abyssal-only speed', reason: 'Ancient Relics and Abyssal-only interval bonuses do not apply to ordinary Melvor Fishing.' }] },
  { stem: 'fishing-abyssal-training-special-items', entries: [
    ['luminous-lure', 'Raw Whisperfish for Lost Ring of the Abyss and other specials', 'Remove Luminous Lure for special items: −5 points of special chance versus extra random area fish.', 'Check only the shared special modifier on Melvor’s Secret Area, not a Whisperfish reproduction.', 'Fishing special rolls/h and extra catch', 'game-adapter.ts buildFishing; rates.ts fishingCatchChances', routes, lure, undefined, fishEvidence],
  ], exclusions: [{ section: 'Whisperfish and familiar choice', reason: `${abyss} Whisperfish 33, Lost Ring, Ent +6% initial specials and Mole +25% conditional extra specials belong to the other table.` }] },
  { stem: 'fishing-abyssal-training-xp', entries: [
    ['melvor-gear', 'Abyssal Fishing 1–60: XP by fish; Optional XP and interval boosts', 'Check shared Fisherman’s Bounty, Amulet, Dragon Rod, Ameria, Fishermans Potion IV versus Echoing Lure, Skillers, Candelabra, Octopus, and cross-realm wearables including Golem Gloves.', isolated, 'Melvor fishing interval, catch and XP', gearCode, unlocks, () => crossRealm(fish)],
    ['owl-mastery', 'Early mastery alternative', 'Octopus + Owl: +1.5% Fishing Mastery XP per maxed Ameria Star versus Golem + Abyssal Octopus for AXP.', 'Check base mastery and captured synergy support, not an AXP race.', 'Fishing mastery XP per action and unlocks', 'modifiers.ts getActiveSummoningSynergy; current-skill-methods.ts actionMasteryXp', unlocks, () => familiarGap(fish, 'Octopus', 'Owl')],
  ], exclusions: [{ section: 'Crimson Biter through Void Jelly versus Void Ray, skill tree and realm-only effects', reason: `${abyss} The 1–60 table, Golem synergy, coating, Corrupted Ameria and relics cannot rank Melvor fish.` }] },
  { stem: 'firemaking-training', entries: [
    ['bonfires', fireBase, 'Normal→Oak→Willow→Teak→Maple→Mahogany→Yew→Magic at 1/10/25/35/45/55/60/75. Magic 3d 18:11:47 and 3,717 charges vs 5d 05:28:47; 28,924 vs 40,493 Magic logs. Yew 60→99: 4d 01:11:19 and 4,433 vs 5d 10:54:02; 48,474 vs 65,439 logs.', `${historical} Supplied wood, before preservation. Lighting costs 10 logs and no XP; Controlled Heat relights free, charges on lighting.`, 'Firemaking 99 elapsed time, log and charge use', sequence, routes, bonfires, 'Stock-dependent estimated bonfire uptime is not a selectable on/off fire. The guide excludes lighting logs; report the model’s actual treatment.', 'potion-consumption.md; non-combat-skills-completion.md'],
    ['fuel-sourcing', fireBase, 'Use Magic only if supplied. If gathering costs matter choose Yew rather than Redwood; mastery trims 0.1% per level.', 'Same Woodcutting access; compare one burn from stock versus recurrent input acquisition.', 'Resolved XP and prep time', supply, routes, fireSupplies],
    ['herald-logs', 'Throne of the Herald: 99–120', 'Magic 99; Spruce/Hornbeam/Grove/Linden/Elderwood/Red Oak/Revenant/Mystic at 100/102/105/108/110/112/115/118. Guide 21d 14:35:45 vs 12d 17:48:28 with 5,949 charges. Bonfires: Spruce 50%/120 s, Mystic 85%/260 s, Carrion 90%/280 s. Unholy/Cursed 35% for 55/85 s outside base order.', historical, 'Firemaking 120 and fuel', sequence, routes, () => later(fire, ['Magic_Logs','Spruce_Logs','Hornbeam_Logs','Grove_Logs','Linden_Logs','Elderwood_Logs','Red_Oak_Logs','Revenant_Logs','Mystic_Logs','Carrion_Logs','Unholy_Logs','Cursed_Logs']), expansion],
    ['byproducts', 'Byproducts and optional boosts', 'Bury Ash for Prayer, expect little coal; from Generous Fire Spirits prefer XP over Ash, Gold or Stardust amulets for leveling. Contrast byproduct gains.', 'Same log and stock for all four amulets. No utility exchange rate assumed.', 'Firemaking XP, Ash, Coal, Stardust and GP', 'current-skill-methods.ts firemakingByproducts; current-methods.ts producing', sales, amulets, 'No expressible player preference for Prayer versus Astrology, nor a burial action.'],
  ] },
  { stem: 'firemaking-abyssal-training', entries: [
    ['melvor-gear', 'Abyssal Firemaking: XP versus log and ash reserves; Skill-tree choices and optional boosts', 'Check Warm Beanie/Skillers, Peasant Shirt, Kindling Pouch II −8%, Art of Control −15%, Ragnar Ruins −0.1 s, Devil/Pig, preservation and shared accessories.', isolated, 'Melvor Firemaking interval, supply and GP', gearCode, unlocks, () => crossRealm(fire)],
  ], exclusions: [{ section: 'Abyssal fuel, Withered Ash, XP and skill tree', reason: `${abyss} The six named logs, 50,000 Withered Ash task, Firemaking Oil, ~60% AXP setup and A/D first node choices are realm-specific.` }] },
  { stem: 'cooking-training', entries: [
    ['kitchens', cookingBase, 'Cook the highest available fish until Furnace (Smithing and Firemaking 15; 500 each Normal Logs and Bronze Bars) or Pot (Smithing 25; 400 Bronze Bars). Upgrade all stations, then prefer high bakes/soups with Farming ingredients and Cooking Gloves.', 'Check shop requirements and actual recipe access separately. Compare active batches and supply burden across the three categories.', 'Cooking 99, unlocks and input time', supply, unlocks, kitchens],
    ['passive-food', cookingBase, 'Use spare fish or crops passively for extra food, not XP or mastery, without slowing active Cooking.', 'Contrast unlocked station counts and passive food methods; no extra lane invented.', 'Passive food, active Cooking XP and mastery', 'current-skill-methods.ts cookingActionBatch; game-adapter.ts buildVirtualSkills', routes, passiveFood],
    ['pig-mole', 'Levels 1–99: Trade failed cooks for Coal Ore', 'At low mastery use Pig + Mole for faster coal than Mining; keep cooking Furnace/Pot recipes at the cost of XP on failures.', 'Conditional, not an attributed recipe. Compare fish, bake and soup at mastery 1 with the same Coal node. Shrimp controls measured the 75% cap with and without charged Cooking Gloves. Supplied tablets; prerequisite crafting not free recurring income.', 'Coal/time versus Mining; Cooking XP/time and supply', 'game-adapter.ts buildCooking; modifiers.ts getActiveSummoningSynergy; current-skill-methods.ts cookingActionBatch, miningActionBatch', routes, pigMole, undefined, 'cooking-thresholds.md; summoning.md; non-combat-skills-completion.md'],
    ['ingredient-cooks', 'Levels 99–120: Count the ingredient cooks', 'Chicken Soup 99–104 (88.14 XP/s), Beef Mushroom Stew 104–114 (128.61), Chicken Cream Mushroom Soup 114–116 (138.95), Chilli Frost Crab 116–120 (149.29). Include Basic Soup→Mushroom Soup→Stew.', 'No assumed doubling/preservation. Separate final action, ingredient cooks and total sourcing.', 'Cooking 120 with replacement supplies', supply, routes, () => soups(false), expansion],
    ['precrafts', 'Levels 99–120: Pre-crafts already supplied', 'Chicken Soup 99–100 (88.14 XP/s), Banana Bread 100–103 (101.88), Spicy Chicken Pizza 103–113 (211.88), Fancy Meat Pizza 113–120 (235.625). Food Boxes I/II except Mushroom Soup; doubling and preservation ease shortages.', 'Omit ingredient production only on supplied side. Inspect box contents and late-game stock separately.', 'Cooking 120 and Township inputs', supply, routes, () => soups(true), expansion],
    ['cooking-gear', 'Booster tradeoffs', 'Vale +8% XP/doubling and −5% interval; Burning Coals +3% XP, −3% interval and +5% success trades damage. Compare Chef’s Hat/Spoon/Apron +1% XP/mastery each, hat −0.1 s, spoon success, Cooking/Max/Completion capes −15% or superior −25%, Max +5% XP, Art of Control −15%, Ladle −10% Basic Soup only, Sweltering Pools/Monkey Trail versus preservation.', isolated, 'Cooking interval, XP, mastery and supply', gearCode, unlocks, cookingGear],
  ] },
  { stem: 'cooking-abyssal-training', entries: [
    ['melvor-gear', 'Fast Shadenut Cookie cooking', 'Compare Chef’s pieces versus Skillers, Rhaelyx and Peasant Shirt, Generous Cook IV, Ragnar Ruins, Mortar and Pestle, Tiny Spice Jar, Pig/Owl, Candelabra and shared accessories including Golem Gloves.', isolated, 'Melvor Cooking speed, success and preservation', gearCode, unlocks, () => crossRealm(cook)],
  ], exclusions: [{ section: 'Shadenut Cookie benchmark; Ingredient supply: Fishing or Farming; Skill Tree', reason: `${abyss} The quoted 220M Cooking and 150M Summoning XP/h at 0.25 s, Pig + Salamander, five crop recipes versus fish and AXP nodes refer to Abyssal actions.` }] },
  { stem: 'mining-training', entries: [
    ['ores', mineBase, 'Balance Copper/Tin 1–15, keep for Smithing, then Iron 15, Coal 30, Mithril 50, Runite 80→100. Concentrate mastery rather than switch through Adamantite.', 'Compare same starting state, equal starter batches and an intervening Adamantite branch. 100 is an intermediate virtual level, not the 99 target.', 'Mining 99/100, Smithing and ore stock', sequence, routes, oreRoutes],
    ['mastery', mineBase, 'Spend early pool on mastery 30 for upcoming rocks; save it later for checkpoints. Mastery adds node HP, not a shorter respawn. Melvor 50% pool saves 0.2 s.', 'Compare equal budgets before/after spending, immediately around mastery 30 and the 50% pool threshold.', 'Mining XP and depletion downtime', 'mastery-sim.ts effectiveActionIntervalMs, rawActionIntervalMs', routes, oreMastery],
    ['herald-ores', 'Throne of the Herald: ores at levels 100–120', '100 Corundumite over lower-XP slower-respawning Iridium/Palladium; 108 Augite, 112 Meteorite, 115 Divinite.', 'No unsupported Meteorite access assumed.', 'Mining 120 and respawn costs', sequence, routes, () => later(mine, ['Corundumite_Ore','Iridium_Ore','Palladium_Ore','Augite_Ore','Meteorite_Ore','Divinite_Ore']), expansion],
    ['gloves', mineCash, 'Gem Gloves 500,000 GP for profits versus Mining Gloves 75,000 GP for two ore before doubling. Reserve Emeralds for bolts and Diamonds for Diamond Luck. Neither helps essence or gem rocks.', 'Compare 2,000 Gem or 500 Mining charges and uncharged controls. Separate ordinary gems, total sale proceeds, retained stock and incremental net.', 'Ore, gems, charge cost and recurring GP', 'current-skill-methods.ts miningActionBatch; current-methods.ts saleValue', sales, miningGloves, 'No Base Game gem-vein action in the current catalog.', 'mining-gloves.md'],
    ['glove-funding', mineCash, 'Fund Gem Gloves with Mithril Ore, smelt and sell Gold Bars, or fish.', 'Compare recurring methods rather than liquidating the bank; report current GP separately.', 'GP/h and purchase affordability', supply, sales, funding],
    ['mining-gear', traits, 'Terra +8% XP/mastery/doubling and 5% no-damage, Miners +2% per piece, scroll +3%, 5–10% pickaxes, Master of Nature −15%, Dirty Mining Boots and Terran Ruins −0.1 s each; Melvor Mole + Eagle −0.2 s.', isolated, 'Mining speed, depletion, XP and ore', gearCode, unlocks, miningGear],
  ], exclusions: [{ section: 'Adventure start and Abyssal 95% pool', reason: 'The Adventure opening and separate Abyssal pool do not set Standard/Hardcore Melvor mining rates.' }] },
  { stem: 'mining-abyssal-training', entries: [
    ['melvor-gear', 'Suggested Abyssal Mining loadout; XP versus interval, gem and yield bonuses', 'Compare Miner’s Helmet and Dirty Mining Boots versus Skillers, Terran Ruins −0.1 s/+10% extra, Mining Lantern, Mole/Salamander, pickaxes, Master of Nature, Candelabra, trinkets and Golem Gloves +6% interval.', isolated, 'Melvor mining speed and output', gearCode, unlocks, () => crossRealm(mine)],
  ], exclusions: [{ section: 'Abyssal loadout, AXP, rock/outcrop gem chance, 95% pool and node examples', reason: `${abyss} No node order stated. The Corrupted Terra and Agility gem chances, Abyssal Miner, coating, relic and pool are restricted to those rocks or realm.` }] },
];

interface Setup {
  base?: 'fresh' | 'economy' | 'combat';
  levels?: Record<string, number>;
  purchases?: string[];
  equip?: Record<string, string>;
  charges?: Record<string, number>;
  marks?: Record<string, number>;
  bank?: Record<string, number>;
  pool?: number;
  mastery?: Record<string, number>;
  skillPools?: Record<string, number>;
  actionMasteries?: Record<string, Record<string, number>>;
  secret?: boolean;
  bottleFound?: boolean;
}
const id = (name: string, ns = 'melvorD') => name.includes(':') ? name : `${ns}:${name}`;
const num = (n: number) => Number.isFinite(n) ? n.toFixed(2) : 'unavailable';
const eq = (values: Quantities) => Object.entries(values).map(([k,v]) => `${k} ${num(v)}`).join(', ') || 'none';
function setup(opts: Setup = {}): State {
  const changes = JSON.stringify(opts);
  return {
    base: opts.base ?? 'fresh', changes,
    prepare(save, catalog) {
      for (const [name, level] of Object.entries(opts.levels ?? {})) {
        const skill = save.skills[id(name)];
        if (!skill) throw Error(`Missing skill ${name}`);
        skill.xp = startingXp(level);
        skill.unlocked = true;
      }
      for (const purchase of opts.purchases ?? []) {
        const purchaseId = id(purchase);
        if (!catalog.data.shopCatalog?.some(entry => entry.id === purchaseId)) throw Error(`Unknown purchase ${purchaseId}`);
        save.shop.itemsPurchased[purchaseId] = 1;
      }
      const equipment = save.combat.player.equipmentSets[save.combat.player.equipmentSet]?.equipment;
      if (!equipment) throw Error('Missing active equipment set');
      for (const [slotName, itemName] of Object.entries(opts.equip ?? {})) {
        const slotId = id(slotName);
        const itemId = id(itemName);
        if (!catalog.allItemModifiers[itemId] && !catalog.data.items.some(item => item.id === itemId)) throw Error(`Unknown equipment ${itemId}`);
        let slot = equipment.find(entry => entry.slot === slotId);
        if (!slot) { slot = { slot: slotId, equipped: false, quickEquip: [] }; equipment.push(slot); }
        slot.equipped = true; slot.item = itemId; slot.quantity = 25;
        save.stats.items[itemId] = { ...save.stats.items[itemId], TimesFound: 1 };
      }
      for (const [name, count] of Object.entries(opts.charges ?? {})) save.itemCharges[id(name)] = count;
      if (opts.marks) {
        const summoning = save.skills['melvorD:Summoning'];
        if (!summoning) throw Error('Missing Summoning');
        summoning.skillSpecific = { ...summoning.skillSpecific, marksUnlocked: Object.fromEntries(Object.entries(opts.marks).map(([name,count]) => [id(name, 'melvorF'), count])) };
      }
      for (const [name, qty] of Object.entries(opts.bank ?? {})) {
        const itemId = id(name);
        if (!catalog.data.items.some(item => item.id === itemId)) throw Error(`Unknown bank item ${itemId}`);
        save.bank.tabs[0] ??= {};
        save.bank.tabs[0][itemId] = qty;
        save.stats.items[itemId] = { ...save.stats.items[itemId], TimesFound: 1 };
      }
      if (opts.pool !== undefined || opts.mastery) {
        const skill = save.skills[fish];
        const template = catalog.skillTemplates.find(entry => entry.id === fish);
        if (!skill?.mastery || !template) throw Error('Missing Fishing mastery');
        if (opts.pool !== undefined) skill.mastery.masteryPool[realm] = (template.baseMasteryPoolCap ?? template.actions.length * 500_000) * opts.pool / 100;
        for (const [action, level] of Object.entries(opts.mastery ?? {})) skill.mastery.actionMastery[id(action)] = startingXp(level);
      }
      for (const [skillName, percentage] of Object.entries(opts.skillPools ?? {})) {
        const skillId = id(skillName), skill = save.skills[skillId];
        const template = catalog.skillTemplates.find(entry => entry.id === skillId);
        if (!skill?.mastery || !template) throw Error(`Missing ${skillId} mastery`);
        skill.mastery.masteryPool[realm] = (template.baseMasteryPoolCap ?? template.actions.length * 500_000) * percentage / 100;
      }
      for (const [skillName, values] of Object.entries(opts.actionMasteries ?? {})) {
        const skill = save.skills[id(skillName)];
        if (!skill?.mastery) throw Error(`Missing ${skillName} action mastery`);
        for (const [action, level] of Object.entries(values)) skill.mastery.actionMastery[id(action)] = startingXp(level);
      }
      if (opts.secret !== undefined) {
        const skill = save.skills[fish];
        if (!skill) throw Error('Missing Fishing');
        skill.skillSpecific = { ...skill.skillSpecific, secretAreaUnlocked: opts.secret };
      }
      if (opts.bottleFound !== undefined) save.stats.items['melvorD:Message_In_A_Bottle'] = { ...save.stats.items['melvorD:Message_In_A_Bottle'], TimesFound: opts.bottleFound ? 1 : 0 };
    },
    verify(snapshot, save) {
      for (const [name, level] of Object.entries(opts.levels ?? {})) {
        const actual = snapshot.skills[id(name)];
        if (!actual || actual.virtualLevel !== level) throw Error(`${name}: expected level ${level}, got ${actual?.virtualLevel}`);
      }
      for (const [slotName, itemName] of Object.entries(opts.equip ?? {})) {
        const actual = save.combat.player.equipmentSets[save.combat.player.equipmentSet]?.equipment.find(slot => slot.slot === id(slotName));
        if (!actual?.equipped || actual.item !== id(itemName)) throw Error(`Equipment lost: ${slotName}/${itemName}`);
        if (snapshot.items[id(itemName)] && !snapshot.items[id(itemName)]?.equipped) return `Adapter lost equipped ${id(itemName)} in snapshot.`;
      }
      for (const purchase of opts.purchases ?? []) if (!snapshot.shopPurchasedIds.includes(id(purchase))) throw Error(`Purchase lost: ${purchase}`);
      for (const [name, qty] of Object.entries(opts.bank ?? {})) if (snapshot.items[id(name)]?.bankQty !== qty) throw Error(`Bank stock lost: ${name}`);
      for (const [name, count] of Object.entries(opts.charges ?? {})) if (save.itemCharges[id(name)] !== count) throw Error(`Charges lost: ${name}`);
      if (opts.secret !== undefined && snapshot.fishingSecretAreaUnlocked !== opts.secret) return 'Adapter lost the Secret Area unlock state.';
      if (opts.pool !== undefined) {
        const skill = snapshot.skills[fish];
        if (!skill || Math.abs(skill.masteryPoolXp / skill.effectiveMasteryPoolCap * 100 - opts.pool) > 0.001) return 'Fishing mastery pool checkpoint lost during reconstruction.';
      }
      for (const [action,level] of Object.entries(opts.mastery ?? {})) if (snapshot.skills[fish]?.masteryActions.find(entry=>entry.id===id(action))?.masteryLevel!==level) throw Error(`Fishing mastery ${action} lost`);
      for (const [skillName, percentage] of Object.entries(opts.skillPools ?? {})) {
        const skill = snapshot.skills[id(skillName)];
        if (!skill || Math.abs(skill.masteryPoolXp / skill.effectiveMasteryPoolCap * 100 - percentage) > 0.001) return `${skillName} mastery pool checkpoint lost during reconstruction.`;
      }
      for (const [skillName, values] of Object.entries(opts.actionMasteries ?? {})) for (const [action, level] of Object.entries(values)) {
        if (snapshot.skills[id(skillName)]?.masteryActions.find(entry => entry.id === id(action))?.masteryLevel !== level) throw Error(`${skillName}/${action} mastery level lost`);
      }
      if (opts.marks && opts.equip?.Summon1 && opts.equip?.Summon2 && !snapshot.activeSummoningSynergyKey) {
        throw Error('Equipped familiar synergy did not activate');
      }
    },
  };
}

function choice(c: Context, skill: string): string {
  const row = c.timed.skills.find(entry => entry.skillId === skill);
  const target = row?.targets.find(entry => entry.level === 99);
  const route = target?.currentStock ?? target?.fastest;
  const selected = route?.steps.find(step => step.kind === 'train');
  return `Timed routes phase ${c.timed.phases.routes}; ${row?.summaryStopped ? 'summary stopped; ' : ''}${selected ? `${selected.action}, ${selected.xpPerHour === undefined ? 'XP rate unavailable' : `${num(selected.xpPerHour)} XP/h`}` : target?.reached ? '99 already reached' : row?.locked ? 'skill locked' : 'no visible selected training step'}${route?.blockedBy ? `; blocked: ${route.blockedBy}` : ''}.`;
}
function actions(c: Context, skill: string, names: readonly string[]): CurrentMethod[] {
  const list = c.methods.forSkill(skill);
  return names.flatMap(name => list.filter(method => method.id.split(':').at(-1) === name || method.name.endsWith(`: ${name}`)));
}
function describe(method: CurrentMethod, skill: string): string {
  if (!(method.hours > 0) || !Number.isFinite(method.hours)) throw Error(`Invalid batch ${method.id}`);
  return `${method.name}: ${num((method.xp[skill] ?? 0) / method.hours / 3600)} XP/s, ${num(method.hours * 3600)} s/batch; outputs/h ${eq(Object.fromEntries(Object.entries(method.outputs).map(([key,value]) => [key,value/method.hours])))}; inputs/h ${eq(Object.fromEntries(Object.entries(method.inputs).map(([key,value]) => [key,value/method.hours])))}`;
}
function one(c: Context, skill: string, action: string): CurrentMethod | undefined {
  return c.methods.forSkill(skill).find(method => method.id === `skill:${skill}:${id(action)}`);
}
function snapshotRates(c: Context, skill: string, names: string[]): string {
  return names.map(name => {
    const method = one(c, skill, name);
    return method ? describe(method, skill) : `${name}: unavailable in current model/setup`;
  }).join(' | ');
}
function generic(c: Context, skill: string, names: string[]): Observation {
  return { result: snapshotRates(c, skill, names), planner: choice(c, skill),
    comparison: 'Per-batch rates are instantaneous, not an end-to-end progression or a funded supply plan.' };
}
function variant(label: string, state: State, measure: (c: Context) => Observation): Variant {
  return { label, state, measure };
}
function current(skill: string, level: number, names: string[], extra: Setup = {}): Variant[] {
  return [variant(`${skill} ${level}`, setup({ ...extra, levels: { ...extra.levels, [skill]: level } }), c => generic(c, skill, names))];
}

function salmon(): Variant[] {
  return [
    ...[0, 25].map(pool => variant(`gloves, Fishing pool ${pool}%`, setup({ levels: { Fishing: 35 }, equip: { Gloves: 'Barbarian_Gloves' }, pool }), c => {
      const text = snapshotRates(c, fish, ['Raw_Salmon', 'Leaping_Salmon']);
      const available = c.snapshot.items['melvorD:Barbarian_Gloves']?.equipped;
      const want = pool >= 25;
      const raw = one(c,fish,'Raw_Salmon');
      const leap = one(c,fish,'Leaping_Salmon');
      const rawRate = raw ? (raw.xp[fish] ?? 0) / raw.hours / 3600 : undefined;
      const leapRate = leap ? (leap.xp[fish] ?? 0) / leap.hours / 3600 : undefined;
      const historicRaw = want ? 5.71 : 4.06, historicLeap = want ? 5.33 : 5.07;
      const skill = c.snapshot.skills[fish]!;
      const rolls = ['Raw_Salmon','Leaping_Salmon'].map(name => {
        const action = skill.masteryActions.find(entry=>entry.id===id(name));
        const area = c.snapshot.skillCatalog?.fishingAreas.find(entry=>entry.fishIds.includes(id(name)));
        return `${name} roll=${action && area ? JSON.stringify(fishingActionChances(c.snapshot,skill,action,area)) : 'unavailable'}`;
      }).join('; ');
      const rank = rawRate === undefined || leapRate === undefined ? 'inconclusive: a candidate is unavailable' :
        rawRate > leapRate ? 'Raw Salmon > Leaping Salmon' : rawRate < leapRate ? 'Leaping Salmon > Raw Salmon' : 'equal rates';
      return { result: `${text}. ${rolls}. Gloves equipped=${available}; Fishing mastery pool=${num(c.snapshot.skills[fish]!.masteryPoolXp / c.snapshot.skills[fish]!.effectiveMasteryPoolCap * 100)}%. Historical ${want ? 'no-junk' : 'junk'} Raw ${historicRaw}, Leaping ${historicLeap} XP/s. Measured ranking: ${rank}. Measured minus historical: Raw ${rawRate === undefined ? 'unavailable' : num(rawRate - historicRaw)} XP/s; Leaping ${leapRate === undefined ? 'unavailable' : num(leapRate - historicLeap)} XP/s.`,
        planner: choice(c, fish),
        comparison: `Direct current batches use the scoped Fishing roll; the ${want ? '25% pool removes' : '0% pool retains'} junk. Guide figures are historical and attribute 1 XP to junk. No assumed same-rate threshold or universal winner.`,
        ...(!raw || !leap ? { issue: 'invalid' as const, reason: 'At Fishing 35 with the Barbarian Gloves equipped, both salmon should be eligible; inspect the missing candidate.' } : {}) };
    })),
    variant('no gloves, junk retained', setup({ levels: { Fishing: 35 }, pool: 0 }), c => {
      const leaping = one(c, fish, 'Leaping_Salmon');
      const equipped = c.snapshot.items['melvorD:Barbarian_Gloves']?.equipped ?? false;
      return { result: `${snapshotRates(c, fish, ['Raw_Salmon','Leaping_Salmon'])}. Barbarian Gloves equipped=${equipped}; Leaping Salmon candidate=${Boolean(leaping)}.`,
        planner: choice(c, fish),
        ...(leaping || equipped ? { issue: 'invalid' as const, reason: 'Barbarian Fishing requires actually equipped Barbarian Gloves; do not treat this route as eligible.' } : {}),
        comparison: 'The no-gloves control tests access, not a third eligible Leaping Salmon route.' };
    }),
  ];
}
function drain<T>(iterator: Generator<void,T>): T {
  for (;;) { const step = iterator.next(); if (step.done) return step.value; }
}
function boundedSupply(search: CurrentSupplySearch) {
  const deadline = performance.now() + SIMULATION_WORK_LIMIT_MS;
  while (performance.now() < deadline) {
    const step = search.next();
    if (step.done) return step.value;
  }
  return undefined;
}
function carriedRoute(c: Context, skill: string, milestones: Array<[number,string[]]>, target: number, mixedOres = false): string {
  const factory = createCapeLedger(c.snapshot, c.methods, c.config);
  const state = factory.initial();
  const targetXp = xpForLevel(target);
  const report: string[] = [];
  if (mixedOres) {
    const copper = state.rate.methods.forSkill(mine).find(m => m.id === `skill:${mine}:melvorD:Copper_Ore`);
    const tin = state.rate.methods.forSkill(mine).find(m => m.id === `skill:${mine}:melvorD:Tin_Ore`);
    if (!copper || !tin) return 'Copper or Tin unavailable; balanced starter route blocked.';
    const xp = (copper.xp[mine] ?? 0) + (tin.xp[mine] ?? 0);
    if (!(xp > 0)) return 'Starter ores yield no modeled Mining XP; balanced route blocked.';
    const batches = awardsToExceed(state.xp[mine] ?? 0, xpForLevel(15), xp);
    if (!runActive(state,copper,batches,'train',mine,'Balanced Copper/Tin',factory.activeScale) ||
        !runActive(state,tin,batches,'train',mine,'Balanced Copper/Tin',factory.activeScale)) return 'Starter ore actions are blocked by supplies.';
    report.push(`equal starter ores: ${batches} Copper and ${batches} Tin batches, ${num(state.trainingHours)} active h, stock carried`);
  }
  for (let guard = 0; guard < 150 && (state.xp[skill] ?? 0) <= targetXp; guard++) {
    drain(factory.refresh(state, new Set([skill]), false));
    const currentXp = state.xp[skill] ?? 0;
    const level = xpToLevel(currentXp);
    const desired = [...milestones].reverse().find(([at]) => at <= level)?.[1] ?? [];
    const eligible = state.rate.methods.forSkill(skill);
    const method = eligible.find(m => desired.every(n => m.id.includes(id(n))) && (skill !== wood || m.setup.length === desired.length));
    if (!method) { report.push(`at ${level}: ${desired.join('+')} unavailable; stopped, no substituted method`); break; }
    const xp = method.xp[skill] ?? 0;
    if (!(xp > 0)) { report.push(`at ${level}: no XP, stopped`); break; }
    const nextDesired = milestones.find(([at]) => at > level)?.[0] ?? target;
    const boundary = Math.min(xpForLevel(nextDesired), factory.nextBoundary(skill, currentXp), targetXp);
    if (!Number.isFinite(boundary)) { report.push('no next modeled boundary'); break; }
    const batches = awardsToExceed(currentXp, boundary, xp);
    if (!runActive(state, method, batches, 'train', skill, 'Guide decision', factory.activeScale)) {
      report.push(`at ${level}: ${method.name} missing stock or first batch; stopped; inputs/batch ${eq(method.inputs)}`); break;
    }
    report.push(`${level} ${method.name}: ${num(batches * method.hours)} h, +${num(batches * xp)} XP`);
  }
  const finalXp = state.xp[skill] ?? 0;
  return `${report.join(' | ')}. Carried XP=${num(finalXp)}, bank=${eq(state.stock)}; active=${num(state.trainingHours)} h; elapsed=${num(state.elapsed)} h; ${finalXp > targetXp ? `reached ${target}` : 'incomplete'}.`;
}
const treeStages: Array<[number,string[]]> = [[1,['Normal']],[10,['Oak','Normal']],[25,['Willow','Oak']],[35,['Teak','Willow']],[45,['Maple','Teak']],[55,['Mahogany','Maple']],[60,['Yew','Mahogany']],[90,['Redwood','Yew']]];
function woodRoutes(): Variant[] {
  return [false,true].map(multi => variant(multi ? 'Multi-Tree already purchased' : 'one tree, no Multi-Tree',
    setup({ purchases: multi ? ['Multi_Tree'] : [] }), c => ({
      result: carriedRoute(c, wood, treeStages.map(([n,trees]) => [n,multi ? trees : trees.slice(0,1)]), 99),
      planner: choice(c, wood), comparison: 'Guide-selected sequence uses the ledger with carried XP and output. Axes are not bought or funded by this sequence; acquisition evaluated separately.',
    })));
}
function woodMoney(): Variant[] {
  return [variant('Woodcutting 75, Multi-Tree', setup({ levels: { Woodcutting: 75, Firemaking: 75 }, purchases: ['Multi_Tree'] }), c => {
    const ms = c.methods.forSkill(wood).filter(m => m.setup.some(x => /Magic|Yew|Mahogany/.test(x)));
    return { result: ms.map(m => `${describe(m,wood)}; pooled sale GP/h ${num(c.methods.saleValue(m.outputs, 'recurring')/m.hours)}`).join(' | '),
      planner: `${choice(c, wood)} ${choice(c, fire)}`, comparison: `The same log stock cannot simultaneously be sold and burned. At the 50% pool bonus, an odd stack of odd-price logs loses 0.5 GP to rounding compared with the pooled rate. Magic Logs burn: ${snapshotRates(c,fire,['Magic_Logs','Yew_Logs'])}` };
  })];
}
function nests(): Variant[] {
  return [variant('fresh available nest sources', setup({ levels: { Woodcutting: 60, Farming: 60, Herblore: 40 }, purchases: ['Multi_Tree'] }), c => {
    const open = c.methods.producing('melvorD:Magic_Tree_Seed').filter(m => m.inputs['melvorD:Bird_Nest']);
    const nest = c.snapshot.items['melvorD:Bird_Nest'];
    return { result: `Bird Nest sells ${nest?.sellsForGp ?? 0} GP. ${open.map(m => `opening: ${eq(m.outputs)}, sale value ${num(c.methods.saleValue(m.outputs))} GP per batch; consumes ${eq(m.inputs)}`).join(' | ') || 'No nest-opening transformation represented.'} Seed sources: ${['Potato_Seed','Strawberry_Seed','Magic_Tree_Seed'].map(n => `${n}: ${(c.snapshot.items[id(n)]?.sources ?? []).map(s => `${s.sourceName} p=${num(s.probability)} qty=${num(s.quantity)}`).join('; ')}`).join(' | ')}`,
      planner: choice(c,wood), comparison: 'Opening yields are expected and compete with unopened sales and task reserves; no guaranteed rare seed.' };
  })];
}
function atlasTrees(): Variant[] {
  return [40,45,55,90].map(level => variant(`Woodcutting ${level}, Ritual Site assumed`, setup({ levels: { Woodcutting: level }, purchases: ['Multi_Tree'] }), c => ({
    result: `Represented pairs: ${c.methods.forSkill(wood).filter(m => m.setup.length > 1).map(m => describe(m,wood)).join(' | ') || 'none'}. Unholy and Cursed are absent: ${!c.snapshot.skills[wood]?.masteryActions.some(a => /Unholy|Cursed/.test(a.name))}.`,
    planner: choice(c,wood), issue:'coverage', reason:'Ritual Site trees and its discovery requirement are not captured as playable Woodcutting actions; do not rank absent pairs.' })));
}
function later(skill: string, names: string[]): Variant[] {
  return [variant(`${skill} virtual 100`, setup({ levels: { [skill]: 100 } }), c => ({
    result: `Captured actions: ${names.map(n => `${n}=${Boolean(c.snapshot.skills[skill]?.masteryActions.some(a => a.id === id(n) || a.id.endsWith(`:${n}`)))}`).join(', ')}. ${snapshotRates(c,skill,names)}`,
    planner: choice(c,skill), issue:'coverage', reason: expansion,
  }))];
}
function heraldTrees(): Variant[] { return later(wood, ['Redwood','Spruce','Hornbeam','Grove','Linden','Elderwood','Revenant']); }

function tools(skill: string, token: string): Variant[] {
  return [variant(`${skill} tool purchase boundaries`, setup({ levels: { [skill]: 80 } }), c => {
    const shops = (c.snapshot.shopCatalog ?? []).filter(p => p.id.includes(token));
    const routed = buildRoutedUnlocks(c.snapshot,c.config).filter(u => shops.some(p => u.effects?.some(e => e.kind === 'shopPurchase' && e.purchaseId === p.id)));
    return { result: shops.map(p => `${p.name}: level ${p.requiresSkillLevel ?? 1}, ${p.gpCost} GP, effects ${JSON.stringify(p.modifiers)}`).join(' | '),
      planner: `${choice(c,skill)} Timed roadmap: ${c.timed.plan.totalExpectedHours === undefined || c.timed.plan.totalActiveHours === undefined || c.timed.plan.totalConcurrentWallHours === undefined || c.timed.plan.capePending || c.timed.plan.blockers?.length ? 'aggregate unavailable; no unlock ranking' : (c.timed.plan.unlockRoadmap ?? []).map(x => JSON.stringify(x)).join(' | ') || 'none returned'}.`,
      comparison: `Routable upgrades: ${routed.map(u => `${u.name} ${JSON.stringify(u.prerequisites)}`).join(' | ') || 'none'}. Purchases are mutually sequential and consume GP; these are prerequisites, not a claim they were acquired.` };
  })];
}
function gear(skill: string, names: string[], items: string[]): Variant[] {
  return [variant(`${skill} isolated booster checks`, setup({ levels: { [skill]: 90 } }), c => {
    const skillSnap = c.snapshot.skills[skill]!;
    const probes: string[] = [];
    for (const name of names) {
      const action = skillSnap.masteryActions.find(a => a.id === id(name));
      if (!action) { probes.push(`${name}: unavailable`); continue; }
      const raw = rawActionIntervalMs(skillSnap, action, emptySimModifiers(), c.snapshot.globalModifiers.halveSkillInterval, { globalMods: c.snapshot.globalModifiers });
      const baseline = one(c,skill,name) ?? c.methods.forSkill(skill).find(m => m.id.endsWith(`:${id(name)}`));
      probes.push(`${name} baseline ${baseline ? describe(baseline,skill) : `${num(raw/1000)} s raw action, ${num(modifyXp(action.baseXp, skillSnap.xpModPct, c.snapshot.globalModifiers.halveSkillXp))} XP/success`}`);
      for (const requested of items) {
        const key = Object.keys(c.catalog.allItemModifiers).find(k => k.endsWith(`:${requested}`));
        if (!key) { probes.push(`${requested}: absent from catalog`); continue; }
        const data = c.catalog.allItemModifiers[key]!;
        const effects = [...data.modifiers,...data.statModifiers];
        const table = createModifierTable(effects.map(effect => ({ source:key, effect })));
        const query = { skillId:skill, realmId:realm, actionId:action.id, categoryId:action.category };
        const pct = table.getValue('melvorD:skillInterval',query);
        const flat = table.getValue('melvorD:flatSkillInterval',query);
        const xp = table.getValue('melvorD:skillXP',query) + table.getValue('melvorD:nonCombatSkillXP',query);
        const mods = emptySimModifiers();
        mods.skillIntervalBonusPct[skill] = pct;
        mods.skillFlatIntervalMs[skill] = flat;
        mods.skillXpBonusPct[skill] = xp;
        mods.skillMasteryBonusPct[skill] = table.getValue('melvorD:masteryXP',query);
        mods.skillDoublingBonusPct[skill] = table.getValue('melvorD:skillItemDoublingChance',query);
        mods.skillPreservationBonusPct[skill] = table.getValue('melvorD:skillPreservationChance',query);
        const patched = [...currentSkillMethods(c.snapshot,c.config,new Set([skill]),mods)].find(m=>m.id.endsWith(`:${id(name)}`));
        probes.push(`${requested}: effects ${JSON.stringify(effects)}; isolated component ${patched ? describe(patched,skill) : 'not available in generated methods'}; captured mastery XP/batch ${patched ? eq(patched.masteryByAction ?? {}) : 'unavailable'}`);
      }
    }
    return { result: probes.join(' | '), planner: choice(c,skill),
      comparison: 'Counterfactual effects are independent component calculations, not acquisition or planner choices; action-conditional effects only apply to matching actions. Preserve equipment conflicts and other effects shown in catalog.',
      issue:'coverage', reason:'Some gear effects, charges, action-specific modifiers and purchase paths are not represented by the isolated interval/XP probe.' };
  })];
}
function woodBoosts(): Variant[] {
  return gear(wood, ['Yew','Redwood'], ['Ancient_Ring_Of_Skills','Woodcutters_Hat','Firemaking_Skillcape','Woodcutting_Skillcape','Superior_Woodcutting_Skillcape','Golden_Wreath','Candelabra_Lit']);
}
function fishingGear(): Variant[] {
  return [...tools(fish,'Fishing_Rod'), ...gear(fish,['Raw_Fanfish','Raw_Whale'],['Amulet_of_Fishing','Pirates_Lost_Ring','Ancient_Ring_Of_Skills','Fishermans_Hat','Skillers_Hat','Firemaking_Skillcape','Fishing_Skillcape','Fishing_Scroll_Of_XP','Candelabra_Lit'])];
}
function cookingGear(): Variant[] {
  return gear(cook,['Basic_Soup','Salmon'],['Chefs_Hat','Chefs_Spoon','Cooking_Apron','Old_Wooden_Ladle','Cooking_Skillcape','Max_Skillcape','Superior_Cooking_Skillcape','Candelabra_Lit']);
}
function miningGear(): Variant[] {
  return [...tools(mine,'Pickaxe'),...gear(mine,['Coal_Ore','Runite_Ore'],['Miners_Hat','Mining_Scroll_Of_XP','Dirty_Mining_Boots','Mining_Lantern','Candelabra_Lit'])];
}
function crossRealm(skill: string): Variant[] {
  const action = skill === wood ? ['Redwood'] : skill === fish ? ['Raw_Fanfish'] : skill === fire ? ['Magic_Logs'] : skill === cook ? ['Basic_Soup'] : ['Runite_Ore'];
  const common = ['Golem_Gloves','Abyssal_Hourglass_Upright','Abyssal_Hourglass_Inverted','Abyssal_Skilling_Gem','Voidtaker_Amulet','Clue_Chasers_Insignia','Candelabra_Lit','Skillers_Hat','Skillers_Body','Skillers_Leggings','Skillers_Boots','Superior_Cape_Of_Completion'];
  const specific = skill === wood ? ['Crown_of_Madremonte','Lumberjacks_Top','Golden_Wreath'] :
    skill === fish ? ['Amulet_of_Fishing','Luminous_Lure','Fishermans_Hat'] :
    skill === fire ? ['Warm_Beanie','Peasant_Shirt','Kindling_Pouch_II'] :
    skill === cook ? ['Chefs_Hat','Cooking_Apron','Peasant_Shirt','Mortar_and_Pestle','Tiny_Spice_Jar'] : ['Miners_Helmet','Dirty_Mining_Boots','Mining_Lantern'];
  return gear(skill,action,[...common,...specific]);
}
function fishingRoutes(): Variant[] {
  const bridge: Array<[number,string[]]> = [[1,['Raw_Shrimp']],[5,['Raw_Sardine']],[8,['Raw_Blowfish']],[10,['Raw_Herring']],[20,['Raw_Trout']],[30,['Raw_Poison_Fish']],[35,['Raw_Salmon']],[40,['Raw_Lobster']],[50,['Raw_Swordfish']],[55,['Raw_Fanfish']],[75,['Raw_Cave_Fish']],[85,['Raw_Manta_Ray']],[95,['Raw_Whale']]];
  const secretRoute: Array<[number,string[]]> = [[1,['Raw_Shrimp']],[5,['Raw_Sardine']],[8,['Raw_Blowfish']],[10,['Raw_Herring']],[15,['Raw_Seahorse']],[35,['Leaping_Salmon']],[40,['Raw_Halibut']],[45,['Raw_Skeleton_Fish']],[55,['Raw_Fanfish']],[75,['Raw_Tilapia']],[85,['Raw_Manta_Ray']],[95,['Raw_Whale']]];
  return [
    variant('unlocked-free bridge', setup(), c => ({ result: carriedRoute(c,fish,bridge,99), planner:choice(c,fish), comparison:'Carried catches and XP at real model boundaries; no free upgrade or assumed area unlock.' })),
    variant('Secret Area and Barbarian Gloves', setup({ secret:true,equip:{ Gloves:'Barbarian_Gloves' } }), c => ({ result:carriedRoute(c,fish,secretRoute,99),planner:choice(c,fish),issue:'coverage',reason:'Atlas fish are missing from catalog; route stops at Halibut rather than silently using Lobster.' })),
  ];
}
function fishingMastery(): Variant[] {
  return [64,65].map(level => variant(`Fanfish mastery ${level}`, setup({ levels:{Fishing:55},pool:0,mastery:{Raw_Fanfish:level} }), c => {
    const action=c.snapshot.skills[fish]!.masteryActions.find(a=>a.id==='melvorD:Raw_Fanfish');
    const fn=one(c,fish,'Raw_Fanfish');
    const area=c.snapshot.skillCatalog?.fishingAreas.find(entry=>entry.fishIds.includes('melvorD:Raw_Fanfish'));
    const roll=action&&area?fishingActionChances(c.snapshot,c.snapshot.skills[fish]!,action,area):undefined;
    return { result:`Mastery ${action?.masteryLevel}; scoped roll ${roll?JSON.stringify(roll):'unresolved'}; ${fn ? describe(fn,fish) : 'no reliable method emitted'}. Guide 12.17 vs 17.14 XP/s are historical.`, planner:choice(c,fish),
      ...(roll && fn ? {comparison:'Raw Salmon controls at the same pier moved three points from junk to specials at mastery 50. Mastery 65 moved the remaining junk to fish. This Fanfish comparison uses that rule, not a separate live measurement.'} : {issue:'inconclusive' as const,reason:'No supported action and roll for this setup. The Raw Salmon controls did not test stacking the mastery bonus with another special chance modifier.'}) };
  })).concat([24.99,25].map(pool => variant(`pool ${pool}%`,setup({levels:{Fishing:55},pool}), c => ({result:`${snapshotRates(c,fish,['Raw_Fanfish'])}; pool ${pool}%.`,planner:choice(c,fish),comparison:'At 25% the per-skill Melvor pool checkpoint removes junk; below it the area roll retains junk.'}))));
}
function cookOrSell(): Variant[] {
  return [variant('Fishing and Cooking 35',setup({levels:{Fishing:35,Cooking:35}}),c=>{
    const raw=one(c,fish,'Raw_Salmon'), cooked=one(c,cook,'Salmon');
    if(!raw||!cooked) return {result:'Salmon methods unavailable',planner:choice(c,fish),issue:'coverage'};
    const paths=boundedSupply(c.methods.solve(cooked,{batches:1}));
    return {result:`Catch: ${describe(raw,fish)}; sold gross ${num(c.methods.saleValue(raw.outputs)/raw.hours)} GP/h. Cook: ${describe(cooked,cook)}; sale ${num(c.methods.saleValue(cooked.outputs))} GP/batch. Resolved recurring supplies: ${paths ? paths.map(p=>`${num(p.activeHours)} active h, ${num(p.passiveHours)} passive h, ${eq(p.stock)}, steps ${p.steps.map(s=>s.method.name).join(' → ')}`).join(' | ')||'no resolved path' : 'search budget exhausted'}.`,planner:`${choice(c,fish)} ${choice(c,cook)}`,comparison:'Per-batch catches sold and consumed are alternative uses; do not sum both.', ...(!paths ? {issue:'inconclusive' as const,reason:'The recurring supply frontier did not finish within the focused work budget.'} : {})};
  })];
}
function secret(): Variant[] {
  return [
    { label:'no bottle', opts:{levels:{Fishing:45},secret:false,bottleFound:false} },
    { label:'bottle discovered but unread',opts:{levels:{Fishing:45},secret:false,bottleFound:true} },
    { label:'bottle read',opts:{levels:{Fishing:45},secret:true,bottleFound:true} },
    { label:'Fishing 99, read, no cape',opts:{levels:{Fishing:99},secret:true,bottleFound:true} },
    { label:'Fishing 99, read, cape',opts:{levels:{Fishing:99},secret:true,bottleFound:true,equip:{Cape:'Fishing_Skillcape'}} },
  ].map(({label,opts})=>variant(label,setup(opts),c=>{
    const special = c.snapshot.skillCatalog?.fishingAreas.find(a=>a.id==='melvorD:SecretArea');
    const available=one(c,fish,'Raw_Seahorse');
    const expected=c.snapshot.fishingSecretAreaUnlocked;
    return {result:`${snapshotRates(c,fish,['Raw_Seahorse','Raw_Skeleton_Fish','Raw_Magic_Fish'])}; read=${expected}, bottle discovered=${c.snapshot.items['melvorD:Message_In_A_Bottle']?.discovered}; area ${JSON.stringify(special)}.`,planner:choice(c,fish),
      ...(available&&!expected ? {issue:'invalid' as const,reason:'Model permits Secret Area after finding but before reading the Bottle. It must not be counted as accessible.'} : {}),
      comparison:'Fish batch yields raw catch; special item rate and Prayer/food utility are not included in the batch output.'};
  }));
}
function strength(): Variant[] {
  return [39,40].map(level=>variant(`Strength ${level}`,setup({levels:{Fishing:70,Strength:level},equip:{Gloves:'Barbarian_Gloves'}}),c=>{
    const fishMethods=actions(c,fish,['Leaping_Trout','Leaping_Salmon','Leaping_Broad_Fish']);
    const combat=c.methods.forSkill('melvorD:Strength').filter(m=>m.hours>0).sort((a,b)=>(b.xp['melvorD:Strength']??0)/b.hours-(a.xp['melvorD:Strength']??0)/a.hours)[0];
    return {result:`${fishMethods.map(m=>`${describe(m,fish)}, Strength ${num((m.xp['melvorD:Strength']??0)/m.hours)} XP/h`).join(' | ')}; current accessible Strength batch ${combat?describe(combat,'melvorD:Strength'):'none'}.`,planner:`${choice(c,fish)} ${choice(c,'melvorD:Strength')}`,comparison:'Incidental Strength and direct training have different other rewards, equipment and supply constraints.'};
  }));
}
function lure(): Variant[] {
  return [variant('Secret Area, isolated lure modifier',setup({levels:{Fishing:80},secret:true,bottleFound:true}),c=>{
    const area=c.snapshot.skillCatalog?.fishingAreas.find(a=>a.id==='melvorD:SecretArea');
    const effect=c.catalog.allItemModifiers['melvorItA:Luminous_Lure']?.modifiers ?? [];
    if(!area)return {result:'Secret Area unavailable',planner:choice(c,fish),issue:'coverage'};
    const base=fishingCatchChances(area,c.snapshot.globalModifiers.cannotFishJunk,c.snapshot.globalModifiers.fishingSpecialShiftPct);
    const shifted=fishingCatchChances(area,c.snapshot.globalModifiers.cannotFishJunk,c.snapshot.globalModifiers.fishingSpecialShiftPct-5);
    const m=one(c,fish,'Raw_Magic_Fish');
    return {result:`Lure effects ${JSON.stringify(effect)}. No lure ${JSON.stringify(base)}, isolated −5 special shift ${JSON.stringify(shifted)}; ${m?num(1/m.hours):'unknown'} attempts/h.`,planner:choice(c,fish),comparison:'These are Melvor area roll components; not Whisperfish, no extra-fish outcome or Lost Ring rate inferred.'};
  })];
}
function familiarGap(skill: string,a: string,b: string): Variant[] {
  return [variant('captured familiar comparison',setup({levels:{[skill]:90,Summoning:90}}),c=>({
    result:`${a}/${b} synergy entries: ${(c.snapshot.synergyCatalog??[]).filter(s=>s.key.includes(a)&&s.key.includes(b)).map(s=>JSON.stringify(s)).join(' | ')||'not captured'}. Current mastery batches ${c.methods.forSkill(skill).slice(0,3).map(m=>`${m.name}: ${eq(m.masteryByAction??{})} mastery XP/batch`).join(' | ')}.`,
    planner:choice(c,skill),issue:'coverage',reason:'The alternative familiar synergy or Ameria max-Star multiplier is absent from the captured active synergy catalog; no result invented.' }))];
}

function bonfires(): Variant[] {
  const stages: Array<[number,string[]]> = [[1,['Normal_Logs']],[10,['Oak_Logs']],[25,['Willow_Logs']],[35,['Teak_Logs']],[45,['Maple_Logs']],[55,['Mahogany_Logs']],[60,['Yew_Logs']],[75,['Magic_Logs']]];
  const stock = Object.fromEntries(stages.map(([,v])=>[v[0]!,100_000]));
  return [false,true].map(pot=>variant(pot?'Controlled Heat IV supplied':'no Controlled Heat',setup({bank:{...stock,...(pot?{'melvorF:Controlled_Heat_Potion_IV':10000}:{})}}),c=>({
    result:`${carriedRoute(c,fire,stages,99)} Current estimated Magic/Yew actions: ${snapshotRates(c,fire,['Magic_Logs','Yew_Logs'])}.`,
    planner:choice(c,fire),comparison:'Controlled Heat present in bank causes the model to estimate full bonfire bonus; it is not an independently selected active bonfire. Compare 1.2.2 timings only as historical, excluding lighting costs.',
    issue:'coverage',reason:'Current generator estimates bonfire at 50% without potion or 100% with a banked potion, and cannot force a no-bonfire training sequence or certify exact relight charges.'
  })));
}
function fireSupplies(): Variant[] {
  return [variant('Firemaking 75, Woodcutting 75',setup({levels:{Firemaking:75,Woodcutting:75},purchases:['Multi_Tree']}),c=>{
    const methods=actions(c,fire,['Magic_Logs','Yew_Logs','Redwood_Logs']);
    const resolved=methods.map(m=>{
      const p=boundedSupply(c.methods.solve(m,{batches:1}));
      return `${describe(m,fire)}; recurring ${p ? p.map(x=>`${num(x.activeHours)} active h, ${x.steps.map(s=>s.method.name).join(' → ')}`).join(' | ')||'no resolved path' : 'search budget exhausted; inconclusive'}`;
    });
    return {result:resolved.join(' | '),planner:choice(c,fire),comparison:'Replenishment is charged separately from burn time and depends on available suppliers; starting stock was not liquidated.'};
  })];
}
function amulets(): Variant[] {
  return gear(fire,['Magic_Logs','Yew_Logs'],['Burning_Amulet_of_XP','Burning_Amulet_of_Ash','Burning_Amulet_of_Gold','Burning_Amulet_of_Stardust']);
}
function kitchens(): Variant[] {
  return [
    variant('no Furnace or Pot',setup({levels:{Cooking:35,Smithing:25,Firemaking:15}}),c=>({
      result:`${snapshotRates(c,cook,['Salmon','Bread','Basic_Soup'])}; shop ${JSON.stringify((c.snapshot.shopCatalog??[]).filter(s=>/Basic_Furnace|Basic_Pot/.test(s.id)))}`,
      planner:choice(c,cook),comparison:'Reported shop requirements and missing station distinguish access from rate. Farming ingredients are inputs, not free XP.'
    })),
    variant('Furnace and Pot purchased',setup({levels:{Cooking:35,Smithing:25,Firemaking:15},purchases:['Basic_Furnace','Basic_Pot']}),c=>({
      result:snapshotRates(c,cook,['Salmon','Bread','Basic_Soup','Meat_Pizza_Slice']),planner:choice(c,cook),
      comparison:'The purchases are assumed paid (500 Normal Logs + 900 Bronze Bars), and first-batch stock and continuing Farming/Fishing supply remain required.'
    })),
  ];
}
function passiveFood(): Variant[] {
  return [variant('Cooking 35, both stations',setup({levels:{Cooking:35,Smithing:25,Firemaking:15},purchases:['Basic_Furnace','Basic_Pot']}),c=>({
    result:`Unlocked passive slots ${c.snapshot.skills[cook]?.cookingPassiveSlotsUnlocked ?? 'not captured'}; cooking methods by lane ${c.methods.forSkill(cook).map(m=>`${m.name}: ${m.lane}`).join(' | ')}.`,
    planner:choice(c,cook),issue:'coverage',reason:'Current methods do not enumerate simultaneous passive Cooking food batches; the reference establishes no passive skill/mastery XP, but throughput is not measured.'
  }))];
}
function pigMole(): Variant[] {
  const levels={Cooking:35,Fishing:35,Mining:30,Smithing:25,Firemaking:15,Summoning:25};
  const common: Setup={levels,purchases:['Basic_Furnace','Basic_Pot'],marks:{Pig:6,Mole:16},bank:{'melvorF:Summoning_Familiar_Pig':25,'melvorF:Summoning_Familiar_Mole':25}};
  return [
    { label:'no synergy, no Cooking Gloves', opts:common },
    { label:'Pig + Mole, no Cooking Gloves', opts:{...common,equip:{Summon1:'melvorF:Summoning_Familiar_Pig',Summon2:'melvorF:Summoning_Familiar_Mole'}} },
    { label:'no synergy, charged Cooking Gloves', opts:{...common,equip:{Gloves:'Cooking_Gloves'},charges:{Cooking_Gloves:1}} },
    { label:'Pig + Mole, charged Cooking Gloves', opts:{...common,equip:{Summon1:'melvorF:Summoning_Familiar_Pig',Summon2:'melvorF:Summoning_Familiar_Mole',Gloves:'Cooking_Gloves'},charges:{Cooking_Gloves:1}} },
  ].map(({label,opts})=>variant(label,setup(opts),c=>{
    const active=getActiveSummoningSynergy(c.save,c.catalog);
    const mining=one(c,mine,'Coal_Ore');
    const miningRate=mining ? (mining.outputs[coal]??0)/mining.hours : undefined;
    const tablets=['melvorF:Summoning_Familiar_Pig','melvorF:Summoning_Familiar_Mole'];
    let cost: string | undefined;
    const examples=['Salmon','Bread','Basic_Soup'].map(name=>{
      const m=one(c,cook,name), a=c.snapshot.skills[cook]?.masteryActions.find(x=>x.id===id(name));
      if(!m||!a)return `${name}: unavailable`;
      const out=(m.outputs[coal]??0)/m.hours;
      const failure=1-(a.successChancePct??70)/100;
      const delta = miningRate!==undefined ? ` (${num(out - miningRate)}/h versus Mining)` : '';
      if(name==='Salmon' && active?.key==='melvorF:Mole|melvorF:Pig' && !c.snapshot.items[id('Cooking_Gloves')]?.equipped && miningRate!==undefined) {
        const inputs=tablets.map(tablet=>`${tablet.split('_').at(-1)} ${num((m.inputs[tablet]??0)/m.hours)} tablets/h (${c.snapshot.items[tablet]?.bankQty ?? 0} banked)`);
        cost=`Conditional Salmon with Pig + Mole, no gloves: ${num(out)} coal/h vs Mining ${num(miningRate)} coal/h (Cooking minus Mining ${num(out-miningRate)} coal/h); ${num((m.xp[cook]??0)/m.hours/3600)} Cooking XP/s. ${inputs.join(', ')}; finite stock requires replacement to sustain these rates, which exclude replacement costs.`;
      }
      return `${describe(m,cook)}; ${num(m.xp[cook] ?? 0)} Cooking XP/attempt; success ${num(a.successChancePct??70)}%, modeled coal ${num(out)}/h${delta}; captured cooking failure ${num(100*failure)}%; batch inputs ${eq(m.inputs)}; Summoning XP ${num((m.xp['melvorD:Summoning']??0)/m.hours)}/h`;
    });
    const tabletMethods=tablets.map(tablet=>{
      const recipes=c.methods.producing(tablet).filter(method=>method.leadSkillIds.includes('melvorD:Summoning'));
      return `${tablet}: ${recipes.map(method=>`${num(method.outputs[tablet]??0)} tablets per ${num(method.hours*3600)} s; ${eq(method.inputs)}; ${num(method.gpCost)} GP`).join(' | ')||'no available crafting batch'}`;
    });
    return {result:`Active synergy=${active?.key??'none'}; ${examples.join(' | ')}. Mining Coal: ${mining?`${describe(mining,mine)}; modeled Coal ${num((mining.outputs[coal]??0)/mining.hours)}/h`:'unavailable'}. Tablet supply options: ${tabletMethods.join(' | ')}.`,
      ...(cost ? {cost} : {}),
      planner:`${choice(c,cook)} ${choice(c,mine)}`,
      comparison:'Conditional low-mastery comparisons only. Tablet crafting, input ingredients, shop purchase and charge renewal have costs; supplied 25 tablets and one glove charge do not sustain the hourly rates. Compare Cooking XP and coal independently.',
      ...((active && ['Salmon','Bread','Basic_Soup'].some(n=>(one(c,cook,n)?.outputs[coal]??0)===0)) ? {issue:'coverage' as const,reason:'Pig + Mole is active but a failed-cook Coal output is absent from the model; do not infer zero game coal or a winner. Verify the failure output and tablet consumption in the shared implementation.'}: {})};
  }));
}
function soups(supplied: boolean): Variant[] {
  const names=supplied?['Chicken_Soup','Banana_Bread','Spicy_Chicken_Pizza','Fancy_Meat_Pizza']:['Chicken_Soup','Beef_Mushroom_Stew','Chicken_Cream_Mushroom_Soup','Chilli_Frost_Crab','Mushroom_Soup','Basic_Soup'];
  return [variant(supplied?'precrafts supplied':'ingredients cooked',setup({levels:{Cooking:99,Smithing:25},purchases:['Basic_Furnace','Basic_Pot']}),c=>({
    result:`${snapshotRates(c,cook,names)}. Food Box I/II sources: ${['melvorF:Food_Box_I','melvorF:Food_Box_II'].map(box=>`${box}=${Object.values(c.snapshot.items).filter(i=>i.sources.some(s=>s.sourceId===box)).map(i=>i.id).join(',')}`).join(' | ')}.`,
    planner:choice(c,cook),issue:'coverage',reason:'Post-99 meals and ingredient chains are absent from the captured action catalog. A 99 Chicken Soup comparison alone cannot reproduce the late-game route or Food Box II availability.'
  }))];
}
function oreRoutes(): Variant[] {
  const main: Array<[number,string[]]>=[[1,['Copper_Ore']],[15,['Iron_Ore']],[30,['Coal_Ore']],[50,['Mithril_Ore']],[80,['Runite_Ore']]];
  const alt: Array<[number,string[]]>=[[1,['Tin_Ore']],[15,['Iron_Ore']],[30,['Coal_Ore']],[50,['Mithril_Ore']],[70,['Adamantite_Ore']],[80,['Runite_Ore']]];
  return [variant('balanced Copper/Tin, skip Adamantite',setup(),c=>({result:carriedRoute(c,mine,main,99,true),planner:choice(c,mine),comparison:'Equal Copper and Tin batches share a carried ledger. Mastery pool spends and acquired pickaxes are not automatically assumed.'})),
    variant('balanced Copper/Tin, add Adamantite',setup(),c=>({result:carriedRoute(c,mine,alt,99,true),planner:choice(c,mine),comparison:'Same balanced starting work and state, with the alternative at level 70. Mastery pool spends and acquired pickaxes are not automatic.'}))];
}
function oreMastery(): Variant[] {
  const states=[29,30].map(level=>variant(`Mithril mastery ${level}`,setup({
    levels:{Mining:50},actionMasteries:{Mining:{Mithril_Ore:level}},
  }),c=>{
    const skill=c.snapshot.skills[mine]!, action=skill.masteryActions.find(a=>a.id==='melvorD:Mithril_Ore')!, method=one(c,mine,'Mithril_Ore');
    const raw=rawActionIntervalMs(skill,action,emptySimModifiers(),c.snapshot.globalModifiers.halveSkillInterval,{globalMods:c.snapshot.globalModifiers});
    return {result:`Mastery ${action.masteryLevel}; raw swing ${num(raw/1000)} s; expected cycle with respawn ${num((method?.hours??0)*3600)} s; ${method?describe(method,mine):'unavailable'}.`,planner:choice(c,mine),comparison:'Mastery adds node HP; the separate rock respawn timer is not itself shortened.'};
  }));
  return [...states,...[49.99,50].map(pool => variant(`Mining pool ${pool}%`,setup({
    levels:{Mining:50},skillPools:{Mining:pool},actionMasteries:{Mining:{Mithril_Ore:30}},
  }),c=>{
    const skill=c.snapshot.skills[mine]!, action=skill.masteryActions.find(a=>a.id==='melvorD:Mithril_Ore')!;
    const raw=rawActionIntervalMs(skill,action,emptySimModifiers(),c.snapshot.globalModifiers.halveSkillInterval,{globalMods:c.snapshot.globalModifiers});
    const method=one(c,mine,'Mithril_Ore');
    return {result:`Mining pool ${num(skill.masteryPoolXp/skill.effectiveMasteryPoolCap*100)}%, mastery ${action.masteryLevel}; raw interval ${num(raw/1000)} s, ${method?describe(method,mine):'Mithril unavailable'}.`,planner:choice(c,mine),comparison:'The 50% pool interval bonus and per-rock mastery are distinct. A real pool spend can cross the 50% checkpoint and its XP cost must be budgeted.'};
  }))];
}
function miningGloves(): Variant[] {
  const variants: Array<{ label: string; opts: Setup }> = [
    {label:'no gloves',opts:{}},
    {label:'Mining Gloves, 500 charges',opts:{equip:{Gloves:'Mining_Gloves'},charges:{Mining_Gloves:500}}},
    {label:'Gem Gloves, 2000 charges',opts:{equip:{Gloves:'Gem_Gloves'},charges:{Gem_Gloves:2000}}},
    {label:'Gem Gloves depleted',opts:{equip:{Gloves:'Gem_Gloves'},charges:{Gem_Gloves:0}}},
  ];
  return variants.map(({label,opts})=>variant(label,setup({levels:{Mining:50},...opts}),c=>{
    const suffix=label.startsWith('Gem Gloves, 2000') ? ':gem-gloves'
      : label.startsWith('Mining Gloves') ? ':mining-gloves' : '';
    const ore=suffix
      ? c.methods.forSkill(mine).find(m=>m.id===`skill:${mine}:melvorD:Mithril_Ore${suffix}`)
      : one(c,mine,'Mithril_Ore');
    const essence=one(c,mine,'Rune_Essence');
    if(!ore||!essence)return {result:'Mining action unavailable',planner:choice(c,mine),issue:'coverage'};
    const gems=['Topaz','Sapphire','Ruby','Emerald','Diamond'];
    const oreGemGross=gems.reduce((sum,n)=>sum+(ore.outputs[id(n)]??0)*(c.snapshot.items[id(n)]?.sellsForGp??0),0);
    const gemCount=gems.reduce((sum,n)=>sum+(ore.outputs[id(n)]??0),0);
    const cost=label.startsWith('Gem Gloves, 2000')?250:label.startsWith('Mining Gloves')?150:0;
    return {result:`${describe(ore,mine)}; ${describe(essence,mine)}; gem gross ${num(oreGemGross)} GP/batch, gems ${num(gemCount)}/batch; glove cost ${cost} GP/eligible ore charge, net gem sales ${num(oreGemGross-cost)} GP/batch before other costs.`,planner:choice(c,mine),
      comparison:'Emeralds and Diamonds can instead be retained for bolts and potions; selling and retaining are separate scenarios. Compare the uncharged baseline before claiming incremental profit. The 2,000- and 500-charge purchase prices are not hourly costs after depletion.'};
  }));
}
function funding(): Variant[] {
  return [variant('mining and fishing 50, Smithing 40',setup({levels:{Mining:50,Fishing:50,Smithing:40}}),c=>{
    const candidates=[...c.methods.producing('melvorD:Mithril_Ore'),...c.methods.producing('melvorD:Gold_Bar'),...c.methods.forSkill(fish)].filter(m=>m.hours>0);
    return {result:candidates.map(m=>`${m.name}: gross sale ${num(c.methods.saleValue(m.outputs)/m.hours)} GP/h; inputs ${eq(m.inputs)}; GP cost ${m.gpCost}`).join(' | '),planner:`${choice(c,mine)} ${choice(c,fish)}; GP phase ${c.timed.phases.gp}, best ${c.timed.plan.gpComparison?.active?.name??'none'}`,comparison:'Gross per-batch output is not net profit for Gold Bars: obtain the ore, coal and time first. Initial GP and starting stock are not sold implicitly.'};
  })];
}

export const notes: Note[] = inventory.map(source => ({
  stem: source.stem,
  claims: source.entries.map(([slug,section,claim,assumptions,output,code,phases,experiment,blocker,evidence]): Claim => ({
    id:`${source.stem}:${slug}`,section,claim,assumptions,output,code,phases,
    variants:experiment(), ...(blocker?{blocker}:{}), ...(evidence?{evidence}:{evidence:baseEvidence}),
  })),
  ...(source.exclusions ? {exclusions:source.exclusions} : {}),
}));
