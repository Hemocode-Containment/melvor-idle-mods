import { buildVirtualCombatLoadout, evaluateDetailedDungeonClear, evaluateDetailedMonsterFight, type CombatStyle, type VirtualCombatLoadout } from '../../../estimator-core/src/combat-sim.ts';
import { emptySimModifiers } from '../../../estimator-core/src/mastery-sim.ts';
import { collectActiveModifiers, createModifierTable } from '../save/modifiers.ts';
import { petEstimate } from './measure.ts';
import type { Claim, Context, Note, Observation, State, Variant } from './model.ts';
import { startingXp } from './scenarios.ts';

const air = 'melvorF:Air_God_Dungeon';
const water = 'melvorF:Water_God_Dungeon';
const earth = 'melvorF:Earth_God_Dungeon';
const fire = 'melvorF:Fire_God_Dungeon';
const mist = 'melvorF:Into_the_Mist';
const darkness = 'melvorF:Impending_Darkness';
const combatEvidence = 'combat-and-drops-mechanics.md (Auto Eat, triangle, fixed pets, rewards); combat-status-effects.md (status and Affliction); conditional-gear.md (Passive).';
const ringEvidence = 'Wasteful Ring is eligible in Ring or Passive: +5 threshold points, −25 efficiency points, no equipment stats. [v1.3.1 item](https://wiki.melvoridle.com/index.php?title=Wasteful_Ring&oldid=59682).';
const standard = 'Standard';
const hardcore = 'Hardcore';
const both = 'Both';
type Mode = 'Standard' | 'Hardcore' | 'Both';
interface Decision {
  slug: string;
  section: string;
  claim: string;
  mode?: Mode;
  // Component inputs for effects that can survive even if the named encounter is absent.
  effects?: string[];
}
interface Guide {
  stem: string;
  target: string;
  decisions: Decision[];
  excluded: string;
}
const decision = (slug: string, section: string, claim: string, mode: Mode = standard, ...effects: string[]): Decision =>
  ({ slug, section, claim, mode, effects });
const hc = 'Ancient Relics, Hardcore and Adventure — separate idle';
const late = 'Standard: maximized farming';
const godGuides: Guide[] = [
  {
    stem: 'air-god-dungeon-guide', target: air,
    decisions: [
      decision('rewards', 'Rewards', 'Perpetual Haste for Crafting/Fletching; Aeris set for Water (mean 69, 75/95% by 91/192; with Stormsnap 277/576). Deadeye Amulet; 10 gloves → Poison Virulence; 5 swords → Ultima.'),
      decision('manual', 'Standard: manual or risky Melee into Aeris gear', 'Skip 35+ h Ancient grind: 35% DR Rune, Infernal/Ancient Claw or Sunset Rapier, then gloves + two other Aeris pieces. Reported 6% / 0.3 deaths per hour → <0.1% (basis unspecified). Paladin vs vambraces conflict; DR IV or Protect Item (loss only), Accuracy Gem optional.'),
      decision('idle', 'Standard: pre-Aeris Melee idle', 'HP level 90 + Dragonfire Shield → 930 HP, 47% gear DR. Dragon Sword/Claw, Sunset Rapier, Ancient/Infernal Claw: 2.80/2.84/3.43/3.70/4.03 scrolls per hour including supplies; 150–200k healing HP/h. Check every wave, not a hypothetical Aeris normal attack.', both),
      decision('infernal', 'Pre-Aeris: Infernal Claw requirements', 'Dragon Claw + Ancient Claw + ten Infernal Cores; attend Malcs manually. Try farming Aeris boots/gloves earlier instead.'),
      decision('trades', 'Standard: idle caveats and Atlas suggestion', 'At 1,090 HP trade DR for Chapeau Noir and Elite Glory; compare Sandstorm against Signet, Wealth and Blade Echoes. Ring of Malice (m) without Unholy Prayers excludes Barrier. Pure Crystal 2H Axe avoids fragments but loses shield: manual section calls it better, idle section −0.3 to −0.4 chests/h.', standard, 'Pure_Crystal_2H_Axe', 'Ring_of_Malice', 'Accuracy_Gem'),
      decision('scrolls', 'Standard: late scroll farming', '99s, HP/DR pets and combat buffs: Big ol Ron (100% loot doubling), Ragnar or Relentless Fury gloves, Max or Infernal cape, Pirate Hook or Elder Crown passive, Diamond Luck, Minotaur + Dragon/Centaur, Whetstone or Monster Hunter; about 32 scrolls/h.', standard, 'Pirate_Hook', 'Agile_Gem', 'Leonardo FinnTheCat Erran'),
      decision('hardcore', hc, '950 HP, 43% DR, 3 clears/h. 95 HP or 88 + Agility 50 Cliff Balance/Rocky Waters. Ancient shield, Paladin, Silver Diamond, Piety/Stone Skin; not the three-piece relic route.', hardcore, 'PipeClimb CoalStones CliffBalance RockyWaters'),
    ], excluded: 'Ancient Relics cap 70 first clear and post-Earth three/four-piece Stage 2 require that mode’s caps and drops. Adventure triangle progression is not simulated.',
  },
  {
    stem: 'water-god-dungeon-guide', target: water,
    decisions: [
      decision('rewards', 'Rewards', 'Expanded Knowledge for Runecrafting/Herblore; Glacia set for Earth and Burning Madness Gloves (75/95% by 91/192), Cloudburst alone 277/576. Warlock Amulet saves food; Warlock Ring damage and Burning Madness; sword for Ultima.'),
      decision('starter', 'Standard: starter Ranged idle', '86 Hitpoints, 53% gear DR, ~9 min. Ancient Crossbow debuff and Scaled poison ≥10% faster than (U) Ancient D-hide Shield. Elite Ranged vs FEZ, Wealth/Signet vs Silver Diamond; Emerald vs Diamond Bolts to save Diamonds for luck.', standard, 'BanditHideout', 'Accuracy_Gem'),
      decision('ranged', 'Standard: late Ranged farming', 'After 100+ clears: Shockwave, Master Slayer and Aeris, 48% gear DR, 17–18 scrolls/h. Prat marginally faster than Max at ~2× ammo; Atlas Engulfing Vortex Longbow faster.', standard, 'Engulfing_Vortex_Longbow Ancient_Arrow', 'BanditHideout', 'Agile_Gem'),
      decision('magic', 'Standard: late Magic farming', '1,090 HP, 57% total vs 55% gear DR. Rocky Waters over Lake Swim. Ocean Song needs Shield of Magic Power; 19–20 scrolls/h in combat but Ranged preferred with rune preparation.', standard, 'RockyWaters', 'LakeSwim', 'AcademiaArcanum'),
      decision('hardcore', hc, '900 HP, 52% DR, ~4 clears/h. HP 90 or 83 + Agility 50. Full Aeris, Fire Cape, Silver Diamond, Scaled, Diamond Bolts, Rigour/Sharp Vision.', hardcore, 'CoalStones CliffBalance RockyWaters'),
    ], excluded: 'Ancient Relics cap 75 manual Ranged/Melee/Magic and Stage 2 Ruby Bolt progression use its cap and unlock order, not Hardcore’s separate Diamond setup. Adventure not simulated.',
  },
  {
    stem: 'earth-god-dungeon-guide', target: earth,
    decisions: [
      decision('rewards', 'Rewards', 'Master of Nature for Mining/Woodcutting; Terran defensive set, Earth Layered Shield, Guardian Amulet/Ring, Terran Godsword for Ultima.'),
      decision('first', 'Standard: first clears with Magic', '53% gear DR Glacia + Powerful Wand/Scaled and Gust at 20k accuracy vs faster rune-heavy Cloudburst. Elite Wand from Water Chests; Silver Diamond, Infernal Cape and Dragonfire Shield for DR, Wealth/Signet for loot, FEZ optional.'),
      decision('stun', 'Standard: first clears — Grasping Roots', '33% slow and +30% while stunned: 2.9 s vs 3.0 s attack boundary. Use Surge I/II until Otto, Elder Crown, Sand Treaders or all five mastery-20 Ashtar upgrades allow Fury II. Check rune exhaustion.', standard, 'Otto', 'Elder_Crown', 'Sand_Treaders', 'Ashtar'),
      decision('magic', 'Standard: maximized Magic farming', 'HP 62+, Cloudburst, DR IV, Water Surge vs cheaper Water Wave with Anguish III/Fury II. ~20 chests/h at Agility/Astrology 99 or ~30 at 120.'),
      decision('hardcore', hc, '950 HP, 48% DR, ~9.5 clears/h. HP 95 or 88 + Agility 50. Glacia/Fire Cape, Cloudburst, Water Surge, Anguish III, Surge II, Stone Skin/Augury.', hardcore, 'PipeClimb CoalStones CliffBalance RockyWaters'),
    ], excluded: 'The three manual cap 80 choices, uncertain Acolyte/Adept Lobster ordering and Stage 2 wand figures are Ancient Relics only. Adventure not simulated.',
  },
  {
    stem: 'fire-god-dungeon-guide', target: fire,
    decisions: [
      decision('rewards', 'Rewards', 'Art of Control for Cooking/Firemaking/Smithing; Ragnar damage, Big ol Ron doubling, Ragnar Godsword for Ultima; Fighter Ring/Amulet replaceable.'),
      decision('manual', 'Standard: manual Magic first clear', 'Get Art of Control before idle gear. Slicing Winds/Gust at 20k, Elite/Powerful wand × Scaled/Dragonfire shield. Dragon/Witch bonuses but not synergy on Ancient Magick.', standard, 'AcademiaArcanum'),
      decision('idle', 'Standard: Ranged idle', '55% gear DR Aeris with Ancient Crossbow/Dragonfire, Diamond Luck and Stone Skin; check full course rather than assume a universal HP minimum.', standard, 'CliffBalance RockyWaters RaftBuilding IceJump OceanRafting', 'BanditHideout'),
      decision('ranged', `${late} — Ranged`, '99s, HP/DR pets and buffs: 49% gear DR Shockwave, Wasteful Ring, Chapeau Noir. 12–13 scrolls/h, Prat marginally faster than Max at >2× ammo.', standard, 'Leonardo FinnTheCat Erran', 'BanditHideout'),
      decision('magic', `${late} — Magic`, '1,040 HP, 68% DR vs 55% gear DR. Ocean Song and Shield of Magic Power, DR IV over Diamond Luck, 21–22 scrolls/h.', standard, 'AcademiaArcanum'),
      decision('hardcore', hc, '1,040 HP, 68% DR, Agility 50, DR IV. Aeris, Ancient Crossbow/Scaled, Diamond Bolts, Stone Skin; ~4 clears/h.', hardcore, 'PipeClimb CoalStones CliffBalance RockyWaters'),
    ], excluded: 'Ancient Relics 85 cap, staged Aeris/Glacia/Terran farming and manual Ranged, Magic and Melee (including potion exception) are mode-specific. Adventure not simulated.',
  },
];

const eventGuides: Guide[] = [
  {
    stem: 'into-the-mist-guide', target: mist,
    decisions: [
      decision('unlock', 'Rewards and timing; manual preparation', 'Slayer 90, Fire clear and Dungeon Equipment Swapping. Unlock Passive on clear 1 and Pablo on clear 5. Consider finishing 40 Master tasks in Perilous Peaks before Dark Waters joins Auto Slayer.', both),
      decision('waves', 'All applicable modes: manual first clear', 'Suggested 85 offensive/defensive levels (10–20 less may work), 950 HP, Prayer 95. Twenty random Afflicted enemies: Ancient Magic vs triangle switching; no normal area effects. 70% stacks per completed attack down to half HP. Whale, Diamond Luck, matching Dragon pair, Whetstone; avoid Protect Item and costly course changes.', both, 'PipeClimb CliffBalance RockyWaters RaftBuilding IceJump', 'LakeSwim', 'Whetstone', 'Wizards_Scroll'),
      decision('melee', 'Mysterious Figure phase 1', 'Match Melee; fast one-handers clear Mark, Protect from Melee vs Piety against Reap and Return, Cursed Edge risk. Slower godswords need attention; avoid Ultima with Blade Echoes. Idle <2.6 s and 600 peak at half HP: 1,000/1,040/1,070/1,100 HP → DR 67/66/65/64%, Wasteful 63/61/60/59%.', both),
      decision('ranged', 'Mysterious Figure phase 2', 'Match Ranged; consecutive Shadowsteps and Mark make Stormsnap shield loss risky. Idle 772 peak at half HP: 1,000/1,040/1,070/1,100 HP → DR 75/74/73/72%, Wasteful 71/70/69/68%.', both),
      decision('magic', 'Ahrenia phase 3', 'Match Magic. Incinerate/Gust/Slicing Winds at 33,333 accuracy before −40% Shadow Burst, DR vs Luck, or Cloudburst/Water Surge; Ignite/Quake during rising DR. Idle 800 peak at half HP: 1,000/1,040/1,070/1,100 HP → DR 75/74/74/73%, Wasteful 72/71/70/70%.', both, 'Magicburn_Shield', 'Malevolent_Ward_Shield', 'Silver_Magic_Band'),
    ], excluded: 'PC keys and flee controls are interaction instructions; Ancient Relics Slayer exemption and Smithing Lesser Relic require its rules. Manual interruption and Mark timing remain safety blockers, not idle guarantees.',
  },
  {
    stem: 'impending-darkness-event-guide', target: darkness,
    decisions: [
      decision('event', 'Event mechanics; area order', 'Unhallowed → Dark Waters → Shrouded → Perilous five times, boosted last enemies, four Bane then Instrument of Fear. Controlled Affliction starts +500 HP/30%, +500/+5 points each round. Keep Slayer/Max cape. One-clear rewards, not sustained farming.', both),
      decision('wasteland', 'No Atlas — 100% area negation; area tactics', 'Master Slayer head/chest and spare head in passive, Hunter’s Ring, Slayer cape and Pillar; keep triangle advantage, protect against style, eat to full for bleeding Savage Spike. Greater Skeletal Dragon: Ocean Song + Earth Layered instead of Cloudburst. Map II frees slots.', both, 'PillarofCombat', 'Explorers_Map_II'),
      decision('atlas', 'Atlas owned — 100% area negation', 'Perilous Peaks (19,9) adds 20 points for Elite replacing Master. If Master owned swap Hunter’s → Wasteful. Longbow vs Shockwave; optional gems and Map II.', both, 'PerilousPeaks', 'Engulfing_Vortex_Longbow', 'Accuracy_Gem', 'Agile_Gem', 'Explorers_Map_II'),
      decision('areas', 'Optional area DPS sets; Dark Waters, Shrouded Badlands, Perilous Peaks', 'Keep full negation vs 40% swap: Master head or Atlas god helm; damage rings, Elder Crown, Hunter passive if +5% area modifier. Keep cape; swap Power shields when awarded. Protect from Ranged vs Rokken stun, offensive style prayers elsewhere. Prefer Peaks last with protected hit chance.', both, 'PerilousPeaks', 'PillarofCombat'),
      decision('bane', 'Bane — zero-negation sets, abilities and eating methods', 'Match random style with protection; FEZ across sets, Ultima Slash vs Stab or Claw/Tidal; ranged reroll without Shockwave (Atlas longbow exception disputed); Incinerate → Ocean Song. Eat after attacks, before sleep at ~60%, Fragile Mind and Overwhelming Power; watch consecutive Mist Walk. Check 90→50% HP.', both, 'Engulfing_Vortex_Longbow', 'Ring_Of_Power', 'Summoning_Familiar_Fox', 'Summoning_Familiar_Unicorn'),
      decision('buffs', 'Preparation, modifiers and area-specific tactics', 'Whale and Diamond Luck vs Waterfall Crossing (−100 HP) + DR IV. Compare combat course, expanded obstacles, Ashtar and Incinerate at 20k. Prefer status immunity, max hit/−HP, hit/accuracy, then HP/−hit over poison, DR/evasion, burn, slow, area boosts, damage/speed, Affliction/lifesteal and recurring heals.', both, 'PipeClimb CoalStones CliffBalance LakeSwim BoulderTrap RaftBuilding IceJump OceanRafting PillarofCombat', 'FrozenMaze BoulderBalance RopeTrap FreezingClimb WaterfallCrossing', 'Ashtar'),
    ], excluded: 'Ancient Relics points to the Atlas table already covered; its mode-specific progression, device controls and menu navigation are not estimator outputs.',
  },
];

const expansionGuides: Guide[] = [
  {
    stem: 'underwater-city-guide', target: 'melvorAoD:Underwater_City',
    decisions: [
      decision('post-throne', 'Standard: post-Throne set 1', 'HP 120, Shade Summon, (B) Terran, Agile Wings, Earth Layered/Devouring Shield, Spider/Spectre; active swaps, ~27 clears/h.', standard, 'Agile_Wings_Rapier Hood_of_Shade_Summon Gloves_of_Greater_Shade_Summon Knights_Summoning_Defender Devouring_Barrier_Shield Siphoning_Barrier_Gem'),
      decision('pre-darkness', 'Standard: pre/post Impending Darkness set 2', 'HP 99, Terran (B), Tidal Edge vs Infernal Claw, Tortoise/Dragon; 8.5 vs 4.2 baseline, 2.8 unupgraded, 6.6 Ultima + FEZ, unreconciled.', standard, 'Tidal_Edge Infernal_Claw Ultima_Godsword Devouring_Barrier_Shield'),
    ], excluded: 'Ancient Relics rush, wave sets and upgrade-first use its cap/relics; this Atlas Barrier dungeon reward is expansion-only.',
  },
  {
    stem: 'ancient-sanctuary-guide', target: 'melvorTotH:Ancient_Sanctuary',
    decisions: [
      decision('early', 'Standard: early melee idle clear', 'Attack/Strength/Defence 90, HP 91, Prayer 95, Ultima/Terran, DR IV, Ring of Power, ~6–8.5 min. Below Agility 99: HP 93 and Wasteful (slot unspecified); without DR IV manual.', standard, 'CliffBalance RockyWaters RaftBuilding IceJump OceanRafting PillarofCombat FreezingRafting'),
      decision('hardcore', hc, 'HP level 108, 1,190 HP, 77% DR, Agility 99, Ultima/Terran, Guardian Ring and Guardian Amulet passive, DR IV, ~6 clears/h.', hardcore),
    ], excluded: 'Ancient Relics relic 5 combinations and Adventure outside supported mode. Expansion dungeon clear not Base Game completion.',
  },
  {
    stem: 'underground-lava-lake-guide', target: 'melvorTotH:Underground_Lava_Lake',
    decisions: [
      decision('rush', 'Manual rush to Lightning Region', 'Manual first clear opens Lightning Region sooner; no independent gear or HP floor stated.'),
      decision('magic', 'Standard: early Magic idle', '1,110 HP, 67% DR, HP 100, Prayer 95, Agility 80. Ocean Song/Power shield with Poison Pods or Fire Surge/Battleheart+Augury vs Cloudburst/Water Surge/Battleheart+Stone Skin. Yak/Dragon negates Burn Lifesteal.'),
      decision('hardcore', hc, '1,190 HP, 64% DR, HP 108, Agility 99; Cloudburst/Water Surge, DR IV, Guardian Ring, Elder Crown passive; ~5 clears/h.', hardcore),
    ], excluded: 'Ancient Relics adaptation and Adventure outside supported mode; expansion dungeon objective excluded.',
  },
  {
    stem: 'lightning-region-guide', target: 'melvorTotH:Lightning_Region',
    decisions: [
      decision('baseline', 'Standard: Shockwave and Shield of Ranged Power', 'HP 111, Ranged/Magic/Prayer 110, Agility/Astrology 80, Summoning 90 marks 4/3, DR IV; Shocked 2% DR ×10 plus Intimidation 13%; reported 0.0001 deaths/h.', standard, 'BanditHideout ShimmeringOasis SandCoveredTreasure'),
      decision('shield', 'Standard: Earth Layered Shield swap', 'Earth Layered Shield instead of Power shield: slower, guide says no deaths.'),
      decision('longbow', 'Standard: Engulfing Vortex Longbow swap', 'Longbow + Ancient Arrows, Power shield passive; guide says double kill speed and no deaths.', standard, 'Engulfing_Vortex_Longbow Ancient_Arrow'),
      decision('hardcore', hc, 'HP 109, Agility 99, 1,248 HP, 90% DR, DR IV, Shockwave/Earth Layered, Barrage, Centaur/Yak, Superior Gods; ~1.5 clears/h. Source calls it Base Game despite expansion gear.', hardcore),
    ], excluded: 'Ancient Relics manual cap/relic restrictions and Adventure outside model; expansion dungeon completion excluded.',
  },
  {
    stem: 'lair-of-the-spider-queen-guide', target: 'melvorTotH:Lair_Of_The_Spider_Queen',
    decisions: [
      decision('mage', 'Standard: mage boss only', 'HP 114, Ranged/Magic/Prayer 110, Defence 100, Agility/Astrology 80, marks 4/3, Leonardo/Erran; run from melee and ranged bosses (~1 h first kill), not idle.', standard, 'Leonardo Erran ShimmeringOasis SandCoveredTreasure'),
      decision('upgrades', 'Standard: Things that greatly impact KPH', 'Source increments Agility 120 +2; HP117/Prayer118 +1.5; Astrology 120/max Ashtar +1.3; base pets +0.5; Eradicating or Power Crystals +1; Meteorite +3 and Divine Crossbow +4 KPH; not guaranteed additive.', standard, 'Ashtar Eradicating_Gloves Power_Crystals Divine_Crossbow Meteorite_Crossbow'),
      decision('idle', 'Standard: high-level idle', 'HP 114, DR IV, Divine Crossbow/(P) Divine Shield, Eradicating and Wasteful passive; Witch/Yak, Holy Aegis/Battleheart.', standard, 'Eradicating_Gloves ShimmeringOasis'),
      decision('pre-vorloran', 'Hardcore: pre-Vorloran partial idle', 'HP 108, Agility 99, 1,248 HP, 95% DR, DR IV, three pets; 0.5–3 clears/h but run from melee bosses, not unattended.', hardcore, 'Leonardo FinnTheCat Erran'),
      decision('vorloran', 'Hardcore: Vorloran idle', 'HP 117, Agility 99, 1,331 HP, 95% DR, DR IV, Feather Storm/Earth Layered, Vorloran; ~9 clears/h; source Base Game label conflicts with items and levels.', hardcore),
      decision('reward', 'Rewards', 'Royal Toxins Spear, Spider tablets from Eggs and Webbie (−0.1 s attack).', standard, 'Webbie'),
    ], excluded: 'Ancient Relics manual cap 109/relics and Adventure; Spider Queen and expansion rewards not base completion, but Webbie can modify later base fights.',
  },
  {
    stem: 'cursed-forest-guide', target: 'melvorTotH:Cursed_Forest',
    decisions: [
      decision('first-aod', 'First clear: Standard God gear with Atlas', 'Manual Glacia, Eradicating, Water Pulse Staff, Dragon/Witch, 99s and Archaeology 118; 11/12 chests/h unlabeled. No no-AoD loadout (intro says ~2 h).', standard, 'Eradicating_Gloves Water_Pulse_Staff AcademiaArcanum'),
      decision('early-no-aod', 'Idle: Standard earlier without Atlas', 'Runecrafting 115, HP111, Magic/Prayer110, Summoning105, Archaic Wand/Natures Bloom, Witch/Siren, DR IV: 5/5.5 per hour; Agility120 12.5/13, Astrology120 7/9, both 14/18. Vambraces depend on Waterfall mastery.', standard, 'WaterfallCrossing Elderwood_Vambraces_U Carrion_Vambraces_U'),
      decision('early-aod', 'Idle: Standard earlier with Atlas', 'RC112, Prayer118, HP/Magic/Archaeology110, Cartography90, Archaic Wand/Thunder Strike, Eradicating, Pirate Hook, Power Crystals: 9.5/10.5, Agility120 17.5/20, Astrology120 13/16.5, both 28.3/31; RC114 +1/h.', standard, 'Eradicating_Gloves Pirate_Hook Power_Crystals AcademiaArcanum'),
      decision('end-no-aod', 'Idle: Standard endgame without Atlas', 'Near all 120s, Vorloran Slicing Maelstrom, Witch/Spectre, Critical Strike IV: 39.25/41, ~0.0015 deaths/h unless Waterfall Crossing fully mastered.', standard, 'WaterfallCrossing'),
      decision('end-aod', 'Idle: Standard endgame with Atlas', 'Prior levels + Archaeology110/Cartography120; Eradicating, Pirate Hook, Power Crystals, Academia: 52.5/55 per hour; no death rate stated.', standard, 'Eradicating_Gloves Pirate_Hook Power_Crystals AcademiaArcanum'),
      decision('hardcore', 'Idle: alternate Magic for Hardcore', 'HP110, 1,258 HP, 85% DR, Agility99, DR IV, Archaic Wand/Natures Bloom, Earth Layered and Power shield passive, Occultist/Spectre, ~5 clears/h. Base Game label conflicts with expansion gear.', hardcore),
      decision('unlock', 'Idle chest and Despair farming: rewards', 'Masks add 1 percentage point DR each; Despair at 100 clears; enemies curse-immune and only Magic damages them.', standard, 'Mask_of_Despair'),
    ], excluded: 'Ancient Relics first and 110 idle variants depend on relics/Cartography; Adventure outside model. TotH-only masks/Despair not base completion.',
  },
  {
    stem: 'necromancers-palace-guide', target: 'melvorTotH:Necromancers_Palace',
    decisions: [
      decision('first', 'First clear: Standard active God gear with Atlas', 'HP/Agility/Astrology99, Prayer95, Magic/Summoning/Herblore/Archaeology/Cartography90. Water Pulse, Glacia, Eradicating, Witch/Dragon, DR IV, ~7.5/h and ~4% manual death chance; spell not specified.', standard, 'Water_Pulse_Staff Eradicating_Gloves AcademiaArcanum'),
      decision('early-no-aod', 'Idle: Standard earlier Shockwave labeled without Atlas', 'Prayer118, Ranged112, HP110, Summoning105; Shockwave/Jadestone, Wasteful passive, Centaur/Siren, DR IV. 3/h at 9%; Agility120 8/h at 1.5%, Astrology120 6/h at 3%, Divine/Meteorite 9.7/h at 1%, both skills 10.5/h; all three 16/h with inconsistent risk units. Bandit Hideout nevertheless listed.', standard, 'BanditHideout Divine_Crossbow Meteorite_Bolts'),
      decision('early-aod', 'Idle: Standard Engulfing Vortex with Atlas', 'Ranged/HP110, Prayer118, Cartography/Archaeology90; longbow/Ancient Arrows, Eradicating: 10.5/h, Agility120 18.5, Astrology120 12.5, both 20.8; Exploiter cape +2/h; below Agility120 Infernal cape and ~0.003 deaths/h.', standard, 'Engulfing_Vortex_Longbow Ancient_Arrow Eradicating_Gloves BanditHideout'),
      decision('end-no-aod', 'Idle: Standard endgame Feather Storm labeled without Atlas', '120 HP/Ranged/Herblore/Agility/Astrology, Feather Storm/Zephyte, Vorloran, Centaur/Spectre: 46 clears/h, no deaths estimated; Chapeau +3 chests/h. Bandit Hideout listed despite no-AoD label.', standard, 'BanditHideout'),
      decision('end-aod', 'Idle: Standard endgame Divine Javelin with Atlas', 'Additional Cartography120, Archaeology/Smithing118, Mining115, Woodcutting112, Fletching111; Javelin, Eradicating, Merman, Malice, Pirate Hook and Crystals, 64 clears/h; Chapeau +3 chests/h.', standard, 'Divine_Javelin Eradicating_Gloves Merman_Pendant Ring_of_Malice Pirate_Hook Power_Crystals BanditHideout'),
      decision('hardcore', 'Idle: alternate high-DR Hardcore', 'HP120, Agility115, 1,372 HP, 95% DR, DR IV and Leonardo/Finn/Erran. ~4/h, 0 deaths in 100k but remaining risk; Shimmering Oasis or Freezing Rafting claimed to remove risk. Expansion gear contradicts Base Game label.', hardcore, 'Leonardo FinnTheCat Erran ShimmeringOasis FreezingRafting'),
      decision('reward', 'Idle summoning rewards', 'Hood, Curse Totem Amulet and Greater Shade Gloves combine +30% charge preservation/+200% Summoning max hit, useful for Atlas Barrier rather than TotH progression.', standard, 'Hood_of_Shade_Summon Gloves_of_Greater_Shade_Summon Amulet_of_Curse_Totem_Summon'),
    ], excluded: 'Ancient Relics active Aeris and later 110 idle depend on relics; Adventure unsupported. Expansion Palace completion and gear not base completion.',
  },
  {
    stem: 'throne-of-the-herald-guide', target: 'melvorTotH:Throne_Of_The_Herald',
    decisions: [
      decision('mechanics', 'Phase mechanics and decision points', '44% base DR Intimidation, Deja-Vu style immunity, stacked interval/max-hit, Sealed Fate kills below 90% HP: phase 3 active. Source contradicts itself on Affliction.'),
      decision('low-one', 'Standard lower-level active: phase 1', 'Tsunami, Archaic Wand, Occultist/Spectre, Deadly Toxins; ~4–5 min. Named pets and shared course; Dark Waters.', standard, 'DarkWaters'),
      decision('low-two', 'Standard lower-level active: phase 2', 'Corundum Javelin, Leviathan Shield, Occultist/Spectre, DR IV; ~3–4 min.'),
      decision('low-three', 'Standard lower-level active: phase 3', 'Incinerate, Magic Power shield, Dragon/Yak, Deadly Toxins; ~3–4 min, manual Sealed Fate.'),
      decision('max-one', 'Standard near-max: phase 1 idle', 'Vorloran Devastator/Slicing Maelstrom, DR IV, Occultist/Spectre; minimum Leonardo, Erran, Finn. Nine extra pets reported ~2 h → 15 min (phase 1 discussion).', standard, 'Leonardo Erran FinnTheCat BouncingBob Peri Otto Ren Cindar Maxwell Azuzu Harry Webbie'),
      decision('max-two', 'Standard near-max: phase 2 idle', 'Vorloran Protector/Agile Wings, Palladium Onyx passive, Attack120; ~30 min or ~10 with unspecified Astrology upgrade.'),
      decision('max-three', 'Standard near-max: phase 3 active', 'Phase 1 Magic, Yak/Dragon for Burn, Deadly Toxins; ~30 min or ~5 with max Ashtar. Cannot idle Sealed Fate.', standard, 'Ashtar'),
      decision('harold', 'Expansion finale reward', 'Harold pet gives broad skill bonuses; possible base-game speedup after TotH clear.', standard, 'Harold'),
    ], excluded: 'Ancient Relics two-loadout requires relics and contradictory Agility 99 vs Pipe Maze 100; HCCO links subpage only. TotH clears expansion-only.',
  },
  {
    stem: 'the-abyssal-approach-guide', target: 'melvorItA:The_Abyssal_Approach',
    decisions: [
      decision('ragnar', 'Standard: Ragnar melee', 'Base equipment Ultima, Ragnar, Ring of Power, Dragon/Minotaur, DR IV and course; recommends TotH first but no TotH setup or Standard rate/threshold.', standard, 'CargoNet RopeJump PipeClimb CoalStones CliffBalance LakeSwim BoulderTrap RaftBuilding IceJump OceanRafting PillarofCombat'),
      decision('terran', 'Hardcore: Terran idle', 'HP120, Agility99, 1,260 HP, 74% DR; Terran, Guardian Ring, Holy Aegis/DR IV, ~8.5 clears/h. Explicitly idle.', hardcore),
    ], excluded: 'Abyss entry expansion-only; Ancient Relics and Adventure excluded. Expansion gear may affect supported base tasks.',
  },
  {
    stem: 'into-the-abyss-guide', target: 'melvorItA:Into_the_Abyss',
    decisions: [
      decision('base', 'Standard: Base Game equipment', 'Strange Sword from Approach; manual Ragnar/Power shield, Sandstorm, Wasteful passive, Dragon/Minotaur and Diamond Luck; ~6–7 min. No additional DLC besides ItA.'),
      decision('toth', 'Standard: Throne of the Herald equipment', 'Same sword/shield, mixed Blazing/Ward/Burning/Frostspark, Voodoo, Lightning Spirit, Despair and Critical Strike; manual Lobster, ~5 min, expansion course including Waterfall Crossing.', standard, 'Voodoo_Trinket Frostspark_Boots WaterfallCrossing'),
    ], excluded: 'Abyssal Damage/Resistance and Strange Sword are ItA-only; normal DR does not mitigate Abyssal damage. Expansion-only objective excluded.',
  },
];

// Every component query below uses the reconstructed state. A missing encounter is
// never passed to evaluateDetailedDungeonClear: its fallback is not a clear.
function planner(context: Context, target: string): string {
  const { timed, focused } = context;
  const source = focused.totalExpectedHours !== undefined && focused.totalActiveHours !== undefined &&
    focused.totalConcurrentWallHours !== undefined && !focused.capePending && !focused.blockers?.length ? focused : timed.plan;
  const roadmap = source.totalExpectedHours !== undefined && source.totalActiveHours !== undefined &&
    source.totalConcurrentWallHours !== undefined && !source.capePending && !source.blockers?.length ? source.unlockRoadmap : undefined;
  const hits = roadmap?.filter(x => x.id.includes(target) || x.rationale.includes(target)) ?? [];
  const pet = Object.values(context.snapshot.pets).find(p => p.sourceId === target);
  const petRow = pet && (focused.petRows ?? timed.plan.petRows)?.find(x => x.petId === pet.id);
  const rows = hits.map(x => `${x.name}: ${x.netTimeSavedHours.toFixed(2)} h net`);
  if (petRow) rows.push(`${petRow.petName}: ${petEstimate(petRow, 'expected')}`);
  const timedState = `timed roadmap ${timed.phases.roadmap}, pets ${timed.phases.pets}`;
  return `${timedState}; ${rows.join('; ') || 'no matching visible roadmap or pet row returned; absence is not a negative recommendation'}.`;
}
function f(n: number): string { return Number.isFinite(n) ? n.toFixed(2) : 'uncomputable'; }
function sourceCandidates(context: Context, target: string): string {
  const candidates = context.methods.candidates.filter(m => m.sourceKind === 'dungeon' && m.sourceId === target);
  if (!candidates.length) return 'No eligible current-save dungeon candidate returned.';
  const chosen = [...candidates].sort((a, b) => a.hours - b.hours);
  const describe = (m: typeof chosen[number]) =>
    `${m.name}: ${f(60 * m.hours)} min/clear, ${m.idleSafe ? 'idle' : 'manual'}, ` +
    `inputs ${JSON.stringify(m.inputs)}, outputs ${JSON.stringify(m.outputs)}, setup ${m.setup.join('; ')}`;
  const idle = chosen.find(m => m.idleSafe);
  const manual = chosen.find(m => !m.idleSafe);
  return [idle && describe(idle), manual && describe(manual)].filter(Boolean).join(' | ');
}
function staticEffects(context: Context, words: string[]): string {
  const tokens = words.flatMap(x => x.split(/\s+/)).filter(Boolean);
  if (!tokens.length) return 'No named cross-game equipment, pet, obstacle or point was supplied for this section.';
  return tokens.map(token => {
    const named = <T>(entries: Record<string, T>) =>
      Object.entries(entries).filter(([id]) => id.split(':')[1] === token);
    const item = named(context.catalog.allItemModifiers);
    const pet = named(context.catalog.petModifiers);
    const obstacle = named(context.catalog.allAgilityObstacleModifiers);
    const pillar = named(context.catalog.allAgilityPillarModifiers);
    const poi = named(context.catalog.cartographyPois);
    const records: string[] = [];
    for (const [id, x] of item) records.push(`${id} item=${JSON.stringify(x.modifiers)} statModifiers=${JSON.stringify(x.statModifiers)} conditional=${JSON.stringify(x.conditionalModifiers ?? [])}`);
    for (const [id, x] of pet) records.push(`${id} unlocked=${context.save.pets.includes(id)} modifiers=${JSON.stringify(x)}`);
    for (const [id, x] of obstacle) records.push(`${id} built=${context.snapshot.agilityBuiltObstacleIds.includes(id)} modifiers=${JSON.stringify(x)}`);
    for (const [id, x] of pillar) records.push(`${id} built=${context.snapshot.agilityBuiltPillarId === id} modifiers=${JSON.stringify(x)}`);
    for (const [id, x] of poi) records.push(`${id} point (${x.q},${x.r}), modifiers=${JSON.stringify(x.modifiers)}; active position not asserted`);
    return records.length ? records.join('; ') : `${token}: exact catalog ID not resolved; no effect inferred`;
  }).join(' | ');
}
const control: State = { base: 'combat', manual: true };
const idleControl: State = { base: 'combat', manual: false };
const hardcoreControl: State = {
  base: 'combat', manual: true,
  changes: 'Combat checkpoint; only game mode changed from Standard to Hardcore. All original levels, bank, gear, dungeon clears and other buffs retained.',
  prepare(save) { save.gameMode = 'melvorF:Hardcore'; save.header.gameMode = 'melvorF:Hardcore'; },
  verify(snapshot) {
    if (!snapshot.isHardcore || snapshot.gamemodeId !== 'melvorF:Hardcore') throw Error('Hardcore mode did not reconstruct');
  },
};
const hardcoreIdleControl: State = { ...hardcoreControl, manual: false };
function baseMeasure(target: string, detail: Decision): (context: Context) => Observation {
  return context => {
    const snapshot = context.snapshot;
    const dungeon = snapshot.dungeons[target];
    if (!dungeon) return {
      result: `Expansion encounter ${target} is absent from the base-only capture. ${staticEffects(context, detail.effects ?? [])}`,
      planner: planner(context, target),
      issue: 'coverage',
      reason: 'No expansion dungeon, enemy, Barrier or Abyssal damage/resistance is captured. Conditional catalog modifiers are not a measured expansion clear or recommendation. Obtain a controlled snapshot with full encounter data and compare the listed loadouts before judging rate, risk or ordering.',
    };
    const unresolved = [...new Set(dungeon.monsterIds.filter(id => !snapshot.monsters[id]))];
    if (unresolved.length) return {
      result: `${dungeon.name}: ${dungeon.monsterIds.length} listed waves; unavailable ${unresolved.join(', ')}. ${sourceCandidates(context, target)} ${staticEffects(context, detail.effects ?? [])}`,
      planner: planner(context, target),
      issue: 'evidence',
      reason: 'The catalog lacks the random Afflicted waves and two Mysterious Figure phases. A direct clear fills missing monsters with ten-second placeholders and cannot establish its total time, manual viability or idle safety. Capture those encounter records and observe the exact phase-switch/Mark/eating behavior in a controlled synthetic game before relying on pet or route hours.',
    };
    const clear = evaluateDetailedDungeonClear({ snapshot, dungeonId: target, mods: emptySimModifiers(), progressionMode: 'owned', allowManualClears: context.config.allowManualBossClears });
    const wave = clear.fights.reduce((worst, x) => x.fight.enemyMaxHitAfterDr > (worst?.fight.enemyMaxHitAfterDr ?? -1) ? x : worst, clear.fights[0]);
    const minFloor = Math.min(...clear.fights.map(x => x.fight.autoEatThresholdHp));
    const sample = `Owned automatic component: eligibility ${clear.eligibility}${clear.safetyReason ? ` (${clear.safetyReason})` : ''}; ${clear.eligibility === 'idle' ? `${f(clear.seconds / 60)} min average, ${f(3600 / clear.seconds)} clears/h, food ${f(clear.foodHpPerClear)} HP/clear, prayer ${f(clear.prayerPointsPerClear)}, runes ${f(clear.runesPerClear)}/clear` : 'repeat-clear rate unavailable'}; worst ${wave?.monster.name ?? 'none'} hit ${f(clear.worstEnemyHitAfterDr)}, lowest floor ${f(minFloor)}.`;
    const style = clear.fights.at(-1)?.fight.loadout;
    const gear = style ? `Boss chosen ${style.style}, ${Object.values(style.slots).map(x => x.name).join(', ')}, prayers ${style.prayers.map(p => p.name).join(', ')}, spell ${style.spell?.name ?? 'none'}.` : '';
    const god = target === air ? 'Aeris' : target === water ? 'Glacia' : target === earth ? 'Terran' : target === fire ? 'Ragnar' : undefined;
    const rewardEvidence = god && detail.slug === 'rewards'
      ? Object.values(snapshot.items).filter(item =>
          item.name.startsWith(`${god} God `) || item.name === `${god} Godsword` ||
          (target === air && (item.name === 'Stormsnap' || item.name === 'Poison Virulence Gloves')) ||
          (target === water && (item.name === 'Cloudburst Staff' || item.name === 'Burning Madness Gloves')))
        .map(item => `${item.name}: owned=${item.bankQty > 0 || item.equipped}, discovered=${item.discovered}, captured sources=${JSON.stringify(item.sources)}`).join(' | ')
      : '';
    const upgradeId = target === air ? 'melvorF:Perpetual_Haste' : target === water ? 'melvorF:Expanded_Knowledge'
      : target === earth ? 'melvorF:Master_of_Nature' : target === fire ? 'melvorF:Art_of_Control' : undefined;
    const upgrade = upgradeId && detail.slug === 'rewards' ? snapshot.shopCatalog?.find(x => x.id === upgradeId) : undefined;
    const extra = target === darkness
      ? 'Event engine approximates randomized Bane/area phases; a fixed clear is not a faithful manual event or modifier-order simulation.'
      : 'This is the actual checkpoint’s optimized owned component, not the guide’s reconstructed full gear, named prayer pair or supply chain. A negative or positive component value does not decide the guide rate.';
    return {
      result: `${sample} ${gear} ${sourceCandidates(context, target)} ${rewardEvidence} ${upgrade ? `${upgrade.name}: ${upgrade.gpCost} GP, purchased=${snapshot.shopPurchasedIds.includes(upgrade.id)}, requires ${upgrade.requiresDungeonCount ?? 0} ${upgrade.requiresDungeonId ?? ''} clears, modifiers=${JSON.stringify(upgrade.modifiers)}.` : ''} ${staticEffects(context, detail.effects ?? [])}`,
      planner: planner(context, target),
      issue: 'coverage',
      reason: detail.slug === 'rewards'
        ? `${extra} Captured item sources are not automatically independent coupon probabilities; derive the full chest/shard process before comparing 69, 91/192 or 277/576 historical clears, and model shop GP/upkeep separately.`
        : extra,
    };
  };
}
interface DirectedKit { label: string; style: CombatStyle; gear: string; spell?: string }
const ancientGear = 'Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Dragon_Boots_T_G Ancient_Dhide_Vambraces_U Infernal_Cape Elite_Amulet_of_Defence Sandstorm_Ring Dragonfire_Shield Melee_Hinder_Scroll';
const runeGear = 'Rune_Helmet_T_G Rune_Platebody_T_G Rune_Platelegs_T_G Rune_Boots_T_G Rune_Shield_T_G Ancient_Dhide_Vambraces_U Fire_Cape Elite_Amulet_of_Defence Sandstorm_Ring Melee_Hinder_Scroll';
const aerisGear = 'Aeris_God_Helmet Aeris_God_Platebody Aeris_God_Platelegs Aeris_God_Boots Aeris_God_Gloves';
const glaciaGear = 'Glacia_God_Helmet Glacia_God_Platebody Glacia_God_Platelegs Glacia_God_Boots Glacia_God_Gloves';
const waterStart = `${aerisGear} Infernal_Cape Elite_Amulet_of_Ranged Ring_Of_Wealth Ancient_Crossbow Emerald_Bolts Ranged_Hinder_Scroll`;
const lateRanged = `${aerisGear} Max_Skillcape Deadeye_Amulet Wasteful_Ring Shockwave Shield_Of_Ranged_Power Jadestone_Bolts Ranged_Hinder_Scroll Chapeau_Noir`;
const mage = `${glaciaGear} Skull_Cape Elite_Amulet_of_Magic Warlock_Ring Magic_Hinder_Scroll`;
const directed: Record<string, DirectedKit[]> = {
  'air-god-dungeon-guide:manual': ['Sunset_Rapier', 'Ancient_Claw', 'Infernal_Claw'].map(weapon =>
    ({ label: weapon, style: 'melee', gear: `${runeGear} ${weapon}` })),
  'air-god-dungeon-guide:idle': ['Dragon_Sword', 'Dragon_Claw', 'Sunset_Rapier', 'Ancient_Claw', 'Infernal_Claw'].map(weapon =>
    ({ label: weapon, style: 'melee', gear: `${ancientGear} ${weapon}` })),
  'air-god-dungeon-guide:trades': ['Sandstorm_Ring', 'Ring_Of_Wealth', 'Aorpheats_Signet_Ring', 'Ring_Of_Blade_Echoes'].map(ring =>
    ({ label: ring, style: 'melee', gear: `${ancientGear.replace('Sandstorm_Ring', ring)} Infernal_Claw` })),
  'air-god-dungeon-guide:scrolls': ['Max_Skillcape', 'Infernal_Cape'].map(cape =>
    ({ label: `Big Ron / ${cape}`, style: 'melee', gear: `Ragnar_God_Helmet Ragnar_God_Platebody Ragnar_God_Platelegs Ragnar_God_Boots Ragnar_God_Gloves ${cape} Fury_of_the_Elemental_Zodiac Ring_Of_Blade_Echoes Big_Ron Elder_Crown Whetstone` })),
  'air-god-dungeon-guide:hardcore': [
    { label: 'Ancient + Infernal Claw', style: 'melee', gear: 'Ancient_Helmet_T_G Ancient_Platebody_T_G Ancient_Platelegs_T_G Dragon_Boots_T_G Ancient_Shield_T_G Paladin_Gloves Fire_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Infernal_Claw' },
  ],
  'water-god-dungeon-guide:starter': ['Scaled_Shield', 'Ancient_Dhide_Shield_U'].map(shield =>
    ({ label: shield, style: 'ranged', gear: `${waterStart} ${shield}` })),
  'water-god-dungeon-guide:hardcore': [
    { label: 'Aeris + Ancient Crossbow / Diamond', style: 'ranged', gear: `${aerisGear} Fire_Cape Elite_Amulet_of_Ranged Silver_Diamond_Ring Ancient_Crossbow Scaled_Shield Diamond_Bolts` },
  ],
  'water-god-dungeon-guide:ranged': ['Max_Skillcape', 'Cape_Of_Prat'].map(cape =>
    ({ label: cape, style: 'ranged', gear: lateRanged.replace('Max_Skillcape', cape) })),
  'water-god-dungeon-guide:magic': [
    { label: 'Ocean Song, Fire Surge', style: 'magic', gear: `${mage} Ocean_Song Shield_Of_Magic_Power`, spell: 'Fire Surge' },
    { label: 'Shockwave, Jadestone', style: 'ranged', gear: lateRanged },
  ],
  'earth-god-dungeon-guide:hardcore': [
    { label: 'Glacia + Cloudburst', style: 'magic', gear: `${glaciaGear} Fire_Cape Elite_Amulet_of_Magic Silver_Diamond_Ring Cloudburst_Staff`, spell: 'Water Surge' },
  ],
  'earth-god-dungeon-guide:first': [
    { label: 'Powerful Wand + Scaled, Gust', style: 'magic', gear: `${mage} Magic_Wand_Powerful Scaled_Shield`, spell: 'Gust' },
    { label: 'Cloudburst, Water Surge', style: 'magic', gear: `${mage} Cloudburst_Staff`, spell: 'Water Surge' },
  ],
  'earth-god-dungeon-guide:stun': [
    { label: 'Powerful Wand / Gust', style: 'magic', gear: `${mage} Magic_Wand_Powerful Scaled_Shield`, spell: 'Gust' },
    { label: 'Cloudburst / Water Surge', style: 'magic', gear: `${mage} Cloudburst_Staff`, spell: 'Water Surge' },
  ],
  'earth-god-dungeon-guide:magic': ['Water Surge', 'Water Wave'].map(spell =>
    ({ label: `Cloudburst ${spell}`, style: 'magic', gear: `${mage} Cloudburst_Staff`, spell })),
  'fire-god-dungeon-guide:hardcore': [
    { label: 'Aeris + Ancient Crossbow / Diamond', style: 'ranged', gear: `${aerisGear} Infernal_Cape Elite_Amulet_of_Defence Silver_Diamond_Ring Ancient_Crossbow Scaled_Shield Diamond_Bolts` },
  ],
  'fire-god-dungeon-guide:manual': ['Magic_Wand_Powerful', 'Magic_Wand_Elite'].map(weapon =>
    ({ label: `${weapon} / Slicing Winds`, style: 'magic', gear: `${mage} ${weapon} Scaled_Shield`, spell: 'Slicing Winds' })),
  'fire-god-dungeon-guide:idle': [
    { label: 'Aeris, Ancient Crossbow/Dragonfire', style: 'ranged', gear: `${aerisGear} Infernal_Cape Elite_Amulet_of_Ranged Deadeye_Ring Ancient_Crossbow Dragonfire_Shield Emerald_Bolts Ranged_Hinder_Scroll` },
  ],
  'fire-god-dungeon-guide:ranged': ['Max_Skillcape', 'Cape_Of_Prat'].map(cape =>
    ({ label: cape, style: 'ranged', gear: lateRanged.replace('Max_Skillcape', cape) })),
  'fire-god-dungeon-guide:magic': [
    { label: 'Ocean Song, Fire Surge', style: 'magic', gear: `${mage} Ocean_Song Shield_Of_Magic_Power`, spell: 'Fire Surge' },
    { label: 'Shockwave, Jadestone', style: 'ranged', gear: lateRanged },
  ],
};
const kitNames = [...new Set(Object.values(directed).flatMap(kits => kits.flatMap(kit => kit.gear.split(' '))))];
function kitState(mode: 'Standard' | 'Hardcore'): State {
  return {
    base: 'combat', manual: true,
    changes: `${mode} combat checkpoint; set each combat skill to 99, Auto Eat III, 100 clears of Volcanic and four God dungeons, and bank one of each named God-dungeon comparison item. Other checkpoint buffs/gear retained. Gear selection is a component-only constrained subset of this owned inventory, not the timed planner.`,
    prepare(save, catalog) {
      save.gameMode = save.header.gameMode = mode === 'Hardcore' ? 'melvorF:Hardcore' : 'melvorD:Standard';
      for (const name of ['Attack', 'Strength', 'Defence', 'Hitpoints', 'Ranged', 'Magic', 'Prayer', 'Slayer']) {
        const skill = save.skills[`melvorD:${name}`];
        if (!skill) throw Error(`Missing ${name} skill`);
        skill.xp = startingXp(99);
        skill.unlocked = true;
      }
      for (const tier of ['I', 'II', 'III']) save.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${tier}`] = 1;
      for (const dungeon of ['melvorD:Volcanic_Cave', air, water, earth, fire]) save.combat.event.dungeonCompletions[dungeon] = 100;
      save.bank.tabs[0] ??= {};
      for (const name of kitNames) {
        const ids = Object.keys(catalog.data.combatCatalog.equipment).filter(id => id.split(':')[1] === name);
        if (ids.length !== 1) throw Error(`Expected one base equipment ID for ${name}, got ${ids.length}`);
        save.bank.tabs[0]![ids[0]!] = 1;
      }
    },
    verify(snapshot) {
      if (snapshot.isHardcore !== (mode === 'Hardcore')) throw Error('God probe mode lost');
      for (const name of ['Attack', 'Strength', 'Defence', 'Hitpoints', 'Ranged', 'Magic', 'Prayer', 'Slayer'])
        if (snapshot.skills[`melvorD:${name}`]?.level !== 99) throw Error(`God probe ${name} level lost`);
      for (const dungeon of ['melvorD:Volcanic_Cave', air, water, earth, fire])
        if ((snapshot.dungeons[dungeon]?.completions ?? 0) !== 100) throw Error(`God probe ${dungeon} clears lost`);
      const lost = kitNames.filter(name => !snapshot.combatCatalog?.ownedEquipmentIds.some(id => id.split(':')[1] === name));
      if (lost.length) return `Adapter did not preserve owned equipment: ${lost.join(', ')}`;
      if (snapshot.combat.autoEatThresholdPct < 40) return 'Auto Eat III was not reconstructed.';
    },
  };
}
const directedStates = { Standard: kitState('Standard'), Hardcore: kitState('Hardcore') };
function directedMeasure(target: string, kits: DirectedKit[]): (context: Context) => Observation {
  return context => {
    const { snapshot } = context;
    const dungeon = snapshot.dungeons[target];
    const catalog = snapshot.combatCatalog;
    if (!dungeon || !catalog || dungeon.monsterIds.some(id => !snapshot.monsters[id]))
      throw Error('Directed God-dungeon component requires all captured waves');
    const results = kits.map(kit => {
      const names = kit.gear.split(' ');
      const ids = catalog.ownedEquipmentIds.filter(id => names.includes(id.split(':')[1]!));
      const spell = kit.spell && catalog.spells.find(x => x.name === kit.spell);
      if (kit.spell && !spell) return `${kit.label}: spell ${kit.spell} unavailable`;
      // This selector restricts a real owned inventory only for this direct component
      // comparison. It does not change the save or timed recommendation.
      const filtered = { ...snapshot, combatCatalog: {
        ...catalog, ownedEquipmentIds: ids,
        ...(spell ? { spells: [spell] } : {}),
      } };
      const loadout = buildVirtualCombatLoadout({
        snapshot: filtered, style: kit.style, mods: emptySimModifiers(), progressionMode: 'owned',
        ownedSupplies: { usePrayer: true },
      });
      const equipped = new Set(Object.values(loadout.slots).map(x => x.id));
      const missing = ids.filter(id => !equipped.has(id));
      if (ids.length !== names.length || missing.length || (spell && loadout.spell?.id !== spell.id))
        return `${kit.label}: requested set not assembled (missing ${names.filter(name => ![...equipped].some(id => id.split(':')[1] === name)).join(', ') || 'spell'}); no rate claimed`;
      const fights = dungeon.monsterIds.map(id => evaluateDetailedMonsterFight({
        snapshot: filtered, monster: snapshot.monsters[id]!, loadout, mods: emptySimModifiers(), allowManualClears: true,
      }));
      const unavailable = fights.filter(fight => fight.eligibility !== 'idle');
      if (unavailable.length) return `${kit.label}: repeat-clear rate unavailable; ${unavailable.map(fight => `${fight.eligibility}${fight.safetyReason ? ` (${fight.safetyReason})` : ''}`).join('; ')}`;
      const seconds = fights.reduce((sum, fight) => sum + fight.secondsPerKill, 0);
      if (!Number.isFinite(seconds) || seconds <= 0) return `${kit.label}: no finite clear`;
      const maxHit = Math.max(...fights.map(x => x.enemyMaxHitAfterDr));
      const floor = Math.min(...fights.map(x => x.autoEatThresholdHp));
      const food = fights.reduce((sum, x) => sum + x.foodHpPerHour * x.secondsPerKill / 3600, 0);
      const runes = fights.reduce((sum, x) => sum + x.runesPerHour * x.secondsPerKill / 3600, 0);
      const cycles = fights.reduce((sum, x) => sum + x.attackCyclesPerKill, 0);
      return `${kit.label}: ${f(seconds / 60)} min/clear on average, ${f(3600 / seconds)} clears/h, attack interval ${f(loadout.attackSpeedMs)} ms, peak ${f(maxHit)} vs minimum Auto Eat floor ${f(floor)} HP, eligibility=idle, food ${f(food)} HP/clear, ${f(runes)} runes and ${f(cycles)} attack cycles/clear; actual prayers=${loadout.prayers.map(x => x.name).join('+') || 'none'}, spell=${loadout.spell?.name ?? 'none'}, slots=${Object.values(loadout.slots).map(x => x.name).join(', ')}`;
    });
    return {
      result: results.join(' | '),
      planner: planner(context, target),
      comparison: `Actual timed-state eligible methods: ${sourceCandidates(context, target)}`,
      issue: 'coverage',
      reason: 'Controlled owned-inventory component, not guide reproduction: same level-99 checkpoint and independent selector per listed set; source HP/Agility/Astrology, selected prayers, potion, paired familiars and their production costs are not forced. Unattended farming additionally requires sustained consumable sources. Scroll/h differs from clears/h when loot doubles. Compare only the shown quantities; no guide ranking or safety guarantee follows.',
    };
  };
}
function expansionPetState(pet: 'Webbie' | 'Harold' | 'Zon'): State {
  const id = `${pet === 'Zon' ? 'melvorItA' : 'melvorTotH'}:${pet}`;
  const namespace = pet === 'Zon' ? 'melvorItA' : 'melvorTotH';
  return {
    base: 'combat', manual: true,
    changes: `Combat checkpoint; activate ${namespace} and unlock ${id}. No other save fields are changed. The pet’s expansion encounter is not simulated.`,
    prepare(save) {
      if (!save.header.activeNamespaces.includes(namespace)) save.header.activeNamespaces.push(namespace);
      if (!save.pets.includes(id)) save.pets.push(id);
    },
    verify(snapshot, save) {
      if (!save.pets.includes(id) || !snapshot.hasExpansionsActive) throw Error(`Expansion pet ${id} not reconstructed`);
    },
  };
}
const petStates = { Webbie: expansionPetState('Webbie'), Harold: expansionPetState('Harold'), Zon: expansionPetState('Zon') };
function petMeasure(id: string): (context: Context) => Observation {
  return context => {
    const active = collectActiveModifiers(context.save, context.catalog);
    const source = active.filter(x => x.source === `pet:${id}`);
    if (context.save.pets.includes(id) && source.length === 0) return {
      result: `${id} was saved unlocked but no pet modifiers reconstructed.`,
      planner: planner(context, fire), issue: 'coverage',
      reason: 'Inspect the catalog and pet modifier adapter before attributing any change in a Base Game result.',
    };
    const table = createModifierTable(active);
    return {
      result: `${id} unlocked=${context.save.pets.includes(id)}; captured pet effects=${JSON.stringify(source.map(x => x.effect))}; total flat attack interval ${f(table.getValue('melvorD:flatAttackInterval', { damageTypeId: 'melvorD:Normal' }))} ms, combat respawn ${f(context.snapshot.combat.monsterRespawnMs)} ms. ${sourceCandidates(context, fire)}`,
      planner: planner(context, fire),
      comparison: 'Compare with the unchanged combat control; each has its own timed overview. This isolates possession, not the expansion clear or its acquisition cost.',
      issue: 'coverage',
      reason: 'Pet acquisition requires an expansion encounter missing from the Base Game capture; its time, safety and unlocking sequence are unresolved. A conditional owned-pet benefit is not evidence that rushing the expansion is optimal.',
    };
  };
}
function guideClaim(guide: Guide, detail: Decision, stem = guide.stem): Claim {
  const applicable = detail.mode ?? standard;
  const states: [string, State][] = applicable === both ? [['Standard', control], ['Hardcore', hardcoreControl]]
    : applicable === hardcore ? [['Hardcore', hardcoreControl]] : [['Standard', control]];
  const isExpansion = !guide.target.startsWith('melvorF:') && !guide.target.startsWith('melvorD:');
  // Even when a goal is excluded, retain each specified cross-game modifier as a
  // distinct, measurable catalog/owned-state observation.
  const variants: Variant[] = isExpansion && !detail.effects?.length ? []
    : states.map(([label, state]) => ({ label: `${label}, manual allowed`, state, measure: baseMeasure(guide.target, detail) }));
  if (!isExpansion && (/idle|manual/i.test(detail.section) || guide.target === mist || guide.target === darkness)) {
    for (const [label] of states) variants.push({
      label: `${label}, manual disallowed`,
      state: label === 'Hardcore' ? hardcoreIdleControl : idleControl,
      measure: baseMeasure(guide.target, detail),
    });
  }
  const kits = directed[`${guide.stem}:${detail.slug}`];
  if (kits) {
    const modes: Array<'Standard' | 'Hardcore'> = applicable === both ? ['Standard', 'Hardcore'] : [applicable];
    for (const mode of modes) variants.push({
      label: `Directed ${mode} owned-set component at level 99`,
      state: directedStates[mode],
      measure: directedMeasure(guide.target, kits),
    });
  }
  const pet = guide.stem === 'lair-of-the-spider-queen-guide' && detail.slug === 'reward' ? 'Webbie'
    : guide.stem === 'throne-of-the-herald-guide' && detail.slug === 'harold' ? 'Harold'
    : guide.stem === 'the-final-depth-guide' && detail.slug === 'zon' ? 'Zon' : undefined;
  if (pet) {
    const id = `${pet === 'Zon' ? 'melvorItA' : 'melvorTotH'}:${pet}`;
    variants.push({ label: 'Control without added pet', state: control, measure: petMeasure(id) });
    variants.push({ label: `Conditional ${pet} owned`, state: petStates[pet], measure: petMeasure(id) });
  }
  return {
    id: `${stem}:${detail.slug}`, section: detail.section, claim: detail.claim,
    assumptions: `Pinned source; ${applicable} only; combat checkpoint with ${applicable === 'Hardcore' ? 'mode changed' : 'otherwise unchanged'}; guide estimates and listed alternatives are historical, not verified safety. No active guide loadout is assumed.`,
    output: 'Base Game planner, owned combat candidate, safety floor, upkeep and, where captured, cross-game modifier evidence.',
    code: 'combat-sim.ts: evaluateDetailedDungeonClear / evaluateDetailedMonsterFight; current-combat-methods.ts: currentCombatMethods; ui/views.ts: buildCombatTab, pet and roadmap views; save/game-adapter.ts: buildSnapshotFromSave.',
    phases: ['roadmap', 'pets'], variants, evidence: combatEvidence,
    ...(!variants.length ? { blocker: `The pinned encounter ${guide.target} and its damage type, enemy waves, gear, prerequisites and manual switching are outside the Base Game capture. The expansion-only objective is not a Cape-of-Completion output. No rate or safety figure can be reproduced; ${guide.excluded}` } : {}),
  };
}

const wasteful = 'melvorF:Wasteful_Ring';
function ringState(equipped: boolean): State {
  return {
    base: 'combat', manual: true,
    changes: `Combat checkpoint, Standard, all Auto Eat tiers purchased, 990 base HP; Wasteful Ring ${equipped ? 'equipped in Ring' : 'in bank'}, Shark equipped. Other checkpoint gear and levels retained.`,
    prepare(save) {
      save.gameMode = save.header.gameMode = 'melvorD:Standard';
      save.skills['melvorD:Hitpoints']!.xp = startingXp(99);
      for (const tier of ['I', 'II', 'III']) save.shop.itemsPurchased[`melvorD:Auto_Eat_Tier_${tier}`] = 1;
      const set = save.combat.player.equipmentSets[save.combat.player.equipmentSet]!;
      const index = set.equipment.findIndex(x => x.slot === 'melvorD:Ring');
      if (index >= 0) set.equipment.splice(index, 1);
      if (equipped) set.equipment.push({ slot: 'melvorD:Ring', item: wasteful, equipped: true, quantity: 1, quickEquip: [] });
      save.bank.tabs[0] ??= {};
      for (const tab of save.bank.tabs) delete tab[wasteful];
      if (!equipped) save.bank.tabs[0]![wasteful] = 1;
      save.combat.player.foodSlots = { 'melvorD:Shark': 1000 };
    },
    verify(snapshot) {
      if (snapshot.isHardcore || snapshot.skills['melvorD:Hitpoints']?.level !== 99) throw Error('Ring scenario mode/HP lost');
      const threshold = equipped ? 45 : 40;
      const efficiency = equipped ? 75 : 100;
      if (snapshot.combat.autoEatThresholdPct !== threshold || snapshot.combat.autoEatEfficiencyPct !== efficiency)
        return `Adapter did not reconstruct Auto Eat ${threshold}%/${efficiency}%: observed ${snapshot.combat.autoEatThresholdPct}%/${snapshot.combat.autoEatEfficiencyPct}%.`;
      if (!snapshot.combatCatalog?.ownedEquipmentIds.includes(wasteful)) throw Error('Wasteful Ring not owned');
    },
  };
}
function ringProbe(context: Context): Observation {
  const { snapshot } = context;
  const monster = snapshot.monsters['melvorF:Ragnar'];
  const item = snapshot.combatCatalog?.equipment[wasteful];
  if (!monster || !item) throw Error('Ragnar or Wasteful Ring absent from base catalog');
  const loadout = buildVirtualCombatLoadout({ snapshot, style: 'melee', mods: emptySimModifiers(), progressionMode: 'owned', ownedSupplies: { usePrayer: false } });
  const without = { ...loadout, slots: { ...loadout.slots } };
  delete without.slots['melvorD:Ring'];
  if (without.slots['melvorD:Passive']?.id === wasteful) delete without.slots['melvorD:Passive'];
  const withRing = { ...without, slots: { ...without.slots, 'melvorD:Ring': item } };
  const evaluate = (kit: VirtualCombatLoadout) => evaluateDetailedMonsterFight({ snapshot, monster, loadout: kit, mods: emptySimModifiers(), allowManualClears: true });
  const off = evaluate(without), on = evaluate(withRing);
  return {
    result: `Ragnar: active=${f(snapshot.combat.autoEatThresholdPct)}%/${f(snapshot.combat.autoEatEfficiencyPct)}%; virtual no-ring threshold=${f(off.autoEatThresholdHp)} HP, peak=${f(off.enemyMaxHitAfterDr)}, eligibility=${off.eligibility}${off.safetyReason ? ` (${off.safetyReason})` : ''}${off.eligibility === 'idle' ? `, food=${f(off.foodHpPerHour)} HP/h` : ''}; virtual ring threshold=${f(on.autoEatThresholdHp)} HP, peak=${f(on.enemyMaxHitAfterDr)}, eligibility=${on.eligibility}${on.safetyReason ? ` (${on.safetyReason})` : ''}${on.eligibility === 'idle' ? `, food=${f(on.foodHpPerHour)} HP/h` : ''}. Virtual comparison changes only the ring slot, not the saved state.`,
    planner: planner(context, fire),
    comparison: `Current-save methods: ${sourceCandidates(context, fire)}`,
    issue: 'evidence',
    reason: 'Compare both active states and virtual swaps against 40%/100% without the ring and 45%/75% with it. If the candidate threshold or upkeep follows the saved rather than virtual ring, its idle classification, food supply and timed recommendation may change; inspect the actual chosen loadout and repeat after an independently verified correction. No blanket recommendation is inferred.',
  };
}
const ringCase: Claim = {
  id: 'fire-god-dungeon-guide:wasteful-ring',
  section: 'Standard: maximized Ranged farming — Wasteful Ring swap',
  claim: 'Wasteful Ring alters idle threshold and food efficiency; compare the actual active ring and the planner’s potential virtual ring swap.',
  assumptions: 'Standard combat checkpoint, 990 HP, Auto Eat III; only actual banked versus equipped ring differs. Ragnar, same owned melee component, no prayer.',
  output: 'Auto Eat floor, incoming peak, idle classification, food HP/h and actual timed/current Fire choice.',
  code: 'save/modifiers.ts: collectActiveModifiers; save/game-adapter.ts: buildSnapshotFromSave; combat-sim.ts: buildVirtualCombatLoadout and evaluateDetailedMonsterFight; current-combat-methods.ts.',
  phases: ['methods', 'pets', 'roadmap'], evidence: ringEvidence,
  variants: [
    { label: 'banked', state: ringState(false), measure: ringProbe },
    { label: 'equipped', state: ringState(true), measure: ringProbe },
  ],
};

const depths: Guide[] = [
  {
    stem: 'depths-of-woe-guide', target: 'melvorItA:Depths_of_Woe',
    decisions: [
      decision('ranged', 'Standard with TotH and AoD: idle Ranged', 'Abyssium Throwing Knife ~7.4 clears/h, Brumite after first clear ~8.4; Blazing Helmet/Perfect Sight, Eradicating, Superior Max, Malice, Fox/Spider, listed food and both courses. Disclaimer excludes Agility despite course.', standard, 'Blazing_Helmet Perfect_Sight_Legs Eradicating_Gloves Superior_Max_Skillcape Ring_of_Malice BanditHideout'),
    ], excluded: 'Ancient Relics Lacerating Dagger/Siren assumes all Melvor relics/pets; Depths and Abyssal rewards expansion-only.',
  },
  {
    stem: 'depths-of-decay-guide', target: 'melvorItA:Depths_of_Decay',
    decisions: [
      decision('ranged', 'Standard TotH/AoD: Ranged first and later clears', 'Brumite Knife/Thorn Defender and Toxic Mask, Brumia → Gloomia + Gloomite: 2.8 → 4.0 clears/h; no explicit idle claim. Disclaimer excludes pets/Astrology despite listed course.', standard, 'BanditHideout'),
      decision('magic', 'Standard: Magic first and later clears', 'Brume Eruption/Brume Wand → Gloom Eruption/Shadow Wand, passive Toxic Mask, 3.3 → 4.8 clears/h; no explicit idle claim.', standard, 'AcademiaArcanum'),
    ], excluded: 'Ancient Relics melee requires all Melvor relics/pets; Abyssal Depth and 10-clear upgrade expansion-only.',
  },
  {
    stem: 'depths-of-fear-guide', target: 'melvorItA:Depths_of_Fear',
    decisions: [
      decision('ranged', 'Standard TotH/AoD: Ranged first clear', 'Gloomite Knife/Abyssal Shield, Ruiner Slayer, Abyssal Centaur/Occultist, no Skill Points; 0 deaths in 10,000 trials, no rate or explicit idle claim.', standard, 'BanditHideout'),
    ], excluded: 'Ancient Relics Shadow Dagger assumes all Melvor relics/pets; Abyssal Depth, equipment set and 10-clear upgrade expansion-only.',
  },
  {
    stem: 'depths-of-ruin-guide', target: 'melvorItA:Depths_of_Ruin',
    decisions: [
      decision('ranged', 'Standard TotH/AoD: Ranged first clear', 'Witherite Knife/Fractured Beast Shield, Isolator Slayer, Occultist/Lightning Spirit, no Skill Points; Abyssal 8-1 trades −20% Auto Eat efficiency for +3% resistance, +5% lifesteal and +30% evasion; no rate/safety stated.', standard, 'BanditHideout Summoning_Familiar_Lightning_Spirit'),
    ], excluded: 'Ancient Relics Witherstab has reported 0.2% death chance (not guaranteed safe) and requires all Melvor relics/pets; expansion-only depth and reward.',
  },
  {
    stem: 'depths-of-isolation-guide', target: 'melvorItA:Depths_of_Isolation',
    decisions: [
      decision('ranged', 'Standard: Ranged first clear', 'Netherite Knife/Abyssal Darkshield, Isolator, no Skill Points; Tier 8-1 resistance/lifesteal/evasion for −20% Auto Eat efficiency, no death estimate or minimum.', standard, 'BanditHideout'),
    ], excluded: 'Ancient Relics Witherstab/Dissolver assumes Melvor relics/pets; Abyssal Depth, extra set and ten-clear unlock expansion-only.',
  },
  {
    stem: 'depths-of-dissolve-guide', target: 'melvorItA:Depths_of_Dissolve',
    decisions: [
      decision('whip', 'Standard: Fear Hunter Whip first clear', 'Fear Hunter Whip/Wither Guard, Dissolver, near-max combat Skill Points with listed exceptions; Abyssal tiers through 11-2; no rate, death estimate or floor.', standard, 'DarkWaters'),
    ], excluded: 'Ancient Relics Witherstab/Resolver assumes relics, pets and combat/Slayer Skill Points; expansion-only depth and ten-clear reward.',
  },
  {
    stem: 'depths-of-resolve-guide', target: 'melvorItA:Depths_of_Resolve',
    decisions: [
      decision('black-hole', 'Standard: Black Hole first clear', 'Black Hole/Shadow Wand, all combat Skill Points, 12 Abyssal tiers and Wrath Obelisk (Agility 99 plus materials); no rate, HP floor or death estimate.', standard, 'AcademiaArcanum'),
    ], excluded: 'Ancient Relics Black Hole/Siren assumes relics, pets and skill points; reported 0.1% death on two enemies with unspecified eating. Expansion depth/reward only.',
  },
  {
    stem: 'the-final-depth-guide', target: 'melvorItA:The_Final_Depth',
    decisions: [
      decision('phase-one', 'Standard: phase 1 Ranged', 'All combat Skill Points, obtainable pets except Zon and both max Astrology; Netherite Knife/Voidborne Shield, ~0.02% idle death chance.', standard, 'BanditHideout'),
      decision('phase-two', 'Standard: phase 2 Magic', 'Black Hole/Shadow Wand, ~0.3% pure-idle death chance; zero in guide manual simulation.', standard, 'AcademiaArcanum'),
      decision('phase-three', 'Standard: phase 3 Melee and repeat clears', 'Void Vortex/Pure Crystal Defender: ~5% pure idle; Elusion prevents item loss but ~25% death; Eternal Darkness season ~1% on later Xon clears. Manual safe is author opinion, not simulator guarantee.', standard, 'Pure_Crystal_Defender DarkWaters'),
      decision('zon', 'Final Depth reward', 'Zon pet after clear grants global mastery and interval bonuses, possibly affecting Base Game.', standard, 'Zon'),
    ], excluded: 'Ancient Relics phase 1 Ranged risk and its alternatives, manual no-Ranged swaps (~0.5% death), phases 2–3 and relic-specific food/courses are outside supported mode. Final Depth/250-kill task is expansion-only.',
  },
];

const allGuides = [...godGuides, ...eventGuides, ...expansionGuides, ...depths];
export const notes: Note[] = allGuides.flatMap(guide => {
  if (guide.stem === 'cursed-forest-guide' || guide.stem === 'necromancers-palace-guide') {
    const first = `${guide.stem}-first-clear`, idle = `${guide.stem}-idle`;
    return [
      { stem: first, claims: guide.decisions.filter(x => x.slug === 'first-aod' || x.slug === 'first').map(x => guideClaim(guide, x, first)), exclusions: [{ section: 'Ancient Relics first clear', reason: guide.excluded }] },
      { stem: idle, claims: guide.decisions.filter(x => x.slug !== 'first-aod' && x.slug !== 'first').map(x => guideClaim(guide, x, idle)), exclusions: [{ section: 'Ancient Relics and Adventure repeat builds', reason: guide.excluded }] },
    ];
  }
  return [{
    stem: guide.stem,
    claims: [...guide.decisions.map(x => guideClaim(guide, x)), ...(guide.target === fire ? [ringCase] : [])],
    exclusions: [{ section: 'Mode and objective exclusions', reason: guide.excluded }],
  }];
});
