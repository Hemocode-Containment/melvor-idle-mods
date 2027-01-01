import { buildVirtualCombatLoadout, evaluateDetailedDungeonClear, evaluateDetailedMonsterFight, type DetailedMonsterFightResult } from '../../../estimator-core/src/combat-sim.ts';
import { finishSupplySearch } from '../../../estimator-core/src/current-methods.ts';
import type { CurrentMethod, CurrentSupplyPlan, Quantities } from '../../../estimator-core/src/current-method-model.ts';
import { miningGemDropTable } from '../../../estimator-core/src/current-skill-methods.ts';
import { currentFarmingCropBatch } from '../../../estimator-core/src/farming-township-sim.ts';
import { emptySimModifiers } from '../../../estimator-core/src/mastery-sim.ts';
import { awardsToExceed, markDiscoveryChancePct, markEquippedModifier, masteryTokenPoolXpPerAction, xpForLevel } from '../../../estimator-core/src/rates.ts';
import { thievingEconomyCycle, thievingEconomyIntervalMs } from '../../../estimator-core/src/skilling-economy-rates.ts';
import type { CompletionSnapshot } from '../../../estimator-core/src/types.ts';
import type { Checkpoint, Claim, Context, Note, Observation, Phase, State } from './model.ts';
import { startingXp } from './scenarios.ts';

type Reading = (c: Context, finding?: Pick<Observation, 'cost'>) => string;
type Probe = { code: string; phases: Phase[]; skills?: string[]; read: Reading };
type Decision = Omit<Claim, 'id' | 'section' | 'variants' | 'output' | 'code' | 'phases'> & {
  slug: string; states: State[]; probes: Probe[];
};
type Section = [string, ...Decision[]];
type Setup = {
  base?: Checkpoint; hardcore?: boolean; levels?: Record<string, number>; bank?: Record<string, number>;
  equip?: Record<string, string>; purchases?: Record<string, number>; marks?: Record<string, number>;
  mastery?: Record<string, Record<string, number>>; pools?: Record<string, number>; gp?: number;
  secret?: boolean; stars?: boolean; autoEat?: number; charges?: Record<string, number>;
  healthPet?: 'none' | 'Finn' | 'Zon';
};

const fresh: State = { base: 'fresh' }, economy: State = { base: 'economy' }, combat: State = { base: 'combat' };
const opening = [fresh, economy], progress = [fresh, economy, combat];
const hc = setup({ hardcore: true }), hcLate = setup({ base: 'combat', hardcore: true });
const late = [combat, hcLate];
const funded = setup({ gp: 500_000 });
const gloves = [fresh, funded, economy];
const tierOne = modes({ autoEat: 1 });
const startKit = modes({ equip: { Weapon: 'Bronze_Dagger' }, bank: { Shrimp: 1 } });
const steel = modes({ levels: { Attack: 5, Strength: 5, Defence: 5 }, equip: { Weapon: 'Steel_Scimitar' } });
const early = [fresh, hc, ...steel];
const farmers = modes({ levels: { Attack: 20, Strength: 20, Defence: 20, Hitpoints: 30 }, autoEat: 1,
  bank: { Shrimp: 420 }, equip: { Weapon: 'Mithril_Sword', Helmet: 'Mithril_Helmet_T_G', Platebody: 'Mithril_Platebody_T_G',
    Platelegs: 'Mithril_Platelegs_T_G', Boots: 'Mithril_Boots_T_G', Shield: 'Mithril_Shield_T_G', Gloves: 'Mithril_Gloves' } });
const wizard: Setup = { levels: { Magic: 35, Defence: 40, Attack: 40, Strength: 40, Hitpoints: 48, Slayer: 30 }, autoEat: 2,
  equip: { Helmet: 'Air_Adept_Wizard_Hat', Platebody: 'Air_Adept_Wizard_Robes', Platelegs: 'Air_Adept_Wizard_Bottoms',
    Boots: 'Air_Adept_Wizard_Boots', Shield: 'Mithril_Shield_T_G', Weapon: 'Staff_of_Air', Ring: 'Silver_Diamond_Ring', Amulet: 'Elite_Amulet_of_Magic' },
  bank: { Air_Rune: 10_000, Mind_Rune: 10_000, Shark: 1_000 } };
const paladin = modes(wizard);
const knight = modes({ ...wizard, equip: { ...wizard.equip, Gloves: 'Paladin_Gloves' } });
const defensive = modes({ ...wizard, equip: { ...wizard.equip, Amulet: 'Elite_Amulet_of_Defence', Gloves: 'Paladin_Gloves' } });
const miningStart = modes({ levels: { Crafting: 10, Smithing: 57, Mining: 50, Firemaking: 15, Fishing: 35 },
  bank: { Copper_Ore: 500, Tin_Ore: 500, Normal_Logs: 130, Leather: 90, Gold_Bar: 1, Topaz: 1 } });
const fishingStart: Setup = { base: 'economy', levels: { Summoning: 15 }, marks: { Ent: 2, Octopus: 2 }, bank: { Normal_Logs: 630 } };
const fishMid = setup(fishingStart);
const pig: Setup = { ...fishingStart, levels: { Summoning: 25, Fishing: 95, Cooking: 97 }, marks: { Ent: 2, Octopus: 3, Pig: 2 },
  purchases: { Basic_Furnace: 1, Basic_Pot: 1, Iron_Fishing_Rod: 1, Steel_Fishing_Rod: 1, Black_Fishing_Rod: 1,
    Mithril_Fishing_Rod: 1, Adamant_Fishing_Rod: 1, Rune_Fishing_Rod: 1, Dragon_Fishing_Rod: 1 } };
const whale = modes(pig);
const fishGear = setup({ ...pig, equip: { Ring: 'Pirates_Lost_Ring', Amulet: 'Amulet_of_Fishing' }, marks: { ...pig.marks, Pig: 3 } });
const secret = setup({ base: 'combat', secret: true, equip: { Gloves: 'Barbarian_Gloves' } });
const trees = setup({ levels: { Woodcutting: 90, Firemaking: 99 }, purchases: { Multi_Tree: 1 },
  mastery: { Firemaking: { Normal_Logs: 99 } }, pools: { Firemaking: 95 }, equip: { Cape: 'Firemaking_Skillcape' }, bank: { Controlled_Heat_Potion_IV: 1 } });
const crops = [fresh, ...[49, 50, 69, 70].map(level => setup({ levels: { Farming: 70 },
  mastery: { Farming: { Potatoes: level, Garum_Herb: level } }, pools: { Farming: level === 69 ? 24.99 : level === 70 ? 25 : 0 } })), economy];
const astro = modes({ levels: { Astrology: 40 }, stars: true });
const support: Setup = { base: 'economy', levels: { Astrology: 99, Runecrafting: 85, Herblore: 90, Agility: 99, Crafting: 50,
  Fletching: 99, Mining: 85, Firemaking: 99, Smithing: 99, Woodcutting: 99, Summoning: 90, Farming: 70 },
  mastery: { Herblore: { Damage_Reduction_Potion: 90, Perfect_Swing_Potion: 90, Diamond_Luck_Potion: 90 } }, pools: { Runecrafting: 25 } };
const skilled = setup(support), advanced = [skilled, setup({ ...support, hardcore: true })];
const alchemy = [fresh, ...[19, 20, 49, 50, 89].map(level => setup({ levels: { Herblore: 90 }, mastery: { Herblore: { Damage_Reduction_Potion: level } } })), skilled];
const slotStates = [fresh, ...[117, 118].map(count => setup({ purchases: { Extra_Bank_Slot: count } })),
  ...[87, 88].map(count => setup({ hardcore: true, purchases: { Extra_Bank_Slot: count, 'melvorItA:Extra_Bank_Slot': count } })),
  setup({ hardcore: true, purchases: { Extra_Bank_Slot: 88, 'melvorItA:Extra_Bank_Slot': 88 }, bank: { Bank_Slot_Token: 1 } })];
const thieving = [fresh, ...tierOne, economy, setup({ base: 'economy', equip: { Gloves: 'Thieving_Gloves' }, charges: { Thieving_Gloves: 1 } })];
const monkey = [51, 34, 26].flatMap((hp, i) => modes({ levels: { Crafting: 10, Thieving: 54, Summoning: 55, Hitpoints: hp, Agility: 40 },
  autoEat: i + 1, marks: { Leprechaun: 4, Monkey: 3 }, bank: { Lobster: 500 } }));
const healthControls = [1, 2, 3].flatMap(autoEat => (['none', 'Finn', 'Zon'] as const).map(healthPet =>
  setup({ base: 'combat', levels: { Hitpoints: 99 }, autoEat, healthPet })));
const topaz = setup({ base: 'economy', equip: { Ring: 'Gold_Topaz_Ring' } });
const emerald = setup({ base: 'economy', equip: { Ring: 'Gold_Emerald_Ring' } });
const bank = metric('computeBankSlotAdvice', ['bank'], bankReading);
const town = metric('currentTownshipTick / townHallAdvice', ['roadmap', 'gp'], townshipReading);
const farm = metric('currentFarmingCropBatch', ['routes', 'gp'], farmingReading, ['Farming']);
const gem = metric('miningActionBatch / gemGloveMethods / createGpComparisonJob', ['gp'], gemReading, ['Mining']);
const rings = metric('captureCompletionSnapshot / allowSignetDrops', ['roadmap'], ringReading);
const harvest = metric('currentSkillMethods / masteryTokenPoolXpPerAction', ['roadmap'], poolReading);
const astrology = metric('buildAstrology / astrologyConstellations', ['roadmap'], astrologyReading);
const summons = metric('currentSummoningMethods / markDiscoveryChancePct', ['pets', 'routes'], markReading, ['Summoning']);
const nest = metric('woodcuttingMethods / woodcuttingRandomOutputs', ['gp', 'routes'], nestReading, ['Woodcutting']);
const rareFish = metric('fishingActionBatch / fishingSpecialWeights', ['gp', 'routes'], fishReading, ['Fishing']);
const golbin = metric('simulateCombatCompletion / petFarms', ['roadmap', 'pets'], golbinReading);
const agility = metric('agilityMethods / agilityCatalog', ['roadmap', 'routes'], courseReading, ['Agility']);
const alt = metric('currentSkillMethods / forSkill(Magic)', ['routes'], magicReading, ['Magic']);
const basics = 'Basic advice does not specify a complete build; compare the checkpoint’s legal methods, not an optimized leveling order.';
const transit = 'No carried cross-skill script: the named unlocks, purchases and success-dependent transitions cannot be forced in an overview. Decision points are independent, not additive.';
const combatLimit = 'Owned-loadout component check, not a forced build. Manual viability is not an idle guarantee; a stocked food, rune and ammo loop must be resolved separately.';
const special = 'Only the transferable Standard/Hardcore decisions are tested. No special-mode progression or caps are imposed.';
const firstFood = 'First food: Fishing into Active Cooking';
const cropsSection = 'Passive crops and support skill investments';
const lateGoals = 'Optional early targets and later unlocks';
const faqCombat = 'Combat, death and dungeons';
const faqStyle = 'Ranged, Magic and Prayer training shortcuts';
const bird = 'Bird Nests and fishing specials';
const dishes = 'Food throughput and crop survival';
const bars = 'Ore, bars, crafted gear and potions';
const offline = 'Thieving offline and support skills';
const space = 'Mastery, Bank space and inventory decisions';
const rush = 'Minimal skilling before active combat';
const bronze = 'Bronze/Steel to gold-upgraded Mithril and Rune';
const styles = 'Three styles, Volcanic Cave, then the later Herald goal';
const laid = 'Low-attention start: passive food, gold-upgraded armor, and Auto Eat';
const fundedFish = 'Astrology and fishing-funded idle progression';
const course = 'Easier-to-build Agility and global Firemaking bonuses';
const seedSources = [items('Potato_Seed Garum_Seed Carrot_Seed Bird_Nest'), act('Thieving', 'BOB_THE_FARMER'), fight('JuniorFarmer AdultFarmer MasterFarmer')];
const trim = [act('Smithing', 'Silver_Bar Gold_Bar Mithril_Helmet Mithril_Platelegs Mithril_Boots Mithril_Platebody Mithril_Gloves Mithril_Sword'),
  items('Mithril_Helmet_T_G Mithril_Platelegs_T_G Mithril_Boots_T_G Mithril_Platebody_T_G Mithril_Shield_T_G'), metric('DropSourceSnapshot.inputs', ['roadmap'], trimReading)];
const resupply = [shop('Basic_Resupply Standard_Resupply Generous_Resupply Auto_Slayer'), items('Food_Box_I Bar_Box_I Herb_Box_I Wood_Box_I'), town];
const activeFood = [act('Fishing', 'Raw_Shrimp Raw_Magic_Fish'), act('Cooking', 'Shrimp'), farm];
const gloveClaim = 'Sell gems from 2,000 ore charges: about 762,000 GP gross, 262,000 GP net after 500,000 GP. Rune Essence is not eligible.';
const earlyTasks = 'Storage policy, Aeris worship, task rerolls, 1,000 SC per Slayer level and a 40-task trading-post sequence have no controllable scheduler.';
const inventory: Note[] = [
  note('beginners-guide', [
    ['First session and going offline',
      decision('shop-tools', 'Buy bank space and sequential tools; a running action can accrue up to 24 h offline.', opening, [bank, shop('Fishing_Rod Pickaxe')], 'The 24 h/day estimate does not simulate login resets, missed actions or an Offline Combat toggle.')],
    [firstFood,
      decision('shrimp', 'Fish Raw Shrimp at level 1 (5 Fishing XP, illustrative 1 mastery XP per catch), then Active Cook on the starting fire.', [fresh, setup({ bank: { Raw_Shrimp: 1 } })], [act('Fishing', 'Raw_Shrimp'), act('Cooking', 'Shrimp'), metric('fishingActionBatch', ['routes'], shrimpReading)]),
      decision('fires-and-gloves', 'Improve success with Cooking Gloves and mastery; buy better fires, furnace and pot.', [fresh, setup({ equip: { Gloves: 'Cooking_Gloves' }, charges: { Cooking_Gloves: 1 }, mastery: { Cooking: { Shrimp: 99 } } }), ...whale], [act('Cooking', 'Shrimp Bread Basic_Soup'), shop('Cooking_Fire Basic_Furnace Basic_Pot')], 'No player-facing charged Cooking Gloves replenishment schedule.'),
      decision('coal', 'Bonfires boost Firemaking XP while lit. Compare 40% Coal Ore from logs against mining coal.', [economy, trees, skilled], [act('Firemaking', 'Normal_Logs Oak_Logs'), act('Mining', 'Coal_Ore'), items('Coal_Ore Ash')], 'Current Firemaking estimates bonfire uptime, not a player-set lit/unlit timer.'),
      decision('fishing-rewards', 'Fish for Treasure Chest → Amulet of Fishing, either Ancient Ring or Raw Magic Fish GP.', [combat, secret], [rareFish, items('Amulet_of_Fishing Treasure_Chest Ancient_Ring_Of_Skills Ancient_Ring_Of_Mastery'), act('Fishing', 'Raw_Magic_Fish')])],
    ['First equipment and fights',
      decision('starting-skills', 'Try Woodcutting, Mining or Fishing and learn skills around level 30; compare the Max route, not an asserted optimum.', opening, [act('Woodcutting', 'Normal Oak'), act('Mining', 'Copper_Ore Tin_Ore'), act('Fishing', 'Raw_Shrimp Raw_Trout'), goals('Woodcutting:30 Mining:30 Fishing:30')]),
      decision('metal-and-trimming', 'Mine, smith and trim from Mithril upwards with silver then gold plus GP, or loot armour.', [...miningStart, economy], [...trim, fight('MithrilKnight'), items('Mithril_Helmet Mithril_Shield')], transit),
      decision('ranged-and-magic', 'Wood, bowstrings, metal, hides, gems, bags or mined essence supply the other styles; bows occupy both hands.', [fresh, skilled], [items('Bowstring Bronze_Arrows Bronze_Javelin Oak_Longbow Green_Dragonhide Basic_Bag Staff_of_Air Air_Rune Mind_Rune Elemental_Potion_I'), act('Runecrafting', 'Air_Rune Mind_Rune Staff_of_Air'), act('Fletching', 'Bronze_Arrows Bronze_Javelin')]),
      decision('food-and-styles', 'Use food, compare Attack accuracy, Strength damage and Defence evasion; active prayers and Slayer tasks add XP and coins.', progress, [fight('Chicken Cow', 'training'), fight('Mummy', 'task'), items('Bones')], 'No waiting-for-regeneration strategy, burying loop or equipment-loss model.', combatLimit)],
    ['Gem Gloves for early GP',
      decision('gem-gloves', gloveClaim, gloves, [gem], 'Charged gloves add 100 percentage points to the normal roll rather than adding a separate ordinary roll.', 'Current GP offers a recurring purchase, not a bank of free charges. Compare pre-purchase cash controls and the same fixed-state 2,000-action expectation, not a leveling ETA.', 'mining-gloves.md; non-combat-skills-completion.md §Mining'),
      decision('rock-downtime', 'Ordinary gem chance 1%; higher mastery delays 1–120 s respawns and upgraded tools improve rates.', [fresh, setup({ mastery: { Mining: { Copper_Ore: 99 } } }), skilled], [act('Mining', 'Copper_Ore Rune_Essence Gold_Ore Runite_Ore'), metric('effectiveActionIntervalMs', ['gp'], rockReading), shop('Pickaxe')])],
    [cropsSection,
      decision('seed-supply', 'Use combat Farmers, nests or Thieving to start passive Farming for food and herbs.', opening, seedSources),
      decision('crop-returns', 'Allotment/herb/tree cost 3/2/1 seeds. Survival 50%, +10 points per Compost; five applications or mastery 50 claimed safe. At crop 70 and herb 50 expect seed balance.', crops, [farm], 'The crop model selects affordable Weird Gloop or bare soil; no one-to-five Compost selector. Inspect seed depletion separately from survival.', 'Compare the same crop at the indicated mastery and pool boundaries, per harvest and per elapsed hour.', 'non-combat-skills-completion.md §Farming'),
      decision('thieving-gloves', 'Equip Thieving Gloves to improve success; XP is per successful theft.', thieving, [act('Thieving', 'MAN WOMAN'), thief('MAN WOMAN')], 'No glove depletion or automatic refill loop.'),
      decision('nest-potion', 'Buy Multi-Tree for 1M GP and use Bird Nest Potions for seeds or GP.', [economy, trees, skilled], [nest, shop('Multi_Tree'), act('Herblore', 'Bird_Nest_Potion'), items('Bird_Nest_Potion_IV')], 'The model does not optimize auto-reuse or reserve potion stock for a future tree pair.'),
      decision('support-order', 'Build affordable Agility, sustain paired tablets and buy Astrology stars for the next skill before finishing Astrology.', [fresh, ...astro, skilled], [agility, astrology, summons, goals('Agility:99 Astrology:99 Summoning:99')], transit),
      decision('alt-magic', 'Use offline two-second Alt. Magic for Blessed Offering or Superheat IV → Dragon Javelins with Nature’s Call Staff.', [fresh, skilled, combat], [alt, items('Natures_Call_Staff Dragon_Javelin Dragonite_Bar')], 'No controllable Alt. Magic spell, selected ore or offline rune-saving loop in the current skill index.')],
    [lateGoals,
      decision('tokens-and-capes', 'Claim 0.1% per mastery token; at 99 compare Woodcutting speed, Mining coal, Herblore doubling and +5% global Firemaking cape.', [fresh, trees, skilled], [harvest, items('Mastery_Token_Fishing Woodcutting_Skillcape Mining_Skillcape Herblore_Skillcape Firemaking_Skillcape'), act('Woodcutting', 'Normal'), act('Mining', 'Copper_Ore'), act('Herblore', 'Bird_Nest_Potion')]),
      decision('rings', 'Gold Topaz: +15% monster GP and Signet halves; Gold Emerald: +4% combat XP, via Crafting 50 or level-29 Mummy.', [economy, topaz, emerald, skilled], [rings, fight('Mummy'), items('Gold_Topaz_Ring Gold_Emerald_Ring Signet_Ring_Half_A Signet_Ring_Half_B')]),
      decision('autoloot', 'Clear Spider Forest for a claimed 4.55% Amulet of Looting per Spider Chest; prepare before idling.', [economy, ...late], [dungeon('Spider_Forest'), metric('DropSourceSnapshot.probability', ['roadmap'], spiderReading)], undefined, combatLimit)],
  ], [['Opening / First session and going offline', 'Cloud, navigation, wiki lookup, Quick Equip and warnings are interface advice. No Ancient Relics sidebar or login simulation.'], ['First equipment and fights', 'Loot-button timing, death recovery and the learning target as a personal preference are not estimator objectives.']]),
  note('faq-combat', [
    [faqCombat,
      decision('auto-eat', 'At 100 HP Auto Eat I gives 20 HP; 21 damage can kill. Check enemy-specific DR, status effects and upkeep rather than equipment alone.', [fresh, hc, ...tierOne], [fight('Cow FrozenArcher'), metric('evaluateDetailedMonsterFight', ['roadmap'], thresholdReading)], 'Settings, dungeon restart, death loss, Protect Item and character deletion are not simulated.', combatLimit, 'combat-and-drops-mechanics.md §Combat Rate & Idle-Safety'),
      decision('health-and-styles', 'Compare melee accuracy, max hit and evasion; Finn +10 HP, Dragonfire Shield +30 HP, obstacle HP and Herald HP 120 (1,200 base).', [fresh, ...healthControls, setup({ base: 'combat', levels: { Hitpoints: 120 }, equip: { Shield: 'Dragonfire_Shield' } })], [fight('Plant', 'training'), items('Dragonfire_Shield'), metric('PlayerCombatSnapshot.maxHitpoints', ['roadmap'], healthReading)], 'No Adventure display-scale comparison or automatic pet/equipment HP optimizer. Finn and Zon are independent synthetic pet controls, not simultaneously granted.'),
      decision('dragons', 'Against dragonbreath compare Magic speed with DR, Dragonfire Shield or Cyclops + Dragon; favor damage/doubling when safe.', late, [fight('BlackDragon', 'styles'), items('Dragonfire_Shield Summoning_Familiar_Cyclops Summoning_Familiar_Dragon')], 'No explicit Cyclops + Dragon loadout selector or per-drop defensive objective.', combatLimit),
      decision('chest-doubling', 'Spider Forest for autoloot; Chapeau Noir + Signet claimed 15% doubling, Big ol Ron capped at 100%.', [combat, setup({ base: 'combat', equip: { Helmet: 'Chapeau_Noir', Ring: 'Aorpheats_Signet_Ring' } })], [dungeon('Spider_Forest'), metric('combatLootDoublingPct', ['roadmap'], spiderReading), items('Big_ol_Ron')], 'No final-kill-only item swap, so do not infer all-wave performance in the boss-only gear.'),
      decision('spell-counts', 'Ancient spells are count unlocks at 100 clears; distinguish Archaic 1/100 and randomized dungeon loot.', [fresh, combat], [metric('CombatCatalogSnapshot.spells', ['roadmap'], spellsReading)], 'No expansion Archaic spell progression path in the base catalog.'),
      decision('malcs', 'Volcanic Cave Malcs uses a claimed 520 rather than listed 982; distinguish peak before and after DR.', late, [fight('MalcsTheGuardianOfMelvor', 'styles'), dungeon('Volcanic_Cave')], undefined, combatLimit)],
    [faqStyle,
      decision('longbow', 'Longbows: Accurate before Ranged 5, Rapid after; produce or loot ammo and favor Ranged against Magic and God Dungeons.', [setup({ levels: { Ranged: 4 } }), setup({ levels: { Ranged: 5 } }), combat], [fight('Wizard', 'styles'), items('Bronze_Arrows Oak_Longbow'), dungeon('Air_God_Dungeon Water_God_Dungeon')], 'The loadout API has no Accurate/Rapid switch. Compare actual Ranged equipment, not an attributed longbow rotation.'),
      decision('spell-costs', 'Runecraft gear and runes, match staves and elemental spells. Curses/auroras are utility, not direct XP; Ancient excludes curses.', [economy, combat], [fight('RuneKnight', 'styles'), act('Runecrafting', 'Air_Rune Staff_of_Air'), metric('CombatCatalogSnapshot.spells', ['roadmap'], spellsReading)], 'No forced curse/aurora rotation or independent XP attribution.'),
      decision('noncombat-training', 'Blessed Offering and Bones supply points, combat prayer trains XP. Compare Superheat and Barbarian Fishing Strength.', [combat, secret], [alt, fight('Cow', 'styles'), act('Fishing', 'Leaping_Trout Leaping_Salmon'), items('Bones Raw_Skeleton_Fish')], 'No discrete bury/Blessed Offering conversion or Superheat spell choice.')],
    ['Slayer coins and area effects',
      decision('slayer', 'Auto Slayer before access items, armour and Skull Cape. Compare 5% area + 10% task XP, 10% HP coin shortcut and Holy Isles +20 → +10% cost after two 5% pieces.', [economy, combat], [fight('Cow Paladin', 'task'), shop('Auto_Slayer Skull_Cape Climbing_Boots Blazing_Lantern'), metric('slayerCategories / combatSummary', ['roadmap'], slayerReading)], 'No fixed tier/reroll sequence or guaranteed two-piece loadout. Never treat the nominal flat coin shortcut as a universal award.', combatLimit, 'combat-and-drops-mechanics.md §Slayer, Dungeons & Strongholds')],
  ], [['Combat, death and dungeons', 'Offline/restart UI, stack loss, recovery, Adventure cosmetics and Hardcore deletion do not create modeled time or replacement costs.']]),
  note('faq-saves-and-modes', [
    ['Saves, modes, expansions and troubleshooting',
      decision('post-99', 'Herald extends training to 120, can dilute mastery pools and offers Meteorites. Compare 99 and 120 rather than interpreting virtual XP as action mastery.', [fresh, skilled, combat], [goals('Mining:120 Astrology:120 Hitpoints:120'), harvest, act('Mining', 'Meteorite_Ore')], 'No purchase-time XP reset or simulated entitlement change; the three controls already have expansions.'),
      decision('township-income', 'Use passive Township GP/resources to help fund progression.', opening, [town], 'Adventure skill-cap and purchase schedules are not Standard/Hardcore outputs.')],
  ], [['Save transfer and recovery / Mods and bugs', 'Backup, login, device, mod, support and crash procedures do not advise simulated actions.'], ['Adventure / Hardcore / Demo / full / expansions', 'Mode selection, deletion, storefront transfer, pricing and Adventure-specific unlock constraints are outside the two supported progression modes.']]),
  note('faq-skilling-and-bank', [
    [bird,
      decision('million-nests', 'Stack interval, quantity and drops for 1M nests: baseline 0.5%, target 0.25 s and about two days. Redwood for XP, Magic for GP.', [fresh, trees, skilled], [nest, act('Woodcutting', 'Redwood Magic')], 'The FAQ does not specify a complete floor-interval build. A fixed-rate stack estimate is not a leveling route or completion item count.'),
      decision('specials', 'Use ≥1% Special waters; Seahorse for frequency versus Skeleton Fish for Prayer. Both Ancient Rings equally weighted; quantity matters for tasks.', [combat, secret], [rareFish, act('Fishing', 'Raw_Seahorse Raw_Skeleton_Fish Raw_Shrimp')], 'Current catch batches do not supply every special stack; table weights alone are conditional on a Special roll.'),
      decision('chests-and-junk', 'Read the first bottle, equip Barbarian Gloves. Treasure Chest 3.72% of Specials, opening worth about 4× sale; Rope → Bowstring or Rags to Riches I for junk.', [combat, secret], [metric('CurrentMethods.producing / saleValue', ['gp'], chestReading), act('Fishing', 'Leaping_Trout Raw_Seahorse'), items('Message_In_A_Bottle Barbarian_Gloves Bowstring Rope')], 'No automatic bottle consumption, junk spell choice or non-sale inventory preference.'),
      decision('rare-odds', 'The FAQ mixes 1/33,333 and 0.03%, quoting 23,105 / 76,752 / 153,504 actions at 50/90/99%.', [fresh], [metric('early.ts: oddsReading', ['roadmap'], oddsReading)], 'Illustrative geometric averages, not an identified drop or a guarantee.')],
    [dishes,
      decision('passive-meals', 'Active chicken soup plus passive whales and carrot cake, including gathering time. Passive cooking is slower, no Perfect, XP or mastery.', [...whale, fishGear], [act('Cooking', 'Chicken_Soup Whale Carrot_Cake'), shop('Basic_Furnace Basic_Pot'), metric('cookingPassiveSlotsUnlocked', ['routes'], cookingReading)], 'No forced simultaneous meal queue. Do not add the three recipe times or claim active rates apply passively.'),
      decision('regular-and-burnt', 'Disable Perfect for regular-cook Township requirements. Downgrades save slots but are not cooking; farm Burnt Cave Fish from Tentacle.', [economy, combat], [act('Cooking', 'Shrimp Cave_Fish'), items('Shrimp_Perfect Shrimp Burnt_Cave_Fish'), fight('Tentacle')], 'No Perfect toggle, stockpile collection, auto-equip or task-credit replay.'),
      decision('fires', 'Improve fires, wear the Firemaking cape for +5% global XP, master logs to 99 for global mastery.', [fresh, trees], [harvest, shop('Cooking_Fire'), act('Cooking', 'Shrimp'), act('Firemaking', 'Normal_Logs')]),
      decision('gloop', 'Start with three Potato Seeds; prefer Weird Gloop to Compost for survival and yield even past 25% pool. Trees need external seeds.', crops, [farm, items('Weird_Gloop Compost')], 'No explicit bulk planting fee or Compost count control. Check the reconstructed death modifier, not a presumed checkpoint.', basics, 'non-combat-skills-completion.md §Farming'),
      decision('farm-seeds', 'Nests, Thieving and combat supply seed; infrequent harvests slow mastery tokens.', opening, [...seedSources, harvest])],
    [bars,
      decision('gloves', 'Gem Gloves net ~262k GP; use Mining/Gem Gloves on ores, not Essence or gem veins. Retain gems for jewelry, potions, bolts and Devil.', gloves, [gem, shop('Mining Gem'), items('Gold_Emerald_Ring Emerald_Bolts Summoning_Familiar_Devil')], 'Historical v1.1.1 residual-charge warning is not a v1.3.1 rule. No independent charged Mining Gloves offer or vein HP ledger.', basics, 'mining-gloves.md'),
      decision('node-hp', 'Avoid node damage to reduce downtime. Herald mining and Astrology can add Gem Vein or Meteorite HP early.', [fresh, skilled], [metric('effectiveActionIntervalMs', ['gp'], rockReading), act('Mining', 'Meteorite_Ore')], 'No persistent expansion vein/meteor HP supply in the base action list.'),
      decision('coal-and-bars', 'Mining versus +1 coal from Mining cape, Trader or Pig + Mole Cooking. Compare Smithing to Superheat; two answers disagree on coal-free tiers.', [economy, skilled], [act('Mining', 'Coal_Ore Iron_Ore'), act('Smithing', 'Steel_Bar Rune_Bar Dragonite_Bar'), act('Cooking', 'Shrimp'), alt, items('Mining_Skillcape Coal_Ore')], 'Cannot select Superheat tiers, a Trader exchange or Pig + Mole in this activity index. Do not subtract coal from Smithing.'),
      decision('combat-supplies', 'Loot instead of smithing; Black Dragons for Black Dragonhide, Thieving for Basic Bags. Check Impending Darkness before post-99 Smithing equipment.', [economy, combat], [items('Black_Dragonhide Basic_Bag Rune_Platebody'), fight('BlackDragon RuneKnight'), goals('Smithing:120')], 'The current base equipment selector does not certify expansion equip prerequisites.'),
      decision('combination-runes', 'Prefer Combination Runes; compare base Rune XP at the 25% pool checkpoint (claimed 250% of normal).', [setup({ ...support, pools: { Runecrafting: 24.99 } }), skilled], [act('Runecrafting', 'Air_Rune Fire_Rune Mist_Rune Lava_Rune'), harvest]),
      decision('potion-tiers', 'Recipe mastery 1/20/50/90 selects I/II/III/IV. Compare 3:1 upgrades and Herblore Potion for skipped tiers; Toxic Maker Gloves for Deadly Toxins.', alchemy, [act('Herblore', 'Damage_Reduction_Potion'), items('Damage_Reduction_Potion_I Damage_Reduction_Potion_II Damage_Reduction_Potion_III Damage_Reduction_Potion_IV Herblore_Potion_IV Deadly_Toxins_Potion')], 'No expansion toxin recipe or selectable auto-reuse menu in the Base Game batches.')],
    [offline,
      decision('theft-safety', 'Compare post-DR max hit against Auto Eat and bring food; do not assume v1.1.1 DR potions or prayers cost no charges.', thieving, [thief('MAN WOMAN MARAUDER FISHERMAN'), act('Thieving', 'MAN WOMAN')], 'Offline/stun/bank-full settings and historical free protection are not player-facing switches.', basics, 'thieving-targets.md'),
      decision('course-gaps', 'A missing obstacle 7 disables 8–10. Compare a connected sequence with the build requirements and task tradeoffs.', [fresh, skilled], [agility], 'The saved course does not expose a restart timer or optimize arbitrary obstacle replacements.'),
      decision('ent', 'Find a mark and make one Ent batch with logs and green shards, then use tablets. Pairing spends 2 primary + 1 secondary.', [fresh, fishMid, ...whale], [summons, act('Summoning', 'Ent Octopus Pig'), act('Fishing', 'Raw_Shrimp')]),
      decision('dust', 'Buy permanent dust upgrades; Devil + Owl adds four ordinary Stardust and removes Golden Stardust. Meteorites can accumulate before unlock.', [fresh, ...astro, skilled], [astrology, act('Astrology', 'Deedree Terra'), items('Summoning_Familiar_Devil Summoning_Familiar_Owl')], 'No Owl synergy or Meteorite deposit counter in current Base Game methods.'),
      decision('township', 'Reinvest hourly Township resources, avoid capped storage, and use Casual and Easy–Elite tasks for supplies and shop unlocks.', opening, [...resupply, bank], earlyTasks),
      decision('village', 'Use regular Golbin, not Ranged Golbin or Raid, for the 42,069-kill Township task.', [fresh, combat], [golbin, fight('Golbin RangedGolbin')], 'Pet progress and task progress are separate. No raid/task kill substitution is inferred.')],
    [space,
      decision('pool-policy', 'Spend surplus above 95%, weigh checkpoints, redeem tokens under 100%. Action mastery caps at 99, skill training may continue to 120.', [fresh, ...[94.99, 95, 100].map(p => setup({ pools: { Fishing: p } }))], [harvest, goals('Fishing:120')]),
      decision('capacity', '5M GP/slot after 118 purchases. Distinguish starting 12 versus 20, Hardcore 108 / 196 totals, 88 AP purchases at 5M AP, and tokens past cap.', slotStates, [bank], 'Tabs (quoted 100M GP) organize items but add no storage. Never exchange AP and GP.', 'Full account per checkpoint; GP and AP counts are purchases, not slot totals.', 'bank-and-progression.md §Bank Capacity Formula'),
      decision('retention', 'Protect Signet halves, Rhaelyx parts and future Strawberry Seed, Dragon Bone and Antique Vase demand; compare the Gold Topaz fallback. Pets stay active.', [economy, topaz, combat], [rings, items('Strawberry_Seed Dragon_Bones Antique_Vase Circlet_of_Rhaelyx Jewel_of_Rhaelyx'), metric('townshipCatalog.incompleteTasks', ['roadmap', 'pets'], reserveReading)], 'Bank advice ranks capacity sources; it has no sell/retain or pet deactivation control.')],
  ], [['Organization / Shop tabs', 'Tab icons, console options and Quick Equip editing do not change the modeled bank capacity.'], ['Mastery / Offline settings', 'Safe-integer limits, offline toggles, manual collection and interface warnings are not progression methods.']]),
  note('atlas-of-discovery-faq', [
    ['Cartography: explore alongside the base game', decision('cross-skill-poi', 'Start Atlas early for base-game finds or later for easier challenges; stay at the active POI.', opening, [bank, items('Old_Spyglass Damage_Reduction_Potion_IV')], 'Hex movement, POI duration, travel and survey are unsupported.')],
    ['Cartography: unattended Auto Survey', decision('survey', 'Explore manually before unattended Auto Survey and respect range and hidden-tile conditions.', opening, [bank], 'No hex queue or Auto Survey policy.')],
    ['Archaeology: maps, interval and refinements', decision('museum', 'Choose Perfect maps, rare finds or generics for Museum Tokens.', [economy, combat], [bank, items('Old_Spyglass')], 'No finite map, refinements, donation or dig-site sequence.')],
    ['Barrier combat prerequisite chain', decision('barrier', 'Cartography → Archaeology → Summoning and equipment for Barriers.', [combat], [summons], 'No Barrier combat or expansion prerequisite chain.')],
  ]),
  note('what-to-level-first-combat-focus', [
    [rush,
      decision('harold-support', 'Stock food; prioritize Astrology 60, Runecrafting 85, Mining/Smithing 40 and Agility 50→70→99 before Harold.', [...astro, ...paladin, ...advanced], [astrology, activeFood[0]!, farm, act('Runecrafting', 'Ancient_Rune'), agility, goals('Astrology:60 Runecrafting:85 Mining:40 Smithing:40 Agility:50')], `${transit} Harold is unavailable.`, 'Harold bonuses are historical source claims, not measured unlock effects.'),
      decision('aeris-tasks', 'Use Aeris, delay buildings and collect Casual Task Slayer resupplies.', [fresh, hc, economy], resupply, earlyTasks),
      decision('dr-potion', 'Compare Herblore 90/mastery 90 DR Potion IV against the Sand-Covered Treasure and task exchange.', [skilled, combat], [act('Herblore', 'Damage_Reduction_Potion'), items('Damage_Reduction_Potion_IV'), town], 'Atlas POI and task exchange are not a modeled chain.')],
    [bronze,
      decision('bronze-steel', 'Chicken, Cow or Golbin to Attack/Defence 5, then Steel and manageable Slayer tasks.', [...startKit, ...steel], [fight('Chicken Cow Golbin', 'training'), items('Bronze_Dagger Steel_Scimitar')], undefined, combatLimit),
      decision('mithril', 'Farm Mithril Knight, exchange a set and spend 525 Silver and 750 Gold Bars upgrading.', farmers, [fight('MithrilKnight'), ...trim], 'No Township exchange or forced full-set drop route.', combatLimit),
      decision('rune', 'Skip Adamant: Magic on Paladin then Rune Knight at 40–45; Magic 35, HP 48, 26% DR and Auto Eat II; Paladin Gloves precede Rune Knight.', [...paladin, ...defensive, ...knight], [fight('Paladin RuneKnight', 'styles'), items('Paladin_Gloves Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G')], 'Budget 2,000 Silver and 3,750 Gold Bars; measured owned loadout may not achieve the stated DR.', combatLimit),
      decision('ice-weapons', 'Compare Ice Sword from Ice Monster (1/10) against Frozen Cove Sword/Dagger/Battleaxe (5/53 quoted).', [...farmers, ...paladin], [fight('IceMonster'), dungeon('Frozen_Cove'), items('Ice_Sword Ice_Dagger Ice_Battleaxe')], 'Individual expectations are not the time to acquire any one of three.', combatLimit)],
    [styles,
      decision('wand', 'Match Wizard gear/spell; compare Angel or Dark Wizard Powerful wand drop against making 100 Basic wands.', [economy, ...paladin], [fight('Angel DarkWizard', 'styles'), items('Magic_Wand_Powerful Magic_Wand_Basic')], 'No forced wand crafting or combat training sequence.', combatLimit),
      decision('dhide', 'Spider Forest autoloot, D-hide 40/50/60/70, 30 clears for task 3; save five Amulets for stacking.', [...farmers, ...paladin], [dungeon('Spider_Forest'), items('Amulet_of_Looting Green_Dragonhide Blue_Dragonhide Red_Dragonhide Black_Dragonhide'), shop('LootContainerStacking')], 'Task completion and stacking expenditure are not replayed.', combatLimit),
      decision('marauder', 'Thieving Marauder can supply crossbows; Slayer resupplies provide bolts, prayer and food.', [economy, ...monkey], [thief('MARAUDER'), items('Adamant_Crossbow Rune_Crossbow Dragon_Crossbow'), ...resupply]),
      decision('volcanic', 'Continue Slayer to HP 77 then use a Volcanic Cave guide; this source omits the Volcanic-to-Herald fights.', [combat, hcLate], [dungeon('Volcanic_Cave'), fight('MalcsTheGuardianOfMelvor', 'styles')], 'Herald, Hex Mastery and post-99 expansion progression are unavailable.', combatLimit)],
  ]),
  note('what-to-level-first-laid-back', [
    [laid,
      decision('township-start', 'Aeris, delayed buildings and Casual Slayer resupplies aid a low-attention start.', [fresh, hc, economy], resupply, earlyTasks),
      decision('astrology-start', 'Astrology 40+, five ranks of Iridan/Terra/Vale and one Deedree/Ameria: claimed XP and combat accuracy boosts.', [fresh, ...astro], [astrology, act('Woodcutting', 'Normal Oak'), act('Mining', 'Copper_Ore'), fight('Cow')], 'Stars are a conditional setup; acquisition time is not included.'),
      decision('ring-start', 'Crafting 10, 90 Leather, Smithing 40, Gold Bar and Topaz for Gold Topaz Ring and Signet halves.', [...miningStart, topaz], [rings, items('Leather Gold_Bar Topaz Gold_Topaz_Ring Signet_Ring_Half_A Signet_Ring_Half_B'), act('Crafting', 'Leather_Gloves Gold_Topaz_Ring')], transit),
      decision('mithril-start', 'Mine 50, keep ore to Smithing 57, craft Mithril, task-exchange and upgrade; Firemaking or Mole + Pig for coal.', [...miningStart, ...farmers], [...trim, act('Mining', 'Copper_Ore Tin_Ore Iron_Ore Coal_Ore'), act('Firemaking', 'Normal_Logs'), summons], transit),
      decision('auto-eat-and-farmer', 'Sell leftovers and fish/mine to 1M GP for Auto Eat I; Master Farmer at HP 30 cited ~420 cooked Shrimp/h.', [...farmers, ...tierOne], [fight('JuniorFarmer AdultFarmer MasterFarmer'), act('Fishing', 'Raw_Shrimp'), act('Cooking', 'Shrimp'), bank], 'No exact progression sale bundle or fixed 420/h guarantee.', combatLimit),
      decision('gloves-optional', 'Mining or Gem Gloves are optional and not necessarily profitable at low bonuses.', gloves, [gem, shop('Mining Gem')], 'No charge/buy schedule for ore-doubling Mining Gloves.')],
    [fundedFish,
      decision('astrology-99', 'Astrology 99, cape, mastery 80/99 and priority Iridan/Terra/Arachi/Ko support skilling.', [...astro, skilled], [astrology, goals('Astrology:99'), items('Astrology_Skillcape')], 'No paid dust ledger across a leveling sequence.'),
      decision('ent-octopus', 'Craft Ent after first mark; 630 Normal Logs, Ent 2 and Octopus 2, fishing rods and Shark→Manta→Whale.', [fishMid, ...whale, fishGear], [summons, act('Summoning', 'Ent Octopus'), act('Fishing', 'Raw_Shrimp Raw_Shark Raw_Manta_Ray Raw_Whale'), shop('Fishing_Rod'), items('Normal_Logs Amulet_of_Fishing Pirates_Lost_Ring')], transit),
      decision('pig-octopus', 'Pig + Octopus has 75% additional cooked catch. Sell raw/cooked toward ~47M GP, 100–150 bank slots and Auto Eat II/III.', [...whale, fishGear], [summons, act('Fishing', 'Raw_Shark Raw_Manta_Ray Raw_Whale'), act('Cooking', 'Bread'), bank, shop('Basic_Furnace Auto_Eat')], 'Use recurring supply-resolved economics; no constant rate across Fishing 1→99.'),
      decision('bread', 'Backup Bread: 130 Normal Logs, Firemaking 15, 500 Copper and Tin → 500 Bronze Bars, Basic Furnace and Flour.', [...miningStart, ...whale], [act('Firemaking', 'Normal_Logs'), act('Mining', 'Copper_Ore Tin_Ore'), act('Smithing', 'Bronze_Bar'), act('Cooking', 'Bread'), shop('Basic_Furnace')], transit),
      decision('trader', 'At 40 Township Tasks and corresponding skill 40, use Trading Post boxes and avoid storage waste.', [economy, skilled], resupply, earlyTasks)],
    [course,
      decision('obstacles', 'Cargo Net; River Crossing/Balance Beam, Pipe Climb, Gap Jump, Mountain Climb, Tree Balance, Heat Trap, Lovely Jog, Waterfall and Skilling Pillar.', [fresh, skilled], [agility, shop('Cargo_Net'), items('Stardust Gold_Bar Silver_Bar')], 'No prescribed replacement sequence or Atlas resource budgets.'),
      decision('global-fire', 'Finish Firemaking for global XP cape and global mastery from 95% pool and each 99 log; Ash funds Prayer.', [fresh, trees, skilled], [harvest, act('Firemaking', 'Normal_Logs'), items('Firemaking_Skillcape Ash')], 'Superior cape, post-99 obstacles and elite pillar are expansion-only.')],
    ['Atlas alternative income: Pure Crystal', decision('pure-crystal', 'Mining 85, Herblore 53, Perfect Swing IV, Mining Gloves and Mole: Pure Crystal claimed 4–39.5M GP/h vs Fishing.', [skilled], [act('Herblore', 'Perfect_Swing_Potion'), summons, act('Fishing', 'Raw_Whale'), shop('Mining')], 'Pure Crystal and its POI are not base current-method candidates.')],
    ['Later alternative income: Leprechaun + Monkey Thieving', decision('leprechaun-monkey', 'Thieving 54, Summoning 55, Leprechaun 4 + Monkey 3, HP 51/34/26 for Auto Eat I/II/III.', monkey, [thief('FISHERMAN MAN WOMAN'), summons, act('Summoning', 'Leprechaun Monkey')], 'Guide delegates the target; these are conditional candidates, not its unspecified ranking.')],
  ]),
  note('save-management', [], [['Cross-platform save and purchase migration', 'Cloud sign-in, Force Save, import and entitlement matrices do not define an estimator action.']]),
  note('spreadsheets-and-theorycrafting', [
    ['Choose a calculator', decision('bank-calculator', 'The bank-cost sheet estimates cost from current to target slots.', slotStates, [bank], 'External sheet was not opened. Local advice gives the next slot, not a validated multi-slot calculator.')],
  ], [['Choose a calculator', 'Other external sheets are unvalidated pointers, not published numeric or method claims; Chaos Mode is outside Standard/Hardcore.'], ['Use a sheet', 'Copying and filling a Google Sheet are interface procedures.']]),
  note('hcco-guide', [
    ['Hardcore Combat Only opener', decision('opener', 'Plants for Potatoes; Defence then Attack then Strength. Compare 2.2 s dagger with 3.1 s battleaxe.', [hc, ...startKit.filter(s => s.changes?.includes('Hardcore')), ...steel.filter(s => s.changes?.includes('Hardcore'))], [fight('Plant', 'training'), items('Potato Bronze_Dagger Bronze_Battleaxe')], 'Combat-only and 12-slot restrictions are user challenges, not supported planner rules.', combatLimit)],
    ['Steel → Mithril → gilded Adamant', decision('metal-checkpoints', 'Combat-only stages target Steel, Mithril, (G) Adamant and melee 20/40/70; adjacent set requirements conflict.', [hc, ...farmers.filter(s => s.changes?.includes('Hardcore')), hcLate], [fight('SteelKnight MithrilKnight AdamantKnight'), dungeon('Spider_Forest'), items('Ice_Sword Adamant_Dagger')], 'No imposed combat-only route or missing equipment.', combatLimit)],
    ['Gilded Adamant or Rune → Ancient', decision('ancient-checkpoints', 'At 70/80 melee compare (G) Adamant or Rune then Ancient, Paladin Gloves, Sunset Rapier and Auto Eat II/III.', [hcLate], [fight('RuneKnight Paladin', 'styles'), dungeon('Volcanic_Cave'), items('Paladin_Gloves Sunset_Rapier Ancient_Sword Dragonfire_Shield Sandstorm_Ring')], 'Overview checkpoints are not complete drop-order or idle setups.', combatLimit)],
    ['Add Ranged and Magic → God Dungeons → Into the Mist', decision('three-styles', 'At Ranged/Magic 85 acquire gear, clear God Dungeons then Into the Mist for Passive Slot.', [hcLate], [dungeon('Air_God_Dungeon Water_God_Dungeon Earth_God_Dungeon Fire_God_Dungeon Into_the_Mist'), items('Ancient_Crossbow Mystic_Air_Staff')], 'No combat-only acquisition ledger.', combatLimit)],
    ['T90s → Unhallowed Wasteland → Impending Darkness', decision('endgame', 'Keep Shockwave/Ocean Song, sell Tidal Edge, budget upgraded rings and gloves, defeat Bane.', [hcLate], [items('Shockwave Ocean_Song Tidal_Edge'), dungeon('Impending_Darkness')], 'Wasteland, upgrade crafting and Slayer 120 checkpoint are not simulated.', combatLimit)],
  ], [['Expansion chapter pointers', 'Two chapters have no requirements/results; Abyss has no method. Linked numbered pages are outside the snapshot.']]),
  note('adventure-guide', [
    ['Melee start and Cow hide GP', decision('cow-hide', 'Trade Cow Leather for Green Dragonhide before sale: claimed +50 GP per Leather.', [fresh, economy], [metric('CurrentMethods.producing / DropSourceSnapshot', ['gp'], leatherReading), fight('Plant Cow', 'training')], 'Adventure unlock costs and combat cap are not imposed.', special)],
    ['Combat level 99 gate and unlock budget', decision('combat-mix', 'Prioritize one combat style plus Defence, HP and Prayer; compare Cow, Frozen Archer and Giant Crab with food and Prayer supply.', [fresh, combat, secret], [fight('Cow FrozenArcher GiantCrab', 'styles'), alt, act('Fishing', 'Raw_Skeleton_Fish')], 'Adventure combat caps, unlock budgets and paired level mixes are unsupported.', special)],
    ['Early Thieving after Cooking', decision('man-woman', 'Compare Man and Woman Thieving, stealth gear and food. Source cites ~4–6 h versus 8+ h without complete setups.', thieving, [thief('MAN WOMAN'), items('Thievers_Cape Golbin_Mask Sneakers'), act('Cooking', 'Beef')], 'No basis to reproduce historical timings; 93% success is not an idle safety threshold.', special)],
    ['Thieving-first completion example with Fishing supply', decision('thieving-order', 'Cooking → Slayer → Fishing → Thieving → Mining → Smithing → Prayer, with fish sales and armour trim.', [economy, skilled], [activeFood[0]!, act('Thieving', 'MAN'), ...trim, fight('Mummy')], transit, special)],
    ['Dragon Javelin completion example without Thieving', decision('javelin-order', 'Cooking → Slayer → Fishing → Mining → Smithing → Runecrafting → Magic → Prayer before Javelins; compare Jadestone Bolts.', [economy, skilled], [act('Fishing', 'Raw_Shrimp Raw_Shark'), act('Mining', 'Copper_Ore Dragonite_Ore'), act('Smithing', 'Dragon_Javelin_Heads'), alt, items('Dragon_Javelin Jadestone_Bolts')], transit, special)],
    ['Skill unlock tradeoffs', decision('cross-skill', 'Compare Farming, Fishing+Cooking, Magic Fish, Gem Gloves, Smithing, monster armour, Slayer, Firemaking and support skills.', [fresh, economy, skilled], [farm, ...activeFood.slice(0, 2), gem, ...trim, ...resupply, alt, harvest, astrology, agility, summons], 'Adventure costs and cap are not modeled; standalone methods are not an unlock ranking.', special)],
  ]),
  note('ancient-relics-guide', [
    ['Dungeon unlock path and manual clearing', decision('dungeons', 'Compare early manual first clears with idle checks; Ancient Relics cap schedule and triangle cannot transfer.', [fresh, hc, combat], [dungeon('Chicken_Coop Undead_Graveyard Spider_Forest Frozen_Cove Volcanic_Cave')], 'Random caps, relics and manual click timing are unsupported.', special)],
    ['Random skill caps and relic selection', decision('relic-drops', 'Faster actions create more opportunities; 1/1,000 Lesser Relic chance is not a skill XP chance.', [fresh, economy], [act('Mining', 'Copper_Ore Rune_Essence'), act('Fishing', 'Raw_Shrimp Leaping_Trout'), act('Woodcutting', 'Normal Oak')], 'No relic-specific drop rate, random cap or relic inventory model.', special)],
    ['Base-game cap priorities for boss progression', decision('skill-priorities', 'Slayer, Summoning, Runecrafting, Thieving, Astrology and Prayer support bosses; compare Agility, Farming and bars.', [economy, skilled], [goals('Slayer:99 Summoning:99 Runecrafting:85 Thieving:70 Astrology:85 Prayer:99'), summons, astrology, agility, farm, ...trim], 'No random offers, POI rewards or mode-specific locks.', special)],
    ['Early food and pre-Chicken Coop', decision('food-and-opener', 'Plants and Slayer food, Runes and Earth Strike + Golbin Thief for Chicken Coop.', [fresh, economy], [fight('Plant Chicken Cow', 'styles'), dungeon('Chicken_Coop'), act('Runecrafting', 'Air_Rune Mind_Rune Earth_Rune'), items('Potato Shrimp Summoning_Familiar_Golbin_Thief')], 'No manual food clicks, relic loot, caps or Atlas POIs.', special)],
    ['Undead Graveyard and Spider Forest: Magic or melee pivot', decision('pivot', 'If Runecrafting is capped pivot from Wizard equipment to gilded Mithril melee for Frozen Cove.', [economy, ...farmers, ...paladin], [dungeon('Undead_Graveyard Spider_Forest Frozen_Cove'), ...trim, items('Silver_Ruby_Necklace')], 'No cap-dependent branch, finite Atlas runes or food timing.', special)],
    ['Midgame through Throne of the Herald', decision('midgame', 'Skip Dragon/Ancient grinds for manual God Dungeon clears; prepare combat Astrology and later expansion gear.', [combat, hcLate], [dungeon('Volcanic_Cave Air_God_Dungeon Water_God_Dungeon'), astrology, items('Ring_Of_Malice_M Water_Pulse_Staff')], 'Throne gear and mode-specific clear/cap scheduling are unsupported.', special)],
  ], [['Slayer-cap lock recovery', 'Console mutation is exceptional save repair, not a normal progression strategy.'], ['Into the Abyss cap priorities', 'Abyssal skills and relic gates are not Standard/Hardcore Base Game targets.']]),
  note('golbin-raid-guide', [
    ['Goals, coins, and permanent shop priorities', decision('golden-golbin', 'Golden Golbin is also earned outside Raid; 42,069 Golbin kills are the ordinary target.', [fresh, combat], [golbin, fight('Golbin')], 'Raid coins and exclusive cosmetics have no normal completion route.', special)],
    ['Waves 1–19: establish weapon, protection, and resources', decision('normal-upkeep', 'Food, accuracy, DR, weapon and upkeep affect early survival.', [fresh, combat], [fight('Golbin', 'styles'), items('Bronze_Scimitar Adamant_Scimitar')], 'No randomized Raid rolls, waves or active eating.', special)],
    ['Wave 20+: special attack first', decision('specials', 'Compare Ocean Song, Shockwave, Stormsnap and Tidal Edge as normal owned weapons.', [combat], [items('Ocean_Song Shockwave Stormsnap Tidal_Edge'), fight('Golbin', 'styles')], 'Raid randomized specials, scaling and wave-specific rolls are not represented.', special)],
    ['Bosses every tenth wave: manual or skip', decision('boss-safety', 'Manual and idle safety differ: compare modeled enemy peak and Auto Eat floor.', [combat, hcLate], [fight('MalcsTheGuardianOfMelvor', 'styles')], 'No Raid boss wave, prayer switching, channel timing or coin skip.', special)],
    ['Magic or Ranged: wave 50 onward', decision('style-comparison', 'Magic versus Ranged depends on triangle, DR, debuff and rune/ammo sustainability.', [combat, hcLate], [fight('Golbin', 'styles'), items('Elder_Crown Guardian_Amulet Warlock_Amulet')], 'Weakening uptime and Raid item-pool choices cannot be transplanted into an ordinary fight.', special)],
    ['Wave 60+: armour, offhand, and accessories', decision('loadout', 'Compare defensive and damage equipment and shield alternatives by owned normal loadouts.', [combat, hcLate], [fight('Golbin', 'styles'), items('Glacia_God_Platebody Terran_God_Platebody Aeris_God_Platebody Guardian_Ring Deadeye_Ring')], 'Screenshots contain unlabeled icons; no fabricated exact loadout or Raid ranking.', special)],
  ], [['Efficient completion versus one deep run', 'Raid skips, coin bankroll, resets and deep-run sequence are not in the normal simulation.']]),
];

export const notes: Note[] = inventory;

function id(name: string, namespace = 'melvorD'): string {
  return name.includes(':') ? name : `${namespace}:${name}`;
}
function resolveId(name: string, ids: readonly string[], fallback = 'melvorD'): string {
  if (name.includes(':')) return name;
  return ids.find(v => v === `melvorD:${name}`) ?? ids.find(v => v === `melvorF:${name}`) ??
    ids.find(v => v.endsWith(`:${name}`)) ?? id(name, fallback);
}
function modes(input: Setup): State[] {
  return [setup(input), setup({ ...input, hardcore: true })];
}
function setup(input: Setup): State {
  const base = input.base ?? 'fresh';
  const changes = JSON.stringify({ ...input, base, mode: input.hardcore ? 'Hardcore' : 'Standard' });
  return {
    base, changes,
    prepare(save, catalog) {
      if (input.hardcore) save.header.gameMode = save.gameMode = 'melvorF:Hardcore';
      const ids = catalog.data.items.map(item => item.id);
      for (const [name, level] of Object.entries(input.levels ?? {})) {
        const skill = save.skills[id(name)];
        if (!skill) throw Error(`Missing skill ${name}`);
        skill.xp = startingXp(level); skill.unlocked = true;
      }
      for (const [skillName, actions] of Object.entries(input.mastery ?? {})) {
        const skill = save.skills[id(skillName)];
        if (!skill) throw Error(`Missing mastery skill ${skillName}`);
        skill.mastery ??= { actionMastery: {}, masteryPool: {} };
        const template = catalog.skillTemplates.find(t => t.id === id(skillName));
        for (const [name, level] of Object.entries(actions)) {
          const action = resolveId(name, template?.actions.map(a => a.id) ?? []);
          skill.mastery.actionMastery[action] = startingXp(level);
        }
      }
      for (const [skillName, pct] of Object.entries(input.pools ?? {})) {
        const skill = save.skills[id(skillName)];
        const template = catalog.skillTemplates.find(t => t.id === id(skillName));
        if (!skill || !template) throw Error(`Missing mastery pool ${skillName}`);
        skill.mastery ??= { actionMastery: {}, masteryPool: {} };
        skill.mastery.masteryPool['melvorD:Melvor'] = (template.baseMasteryPoolCap ?? template.actions.length * 500_000) * pct / 100;
      }
      for (const [name, quantity] of Object.entries(input.bank ?? {})) {
        const itemId = resolveId(name, ids);
        if (!ids.includes(itemId)) continue;
        save.bank.tabs[0] ??= {};
        save.bank.tabs[0]![itemId] = quantity;
      }
      for (const [name, quantity] of Object.entries(input.purchases ?? {})) {
        if (!catalog.data.shopCatalog) throw Error('Missing checkpoint shop catalog');
        const purchaseId = resolveId(name, catalog.data.shopCatalog.map(p => p.id));
        save.shop.itemsPurchased[purchaseId] = quantity;
      }
      if (input.autoEat) {
        for (const tier of ['I', 'II', 'III']) delete save.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${tier}`];
        for (const tier of ['I', 'II', 'III'].slice(0, input.autoEat)) save.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${tier}`] = 1;
      }
      if (input.healthPet) {
        save.pets = save.pets.filter(p => p !== 'melvorD:FinnTheCat' && p !== 'melvorItA:Zon');
        if (input.healthPet === 'Finn') save.pets.push('melvorD:FinnTheCat');
        if (input.healthPet === 'Zon') save.pets.push('melvorItA:Zon');
      }
      const equipment = save.combat.player.equipmentSets[save.combat.player.equipmentSet]?.equipment;
      if (input.equip && !equipment) throw Error('Missing equipment set');
      for (const [slot, name] of Object.entries(input.equip ?? {})) {
        const itemId = resolveId(name, ids);
        const entry = equipment!.find(e => e.slot === id(slot));
        if (!entry || !ids.includes(itemId)) continue;
        entry.equipped = true; entry.item = itemId; entry.quantity = 1;
      }
      for (const [name, quantity] of Object.entries(input.charges ?? {})) save.itemCharges[resolveId(name, ids)] = quantity;
      if (input.gp !== undefined) save.header.gp = input.gp;
      if (input.secret) {
        const skill = save.skills['melvorD:Fishing'];
        if (!skill) throw Error('Missing Fishing');
        skill.skillSpecific = { ...skill.skillSpecific, secretAreaUnlocked: true };
      }
      if (input.marks) {
        const skill = save.skills['melvorD:Summoning'];
        if (!skill) throw Error('Missing Summoning');
        const thresholds = catalog.data.skillCatalog?.summoningMarkLevels ?? [1, 6, 16, 31, 46, 61];
        const counts = Object.fromEntries(Object.entries(input.marks).map(([name, level]) =>
          [resolveId(name, catalog.summoningTemplates.map(t => t.id), 'melvorF'), thresholds[level - 1] ?? 1]));
        skill.skillSpecific = { ...skill.skillSpecific, marksUnlocked: counts };
        for (const name of Object.keys(input.marks)) {
          const template = catalog.summoningTemplates.find(t => t.id.endsWith(`:${name}`));
          if (template?.productItemId) {
            save.stats.items[template.productItemId] ??= {};
            save.stats.items[template.productItemId]!.TimesFound = 1;
          }
        }
      }
      if (input.stars) {
        const skill = save.skills['melvorD:Astrology'];
        if (!skill) throw Error('Missing Astrology');
        skill.mastery ??= { actionMastery: {}, masteryPool: {} };
        const actions = ['Iridan', 'Terra', 'Vale', 'Deedree', 'Ameria'].map(name => {
          const template = catalog.astrologyTemplates.find(t => t.id.endsWith(`:${name}`));
          if (!template) throw Error(`Missing constellation ${name}`);
          skill.mastery!.actionMastery[template.id] = startingXp(99);
          return { recipe: template.id, standardModsBought: name === 'Deedree' || name === 'Ameria' ? [1, 0] : [5, 5] };
        });
        skill.skillSpecific = { ...skill.skillSpecific, actions };
      }
    },
    verify(snapshot, save) {
      const losses: string[] = [];
      if (input.hardcore && !snapshot.isHardcore) losses.push('Hardcore mode not reconstructed');
      if (input.gp !== undefined && snapshot.gp !== input.gp) losses.push('GP not reconstructed');
      for (const [name, level] of Object.entries(input.levels ?? {})) {
        const effective = snapshot.skills[id(name)]?.level;
        if (effective !== level) losses.push(`${name} requested ${level}, reconstructed ${effective ?? 'missing'}`);
      }
      for (const [name, quantity] of Object.entries(input.bank ?? {})) {
        const itemId = resolveId(name, Object.keys(snapshot.items));
        if ((snapshot.items[itemId]?.bankQty ?? 0) !== quantity) losses.push(`${itemId} bank stock not reconstructed`);
      }
      for (const name of Object.values(input.equip ?? {})) {
        const itemId = resolveId(name, Object.keys(snapshot.items));
        if (!snapshot.items[itemId]?.equipped) losses.push(`${itemId} equipment not reconstructed`);
      }
      if (input.healthPet) {
        const expected = input.healthPet === 'Finn' ? 'melvorD:FinnTheCat' : input.healthPet === 'Zon' ? 'melvorItA:Zon' : undefined;
        if (expected && !save.pets.includes(expected)) losses.push(`${input.healthPet} pet not retained`);
        if (input.healthPet === 'none' && save.pets.some(p => p === 'melvorD:FinnTheCat' || p === 'melvorItA:Zon')) losses.push('health pet control not cleared');
      }
      for (const [skillName, actions] of Object.entries(input.mastery ?? {})) {
        const skill = snapshot.skills[id(skillName)];
        for (const [name, level] of Object.entries(actions)) {
          const action = skill?.masteryActions.find(a => a.id.endsWith(`:${name}`));
          if (!action || action.masteryLevel !== level) losses.push(`${skillName}/${name} mastery ${level} not reconstructed`);
        }
      }
      for (const [skillName, pct] of Object.entries(input.pools ?? {})) {
        const skill = snapshot.skills[id(skillName)];
        const actual = skill && skill.effectiveMasteryPoolCap > 0 ? 100 * skill.masteryPoolXp / skill.effectiveMasteryPoolCap : undefined;
        if (actual === undefined || Math.abs(actual - pct) > 0.01) losses.push(`${skillName} pool ${pct}% reconstructed ${actual ?? 'missing'}%`);
      }
      for (const [name, n] of Object.entries(input.purchases ?? {})) {
        const key = resolveId(name, Object.keys(save.shop.itemsPurchased));
        const purchase = snapshot.shopCatalog?.find(p => p.id === key);
        if (!purchase || (purchase.timesBought ?? 0) !== n) losses.push(`${key} purchase count ${n} not reconstructed`);
      }
      if (input.stars) {
        for (const name of ['Iridan', 'Terra', 'Vale', 'Deedree', 'Ameria']) {
          const expected = name === 'Deedree' || name === 'Ameria' ? [1, 0] : [5, 5];
          const constellation = snapshot.astrologyConstellations?.find(a => a.id.endsWith(`:${name}`));
          const values = constellation?.slots.filter(s => s.kind === 'standard').map(s => s.bought) ?? [];
          if (expected.some((v, index) => values[index] !== v)) losses.push(`${name} purchased stars not reconstructed`);
        }
      }
      if (input.secret && !snapshot.fishingSecretAreaUnlocked) losses.push('Secret Fishing area not reconstructed');
      if (input.autoEat && snapshot.combat.autoEatThresholdPct !== [0, 20, 30, 40][input.autoEat])
        losses.push(`Auto Eat ${input.autoEat} not reconstructed`);
      for (const [name, level] of Object.entries(input.marks ?? {})) {
        const mark = snapshot.summoningMarks?.find(m => m.id.endsWith(`:${name}`));
        const required = [0, 1, 6, 16, 31, 46, 61][level] ?? 1;
        if (!mark || mark.count < required || !mark.tabletDiscovered) losses.push(`${name} mark/tablet not reconstructed`);
      }
      for (const [name, q] of Object.entries(input.charges ?? {})) {
        const itemId = resolveId(name, Object.keys(snapshot.items));
        if (save.itemCharges[itemId] !== q) losses.push(`${itemId} charges not retained`);
      }
      return losses.length ? losses.join('; ') : undefined;
    },
  };
}
function metric(code: string, phases: Phase[], read: Reading, skills?: string[]): Probe {
  return { code, phases, read, skills };
}
function decision(slug: string, claim: string, states: State[], probes: Probe[], blocker?: string,
  assumptions = basics, evidence?: string): Decision {
  return { slug, claim, states, probes, assumptions, blocker, evidence };
}
function note(stem: string, sections: Section[], exclusions: Array<[string, string]> = []): Note {
  return {
    stem, exclusions: exclusions.map(([section, reason]) => ({ section, reason })),
    claims: sections.flatMap(([section, ...decisions]) => decisions.map(d => ({
      id: `${stem}:${d.slug}` as const, section, claim: d.claim, assumptions: d.assumptions,
      output: 'Current checkpoint and visible timed/focused advice; separately measured fixed-state component alternatives and explicit setup limitations.',
      code: [...new Set(d.probes.map(p => p.code))].join('; '),
      phases: [...new Set(d.probes.flatMap(p => p.phases))], blocker: d.blocker, evidence: d.evidence,
      variants: d.states.map((state, index) => ({
        label: `${state.base} ${state.changes ?? 'unchanged'} #${index + 1}`, state,
        measure(c: Context): Observation {
          const finding = stem === 'beginners-guide' && d.slug === 'gem-gloves' && state === fresh ? {} : undefined;
          const findings = d.probes.map(p => p.read(c, finding)).filter(Boolean);
          const skills = [...new Set(d.probes.flatMap(p => p.skills ?? []))];
          const choices = skills.map(s => visibleSkill(c, s));
          const gp = c.timed.plan.gpComparison;
          const bankChoice = c.bank.recommended;
          return {
            result: findings.join('\n'),
            ...finding,
            planner: `Timed GP phase ${c.timed.phases.gp}: ${gp?.active ? `${gp.active.name}, ${fmt(gp.active.gpPerHour)} GP/h` : 'no active GP choice returned'}${gp?.searchStopped ? ' (partial scan)' : ''}; bank: ${bankChoice.label}. ${choices.join(' ')}`,
            ...(c.adapterLoss ? { issue: 'coverage' as const, reason: `Prepared state lost fields: ${c.adapterLoss}.` } :
              d.blocker ? { issue: 'coverage' as const, reason: d.blocker } : {}),
          };
        },
      })),
    }))),
  };
}
function fmt(value: number | undefined): string {
  return value === undefined ? 'unavailable' : !Number.isFinite(value) ? 'uncomputable' : String(Math.round(value * 1000) / 1000);
}
function quantity(values: Quantities): string {
  const entries = Object.entries(values).filter(([, n]) => n !== 0);
  return entries.length ? entries.map(([k, n]) => `${k} ${fmt(n)}`).join(', ') : 'none';
}
function visibleSkill(c: Context, name: string): string {
  const skillId = id(name);
  const skill = c.timed.skills.find(s => s.skillId === skillId);
  if (!skill) return `${name} stock route absent (${c.timed.phases.routes}).`;
  const target = skill.targets.find(t => t.level === 99);
  const route = target?.currentStock;
  return `${name}: ${skill.locked ? 'locked' : target?.reached ? '99 reached' : route ? route.blockedBy ? `blocked: ${route.blockedBy}; prefix ${route.steps[0]?.action ?? 'no action'}` : `${route.steps[0]?.action ?? 'no action'}, ${fmt(route.elapsedHours)} h average elapsed` : `not returned${skill.summaryStopped ? ' (partial)' : ''}`}.`;
}
function stock(c: Context): Record<string, number> {
  return Object.fromEntries(Object.entries(c.snapshot.items).filter(([, item]) => item.bankQty > 0).map(([key, item]) => [key, item.bankQty]));
}
const supplyCache = new WeakMap<Context['methods'], Map<string, readonly CurrentSupplyPlan[]>>();
function solve(c: Context, method: CurrentMethod, count = 1, saved = false): readonly CurrentSupplyPlan[] {
  let cached = supplyCache.get(c.methods);
  if (!cached) { cached = new Map(); supplyCache.set(c.methods, cached); }
  const key = `${method.id}|${count}|${saved}`;
  const existing = cached.get(key);
  if (existing) return existing;
  const paths = finishSupplySearch(c.methods.solve(method, { batches: count, manual: true, ...(saved ? { stock: stock(c), discrete: true } : {}) }));
  cached.set(key, paths);
  return paths;
}
function describeMethod(c: Context, m: CurrentMethod): string {
  const rate = m.hours === 0 ? 'instant conversion, throughput depends on supply' : `${fmt(1 / m.hours)} batches/h`;
  return `${m.name} [${m.id}]: ${fmt(m.hours)} h/batch, ${rate}, XP ${quantity(m.xp)}, outputs ${quantity(m.outputs)}, inputs ${quantity(m.inputs)}, first inputs ${quantity(m.firstBatchInputs ?? {})}, GP ${fmt(m.gp)} − ${fmt(m.gpCost)}, ${m.idleSafe ? 'idle-safe' : 'manual'}${m.manualReason ? ` (${m.manualReason})` : ''}`;
}
function act(skillName: string, names: string): Probe {
  const wanted = names.split(' ');
  return metric('CurrentMethods.forSkill / solve', ['methods'], c => {
    const skill = c.snapshot.skills[id(skillName)];
    if (!skill) return `${skillName}: no supported skill.`;
    const candidates = c.methods.forSkill(skill.id);
    return wanted.map(name => {
      const matching = candidates.filter(m => {
        const tail = m.id.split(':').filter(Boolean);
        return m.leadSkillIds.includes(skill.id) && (tail.includes(name) || m.name.toLowerCase().includes(name.replaceAll('_', ' ').toLowerCase()));
      });
      if (!matching.length) {
        const action = skill.masteryActions.find(a => a.id.endsWith(`:${name}`));
        return `${skillName} ${name}: no eligible method${action ? ` (requires ${action.levelReq}, current ${skill.level})` : ' in indexed actions'}.`;
      }
      return matching.map(m => {
        const paths = solve(c, m);
        const best = paths.filter(p => p.batchHours > 0).sort((a, b) =>
          (b.gp + c.methods.saleValue(b.stock, 'recurring') - b.gpCost) / b.batchHours -
          (a.gp + c.methods.saleValue(a.stock, 'recurring') - a.gpCost) / a.batchHours)[0];
        return `${describeMethod(c, m)}; recurring supply ${best ? `${fmt((best.gp + c.methods.saleValue(best.stock, 'recurring') - best.gpCost) / best.batchHours)} GP/h, ${fmt(best.activeHours)} active h, ${fmt(best.passiveHours)} passive h, ${fmt(best.startingGp)} GP upfront; ${best.steps.map(s => `${s.method.name} ×${fmt(s.batches)}`).join(' → ')}` : 'no resolved supply path'}.`;
      }).join('\n');
    }).join('\n');
  }, [skillName]);
}
function items(names: string): Probe {
  return metric('BaseItemSnapshot.sources / CurrentMethods.producing', ['methods'], c => names.split(' ').map(name => {
    const itemId = resolveId(name, Object.keys(c.snapshot.items));
    const item = c.snapshot.items[itemId];
    if (!item) return `${name}: item absent from the Base Game catalog.`;
    const sources = item.sources.map(s => `${s.sourceName}: p=${fmt(s.probability)}, qty=${fmt(s.quantity)}, cost ${fmt(s.gpCost)} GP, inputs ${(s.inputs ?? []).map(i => `${i.itemId} ×${fmt(i.quantity)}`).join(', ') || 'none'}`);
    return `${item.name} (${itemId}): bank ${fmt(item.bankQty)}, equipped ${item.equipped}, sale ${fmt(item.sellsForGp)} GP; ${sources.join('; ') || 'no captured sources'}.`;
  }).join('\n'));
}
function shop(names: string): Probe {
  const wanted = names.split(' ');
  return metric('CompletionSnapshot.shopCatalog', ['roadmap'], c => wanted.map(name => {
    const purchases = (c.snapshot.shopCatalog ?? []).filter(p => p.id.toLowerCase().includes(name.toLowerCase()));
    return purchases.length ? purchases.map(p => `${p.name} (${p.id}): ${fmt(p.gpCost)} GP, ${fmt(p.scCost)} SC, ingredients ${p.itemCosts.map(x => `${x.itemId} ×${fmt(x.quantity)}`).join(', ') || 'none'}, requires ${p.requiresSkillId ?? 'no skill'} ${fmt(p.requiresSkillLevel)}, dungeon ${p.requiresDungeonId ?? 'none'} ${fmt(p.requiresDungeonCount)}, tasks ${fmt(p.requiresTownshipTasks)}, bought ${fmt(p.timesBought ?? 0)}.`).join('\n') : `${name}: no captured purchase.`;
  }).join('\n'));
}
function goals(spec: string): Probe {
  return metric('awardsToExceed / focused skill analysis / Max', ['routes', 'max'], c => {
    const skills = spec.split(' ').map(x => {
      const [name, raw] = x.split(':'); const target = Number(raw); const skill = c.snapshot.skills[id(name!)];
      if (!skill) return `${name}: unavailable.`;
      const remaining = target <= 1 ? 0 : awardsToExceed(skill.xp, xpForLevel(target), 1);
      if (skill.isCombat) return `${name} ${skill.level}→${target}: ${remaining} whole XP; combat is not a focused skilling goal.`;
      const analysis = c.analysis({ kind: 'skill', skillId: skill.id });
      const outcome = analysis?.kind === 'skill' ? analysis.targets.find(t => t.level === 99) : undefined;
      const stretch = outcome?.stretches[0];
      const supply = stretch ? c.analysis({ kind: 'supplies', skillId: skill.id, level: 99, methodId: stretch.methodId }) : undefined;
      return `${name} ${skill.level}→${target}: ${remaining} whole XP remaining; ${visibleSkill(c, name!)} Focused 99: ${outcome ? `${outcome.stretches.length} stretches${outcome.reason ? `, ${outcome.reason}` : ''}` : 'not returned'}${stretch ? `; ${stretch.name}: ${fmt(stretch.trainingHours)} training h, missing ${stretch.missing.map(m => `${m.itemId} ×${fmt(m.quantity)}`).join(', ') || 'none'}, ${fmt(stretch.missingGp)} GP, supply options ${supply?.kind === 'supplies' ? supply.options.length : 'inconclusive'}` : ''}. Intermediate target is not extrapolated from a fixed rate.`;
    });
    const max = c.focused.skillcapes?.max;
    skills.push(`Separate focused Max: ${max ? `${max.searchStopped ? `stopped (${max.searchStopped}), prefix only` : max.route.blockedBy ?? `${fmt(max.route.elapsedHours)} elapsed h`}; first action ${max.route.steps[0]?.action ?? 'none'}` : 'not returned'}.`);
    return skills.join('\n');
  });
}

function fight(names: string, kind: 'training' | 'styles' | 'task' = 'styles'): Probe {
  return metric('buildVirtualCombatLoadout / evaluateDetailedMonsterFight', ['roadmap'], c => names.split(' ').map(name => {
    const monsterId = resolveId(name, Object.keys(c.snapshot.monsters));
    const monster = c.snapshot.monsters[monsterId];
    if (!monster) return `${name}: monster absent.`;
    const styles = kind === 'training' ? (['Attack', 'Strength', 'Defence'] as const) : (['melee', 'ranged', 'magic'] as const);
    const rows = styles.map(choice => {
      const meleeSubStyle = choice === 'Attack' || choice === 'Strength' || choice === 'Defence' ? choice : 'Strength';
      const style = choice === 'Attack' || choice === 'Strength' || choice === 'Defence' ? 'melee' : choice;
      const mods = emptySimModifiers();
      const loadout = buildVirtualCombatLoadout({ snapshot: c.snapshot, style, mods, progressionMode: 'owned', meleeSubStyle, isSlayerTask: kind === 'task' });
      const f = evaluateDetailedMonsterFight({ snapshot: c.snapshot, monster, loadout, mods, allowManualClears: true, onSlayerTask: kind === 'task' });
      const available = c.methods.candidates.filter(m => m.sourceId === monster.id && m.idleSafe);
      return `${choice}: ${formatFight(f)}, owned gear ${Object.values(loadout.slots).map(s => s.name).join(', ') || 'none'}, spell ${loadout.spell?.name ?? 'none'}, usable idle candidates ${available.length}`;
    });
    return `${monster.name}, ${monster.attackType}, Slayer level ${monster.slayerLevelReq}, area ${monster.slayerAreaId ?? 'none'}, task ${kind === 'task'}:\n${rows.join('\n')}`;
  }).join('\n'));
}
export function formatFight(f: DetailedMonsterFightResult): string {
  const status = `eligibility ${f.eligibility}${f.safetyReason ? `: ${f.safetyReason}` : ''}`;
  if (f.eligibility !== 'idle') return `${status}; repeat-farm rate unavailable`;
  return `${status}, ${fmt(f.secondsPerKill)} s/kill on average, hit ${fmt(f.hitChance * 100)}%, DR ${fmt(f.loadout.damageReductionPct)}%, worst post-DR ${fmt(f.enemyMaxHitAfterDr)} vs Auto Eat floor ${fmt(f.autoEatThresholdHp)}, food ${fmt(f.foodHpPerHour)} HP/h, prayer ${fmt(f.prayerPointsPerHour)} points/h, runes ${fmt(f.runesPerHour)}/h, XP/kill ${quantity(f.xpPerKill)}`;
}
function dungeon(names: string): Probe {
  return metric('evaluateDetailedDungeonClear', ['roadmap'], c => names.split(' ').map(name => {
    const dungeonId = resolveId(name, Object.keys(c.snapshot.dungeons));
    const d = c.snapshot.dungeons[dungeonId];
    if (!d || d.monsterIds.length === 0) return `${name}: no captured dungeon/fights.`;
    const result = evaluateDetailedDungeonClear({ snapshot: c.snapshot, dungeonId, mods: emptySimModifiers(), progressionMode: 'owned', allowManualClears: true });
    const status = `eligibility ${result.eligibility}${result.safetyReason ? `: ${result.safetyReason}` : ''}`;
    return `${d.name}: ${status}; ${result.eligibility === 'idle' ? `${fmt(result.seconds)} s/clear on average, food ${fmt(result.foodHpPerClear)} HP/clear, prayer ${fmt(result.prayerPointsPerClear)}, runes ${fmt(result.runesPerClear)}` : 'repeat-clear rate unavailable'}; ${result.fights.map(w => `${w.monster.name}: ${formatFight(w.fight)}`).join('; ')}. First clear, dungeon access and supplies are separate prerequisites.`;
  }).join('\n'));
}
function thief(names: string): Probe {
  return metric('thievingEconomyCycle / currentGpActivities', ['methods', 'gp'], c => {
    const skill = c.snapshot.skills['melvorD:Thieving'];
    if (!skill) return 'Thieving unavailable.';
    return names.split(' ').map(name => {
      const action = skill.masteryActions.find(a => a.id.endsWith(`:${name}`));
      if (!action) return `${name}: target absent.`;
      const mods = emptySimModifiers();
      const interval = thievingEconomyIntervalMs(skill, action, mods);
      const cycle = thievingEconomyCycle(c.snapshot, skill, action, mods, skill.level, interval);
      const methods = c.methods.forSkill(skill.id).filter(m => m.id.includes(`:${name}`));
      return `${action.name}: requires ${action.levelReq}, current ${skill.level}, stealth ${fmt(cycle.stealth)}, perception ${fmt(cycle.perception)}, success ${fmt(cycle.successRate * 100)}%, ${fmt(cycle.expectedSecondsPerSuccess)} s/success; ${methods.length ? methods.map(m => describeMethod(c, m)).join('; ') : 'no eligible safe/manual candidate returned'}.`;
    }).join('\n');
  }, ['Thieving']);
}
function bankReading(c: Context): string {
  const x = c.bank.current, next = c.bank.nextShopSlot;
  return `Bank ${x.usedSlots}/${x.estimatedMaxSlots}, start ${x.baseSlots}, GP purchases ${x.shopSlotsPurchased}, AP purchases ${x.abyssalShopSlotsPurchased}, claimed tokens ${x.tokensClaimed}, modifier slots ${x.modifierBankSlots}; Hardcore GP cap ${x.hardcoreShopCap ?? 'none'}, at cap ${x.atHardcoreShopCap}. Next GP slot ${next.available ? 'available' : 'unavailable'}, ${fmt(next.costGp)} GP, ${fmt(next.hoursEstimate)} h; AP slot ${c.bank.nextAbyssalShopSlot ? `${c.bank.nextAbyssalShopSlot.available ? 'available' : 'unavailable'}, ${fmt(c.bank.nextAbyssalShopSlot.costAp)} AP` : 'absent'}. ${c.bank.tokenSources.slice(0, 5).map(s => `${s.label} (${fmt(s.slotsGranted)} slots, ${fmt(s.hoursEstimate)} h)`).join('; ')}.`;
}
function townshipReading(c: Context): string {
  const m = c.methods.forSkill('melvorD:Township').find(m => m.id.endsWith(':tick'));
  const advice = c.timed.plan.economySummary?.townHallAdvice;
  const hall = advice ? `${advice.status}, ${advice.builtHalls ?? 'unknown'}/${advice.maxHalls} built.${advice.status === 'complete' ? '' : ` ${advice.reason}`}` : 'not returned.';
  return `Township tick ${m ? describeMethod(c, m) : 'not available'}; population ${fmt(c.snapshot.townshipPopulation)}, task count ${fmt(c.snapshot.townshipTasksCompleted)}, buildings ${fmt(c.snapshot.townshipBuildingCount)}, current tax ${fmt(c.snapshot.townshipGpPerHour)} GP/h. Town Hall status: ${hall}`;
}
function farmingReading(c: Context): string {
  const skill = c.snapshot.skills['melvorD:Farming'];
  if (!skill) return 'Farming unavailable.';
  const pool = skill.effectiveMasteryPoolCap ? 100 * skill.masteryPoolXp / skill.effectiveMasteryPoolCap : 0;
  return ['Potatoes', 'Garum_Herb', 'Oak_Logs'].map(name => {
    const a = skill.masteryActions.find(x => x.id.endsWith(`:${name}`));
    if (!a || a.levelReq > skill.level) return `${name}: not unlocked or absent.`;
    const b = currentFarmingCropBatch(c.snapshot, skill, a, emptySimModifiers(), c.config.dailyUptimeHours);
    if (!b) return `${name}: no unlocked plots.`;
    return `${a.name}: skill ${skill.level}, mastery ${a.masteryLevel}, pool ${fmt(pool)}%, crop-death modifier ${fmt(c.snapshot.globalModifiers.farmingCropsCannotDiePct)}%; ${b.plots} captured empty plots, ${fmt(b.growthHours)} wall h, expected ${fmt(b.harvestQty)} output/plot, ${fmt(b.xpPerHarvest)} XP/plot, ${fmt(b.seedCostQty)} ${b.seedItemId ?? 'seed'}/plot upfront. No compost or seed return assumed. Projection blocked: ${b.blocker}`;
  }).join('\n');
}
function gemReading(c: Context, finding?: Pick<Observation, 'cost'>): string {
  const mining = c.snapshot.skills['melvorD:Mining'];
  if (!mining) return 'Mining absent.';
  const table = miningGemDropTable(c.snapshot);
  const tableIds = Object.keys(table);
  const rows = ['Copper_Ore', 'Rune_Essence'].map(name => {
    const action = mining.masteryActions.find(a => a.id.endsWith(`:${name}`));
    if (!action) return `${name}: action absent.`;
    const methods = c.methods.forSkill(mining.id);
    const plain = methods.find(m => m.id === `skill:${mining.id}:${action.id}`);
    const charged = methods.find(m => m.id === `skill:${mining.id}:${action.id}:gem-gloves`);
    if (!plain) return `${name}: baseline ineligible (Mining ${mining.level}, requires ${action.levelReq}).`;
    const plainGems = Object.fromEntries(tableIds.map(k => [k, (plain.outputs[k] ?? 0) * 2000]));
    if (!charged) return `${name}: ${describeMethod(c, plain)}; no Gem Gloves candidate (gives gems=${String(action.giveGems)}). Over 2,000 ordinary actions: gems ${quantity(plainGems)}; no charge effect modeled.`;
    const gemOutput = Object.fromEntries(tableIds.map(k => [k, (charged.outputs[k] ?? 0) * 2000]));
    const gross = c.methods.saleValue(gemOutput, 'recurring');
    const purchase = 500_000;
    const net = gross - purchase;
    const netDelta = net - 262000;
    const price = purchase.toLocaleString('en-US');
    if (finding && name === 'Copper_Ore') {
      const shortfall = Math.max(0, purchase - c.snapshot.gp);
      const difference = netDelta === 0 ? 'matches' : `${Math.abs(netDelta).toLocaleString('en-US')} GP ${netDelta < 0 ? 'below' : 'above'}`;
      finding.cost = `Gem Gloves on Copper: ${shortfall.toLocaleString('en-US')} GP short of buying 2,000 charges. Expected gem sales of ${gross.toLocaleString('en-US')} GP less one ${price} GP purchase leave ${net.toLocaleString('en-US')} GP net (${difference} the guide’s approximate 262,000 GP). Ore excluded; compare ordinary gems when calculating incremental profit.`;
    }
    const oreValue = c.methods.saleValue(Object.fromEntries(Object.entries(charged.outputs).filter(([k]) => !tableIds.includes(k)).map(([k, v]) => [k, v * 2000])), 'recurring');
    return `${name}, mastery ${action.masteryLevel}: baseline 2,000 actions yields gems ${quantity(plainGems)}; glove candidate 2,000 eligible charges yields gems ${quantity(gemOutput)}, gross gem sales ${fmt(gross)} GP, less one 500,000 GP purchase = ${fmt(net)} GP net from gems. Model minus approximate guide: ${fmt(gross - 762000)} GP gross, ${fmt(netDelta)} GP net. Ore and other non-gem sale ${fmt(oreValue)} GP separately, ${fmt(charged.hours * 2000)} h at fixed current mastery, method GP cost ${fmt(charged.gpCost * 2000)} GP plus charge inputs ${quantity(charged.inputs)} per action; replacement pack is 500,000 GP, not a free input. Current cash ${fmt(c.snapshot.gp)} GP: ${c.snapshot.gp >= purchase ? 'purchase affordable' : 'not enough to buy a new batch'}. No sale of prior bank stock. The charged roll replaces the ordinary outcome.`;
  });
  const gp = c.timed.plan.gpComparison;
  return `${rows.join('\n')}\nGem table ${quantity(table)}; guide says ~762,000 gross / ~262,000 net, not asserted as simulation. Timed GP ${c.timed.phases.gp}: ${gp?.active?.name ?? 'no active choice'}${gp?.searchStopped ? ' (partial)' : ''}.`;
}
function ringReading(c: Context): string {
  return `Signet enabled ${c.snapshot.globalModifiers.allowSignetDrops}; live monster drop GP bonus ${fmt(c.snapshot.combatGp?.dropGainPct)}%; selected ring ${Object.values(c.snapshot.items).filter(i => i.equipped && /Ring/.test(i.name)).map(i => i.name).join(', ') || 'none'}. Odds require an eligible action or monster level; neither half is guaranteed.`;
}
function poolReading(c: Context): string {
  return ['Fishing', 'Firemaking', 'Runecrafting'].map(name => {
    const s = c.snapshot.skills[id(name)]; if (!s) return `${name}: unavailable`;
    const pct = s.effectiveMasteryPoolCap ? 100 * s.masteryPoolXp / s.effectiveMasteryPoolCap : 0;
    const tokenXp = masteryTokenPoolXpPerAction({ realmUnlockedActions: s.realmUnlockedMasteryActions, offItemChancePct: c.snapshot.globalModifiers.offItemChancePct, baseMasteryPoolCap: s.baseMasteryPoolCap, chancePct: s.masteryTokenChancePct });
    return `${name} pool ${fmt(pct)}%, ${fmt(s.masteryPoolXp)}/${fmt(s.effectiveMasteryPoolCap)} XP, one token ${fmt(s.baseMasteryPoolCap * 0.001)} XP, ${fmt(tokenXp)} expected token pool XP/action; live XP bonus ${fmt(s.xpModPct)}%, mastery bonus ${fmt(s.masteryXpModPct)}%.`;
  }).join('\n');
}
function astrologyReading(c: Context): string {
  const cs = c.snapshot.astrologyConstellations ?? [];
  return cs.filter(x => ['Iridan', 'Terra', 'Vale', 'Deedree', 'Ameria', 'Arachi', 'Ko'].some(n => x.id.endsWith(`:${n}`))).map(x =>
    `${x.name}: level req ${x.levelReq}, mastery ${x.masteryLevel}; ${x.slots.filter(s => s.bought > 0).map(s => `${s.kind} ${s.index} ×${s.bought}: ${s.effects.map(e => `${e.modifierId} ${fmt(e.valuePerRank)}/rank`).join(', ')}`).join('; ') || 'no purchased modifiers'}.`).join('\n') || 'No constellation capture.';
}
function markReading(c: Context): string {
  const ids = ['Ent', 'Octopus', 'Pig', 'Leprechaun', 'Monkey'];
  const marks = c.snapshot.summoningMarks ?? [];
  return ids.map(name => {
    const m = marks.find(x => x.id.endsWith(`:${name}`));
    if (!m) return `${name}: no mark data.`;
    const intervalMs = 3000;
    return `${name}: ${m.count} marks, tier ${m.tier}, discovered tablet ${m.tabletDiscovered}, source skills ${m.skillIds.join(', ')}; example 3 s mastery action mark roll ${fmt(markDiscoveryChancePct(markEquippedModifier(false, false), intervalMs, m.tier))}% unequipped vs ${fmt(markDiscoveryChancePct(markEquippedModifier(false, true), intervalMs, m.tier))}% equipped.`;
  }).join('\n') + `\nUnlocked synergies: ${(c.snapshot.unlockedSummoningSynergies ?? []).join(', ') || 'none'}; actual active: ${c.snapshot.activeSummoningSynergyKey ?? 'none'}.`;
}
function nestReading(c: Context): string {
  const methods = c.methods.forSkill('melvorD:Woodcutting');
  const rows = methods.filter(m => /Magic|Redwood|Normal/.test(m.name));
  return rows.map(m => {
    const amount = m.outputs['melvorD:Bird_Nest'] ?? 0;
    const rate = m.hours > 0 ? amount / m.hours : 0;
    return `${m.name}: ${fmt(m.hours * 3600)} s/action, ${fmt(amount)} expected nests/action, ${fmt(rate)} nests/h, ${rate > 0 ? `${fmt(1_000_000 / rate)} h at fixed current rate` : 'no nest rate'}.`;
  }).join('\n') || 'No eligible tree candidate.';
}
function fishReading(c: Context): string {
  const areas = c.snapshot.skillCatalog?.fishingAreas ?? [];
  const weights = c.snapshot.skillCatalog?.fishingSpecialWeights ?? [];
  return `Areas: ${areas.map(a => `${a.name} (${fmt(a.fishChance)}% fish, ${fmt(a.junkChance)}% junk, ${fmt(a.specialChance)}% special, requires ${a.requiredItemId ?? 'none'}, secret ${a.isSecret})`).join('; ')}. Special table: ${weights.map(w => `${w.itemId} ${fmt(w.weight)}/${fmt(w.totalWeight)}`).join('; ')}. Secret unlocked ${Boolean(c.snapshot.fishingSecretAreaUnlocked)}; current special-shift ${fmt(c.snapshot.globalModifiers.fishingSpecialShiftPct)}%, bonus ${fmt(c.snapshot.globalModifiers.fishingExtraSpecialPct)}%.`;
}
function golbinReading(c: Context): string {
  const pet = Object.values(c.snapshot.pets).find(p => p.name === 'Golden Golbin');
  const normal = c.snapshot.monsters['melvorD:Golbin'];
  const ranged = c.snapshot.monsters['melvorD:RangedGolbin'];
  return `Golden Golbin ${pet?.unlocked ? 'unlocked' : 'not unlocked'}; captured source ${pet?.sourceId ?? 'missing'}, kill threshold ${fmt(pet?.weight)}, normal Golbin kills ${fmt(normal?.killCount)}, Ranged Golbin kills ${fmt(ranged?.killCount)}. Timed pet phase ${c.timed.phases.pets}: ${c.timed.plan.petFarms?.active?.petName ?? 'no active pick'}${c.timed.plan.petFarms?.searchStopped ? ' (partial)' : ''}.`;
}
function courseReading(c: Context): string {
  const built = c.snapshot.agilityBuiltObstacleIds;
  return `Built course: ${built.join(', ') || 'none'}; pillar ${c.snapshot.agilityBuiltPillarId ?? 'none'}. ` +
    (c.snapshot.agilityCatalog?.obstacles ?? []).filter(o => o.category <= 9).map(o =>
      `${o.name}: slot ${o.category}, level ${o.level}, ${fmt(o.liveGpCost)} GP, ${fmt(o.liveScCost)} SC, ${o.liveItemCosts.map(x => `${x.itemId} ×${fmt(x.quantity)}`).join(', ') || 'no item costs'}`).join('; ');
}
function magicReading(c: Context): string {
  const methods = c.methods.forSkill('melvorD:Magic');
  return `Current Magic candidates: ${methods.length ? methods.map(m => describeMethod(c, m)).join('; ') : 'none; no selectable Alt. Magic spell in this index'}.`;
}
function shrimpReading(c: Context): string {
  const method = c.methods.forSkill('melvorD:Fishing').find(m => m.id.endsWith(':melvorD:Raw_Shrimp'));
  return method ? `Raw Shrimp batch: ${describeMethod(c, method)}; mastery XP/action ${fmt(method.masteryByAction?.['melvorD:Raw_Shrimp'])}.` : 'Raw Shrimp batch unavailable.';
}
function rockReading(c: Context): string {
  const skill = c.snapshot.skills['melvorD:Mining']; if (!skill) return 'Mining unavailable.';
  return ['Copper_Ore', 'Rune_Essence', 'Gold_Ore', 'Runite_Ore'].map(name => {
    const a = skill.masteryActions.find(x => x.id.endsWith(`:${name}`));
    const m = c.methods.forSkill(skill.id).find(x => x.id.endsWith(`:${name}`));
    return a ? `${a.name}: mastery ${a.masteryLevel}, respawn ${fmt(a.respawnMs)} ms, eligible ${a.levelReq <= skill.level}, interval with node downtime ${fmt(m && m.hours * 3600)} s/batch.` : `${name}: absent.`;
  }).join('\n');
}
function trimReading(c: Context): string {
  const ids = ['Mithril_Helmet_T_G', 'Mithril_Platelegs_T_G', 'Mithril_Boots_T_G'];
  return ids.map(n => {
    const item = c.snapshot.items[resolveId(n, Object.keys(c.snapshot.items))];
    return `${n}: ${item?.sources.filter(s => s.kind === 'upgrade').map(s => `${s.gpCost ?? 0} GP and ${(s.inputs ?? []).map(i => `${i.itemId} ×${i.quantity}`).join(', ')}`).join('; ') || 'no captured upgrade source'}.`;
  }).join('\n');
}
function spiderReading(c: Context): string {
  const item = c.snapshot.items['melvorD:Amulet_of_Looting'];
  const source = item?.sources.find(s => s.sourceId === 'melvorD:Spider_Chest');
  const p = source?.probability;
  if (!p || p <= 0) return 'Amulet of Looting chest probability unavailable; no average established.';
  return `Amulet of Looting chest probability ${fmt(p * 100)}%, average ${fmt(1 / p)} chests to first drop; current chest doubling ${fmt(c.snapshot.globalModifiers.combatLootDoublingPct)}%.`;
}
function thresholdReading(c: Context): string {
  return `Current HP ${fmt(c.snapshot.combat.maxHitpoints)}, Auto Eat threshold ${fmt(c.snapshot.combat.autoEatThresholdPct)}% = ${fmt(c.snapshot.combat.maxHitpoints * c.snapshot.combat.autoEatThresholdPct / 100)} HP; efficiency ${fmt(c.snapshot.combat.autoEatEfficiencyPct)}%.`;
}
function healthReading(c: Context): string {
  return `Saved Hitpoints skill ${fmt(c.snapshot.skills['melvorD:Hitpoints']?.level)}, reconstructed max HP ${fmt(c.snapshot.combat.maxHitpoints)}; pet capture ${Object.values(c.snapshot.pets).filter(p => p.unlocked).map(p => p.name).join(', ') || 'none'}.`;
}
function spellsReading(c: Context): string {
  return `Captured spells: ${(c.snapshot.combatCatalog?.spells ?? []).map(s => `${s.name} level ${s.level}`).join('; ') || 'none'}. Dungeon count/expansion spell gates require separate verification.`;
}
function slayerReading(c: Context): string {
  return `Current ${fmt(c.snapshot.slayerCoins)} SC; estimated ${fmt(c.timed.plan.combatSummary?.slayerCoinsPerHour)} SC/h, area negation ${fmt(c.snapshot.combat.slayerAreaNegation)}%; task categories ${(c.snapshot.combatCatalog?.slayerCategories ?? []).map(x => `${x.name} level ${x.levelReq}, currency ${fmt(x.currencyPercent)}%`).join('; ') || 'absent'}.`;
}
function chestReading(c: Context): string {
  const chest = c.snapshot.items['melvorD:Treasure_Chest'];
  const sources = Object.values(c.snapshot.items).flatMap(item => item.sources.filter(s => s.sourceId === 'melvorD:Treasure_Chest').map(s => ({ item, source: s })));
  const expected = sources.reduce((sum, x) => sum + x.item.sellsForGp * x.source.probability * x.source.quantity, 0);
  return `Treasure Chest sell ${fmt(chest?.sellsForGp)} GP; captured expected opened contents ${fmt(expected)} GP/chest, ratio ${chest?.sellsForGp ? fmt(expected / chest.sellsForGp) : 'uncomputable'}, ${sources.length} captured outcomes. Not a bank-space or task-reserve valuation.`;
}
function oddsReading(): string {
  const p = 1 / 33333;
  return `1/33,333 = ${fmt(p * 100)}%; average ${fmt(1 / p)} actions to first drop versus ${fmt(1 / 0.0003)} at 0.03%, assuming independent attempts.`;
}
function cookingReading(c: Context): string {
  const s = c.snapshot.skills['melvorD:Cooking'];
  return `Passive cooking slots ${fmt(s?.cookingPassiveSlotsUnlocked)}; Active Cooking actions are separately indexed; passive concurrent categories are not forced by this probe.`;
}
function reserveReading(c: Context): string {
  const names = ['Strawberry_Seed', 'Dragon_Bones', 'Antique_Vase', 'Signet_Ring_Half_A', 'Signet_Ring_Half_B', 'Circlet_of_Rhaelyx', 'Jewel_of_Rhaelyx'];
  return names.map(name => {
    const itemId = resolveId(name, Object.keys(c.snapshot.items));
    const tasks = (c.snapshot.townshipCatalog?.incompleteTasks ?? []).flatMap(t => t.itemGoals.filter(g => g.itemId === itemId).map(g => `${t.id} ×${g.quantity}`));
    return `${name}: bank ${fmt(c.snapshot.items[itemId]?.bankQty)}, open captured tasks ${tasks.join(', ') || 'none captured'}`;
  }).join('; ') + '. No task-reserve aggregation, active plots or mod-reference protection is inferred from absence.';
}
function leatherReading(c: Context): string {
  const leather = c.snapshot.items['melvorD:Leather'], hide = c.snapshot.items['melvorD:Green_Dragonhide'];
  const shopSource = hide?.sources.find(s => s.kind === 'shop' && s.inputs?.some(i => i.itemId === 'melvorD:Leather'));
  if (!leather || !hide || !shopSource) return 'Leather → Green Dragonhide exchange unavailable in captured catalog.';
  const input = shopSource.inputs!.find(i => i.itemId === leather.id)!.quantity;
  const net = hide.sellsForGp * shopSource.quantity - (shopSource.gpCost ?? 0) - input * leather.sellsForGp;
  return `Sell ${fmt(input)} Leather directly: ${fmt(input * leather.sellsForGp)} GP. Exchange: ${fmt(shopSource.gpCost ?? 0)} GP plus Leather → ${fmt(shopSource.quantity)} Green Dragonhide worth ${fmt(hide.sellsForGp * shopSource.quantity)} GP, incremental ${fmt(net)} GP per exchange.`;
}