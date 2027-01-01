import { actionDoublingMultiplier, actionOutputQuantity, effectiveActionIntervalMs } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import type { StunOrSlow } from "./rates.ts";
import { bleedTick, blockedTurns, dotStarts, dotTick, expectedDotTicks, ignoresCombatEffect, meanRoll, outgoingBleedDps } from "./bleed.ts";
import {
  BASE_GAME_SKILL_CAP,
  BASE_PRESERVATION_CAP_PCT,
  cookingActionSuccessRatio,
  COOKING_GLOVE_BONUS_PCT,
  perfectCookRatio,
  fishingActionChances,
  fishingAreaAccessible,
  fishingAreaForAction,
  MIN_ACTION_INTERVAL_MS,
  NORMAL_RESISTANCE_CAP_PCT,
  NUMBER_MULTIPLIER,
  TICK_INTERVAL_MS,
  combatTriangleDrMultiplier,
  combatTriangleMultiplier,
  CONDITIONAL_GEAR,
  STYLE_MATCHUP_NECKLACES,
  BLEED_ATTACKS,
  BLEED_GEAR,
  SAVAGE_SPIKE_BLEEDING_BONUS,
  AFFLICTION,
  DOTS,
  DOT_ATTACKS,
  FROSTBURN,
  DOT_GEAR,
  MAGIC_ELEMENTAL_GEAR,
  MONSTER_ATTACK_EFFECTS,
  MONSTER_PASSIVE_AFFLICTION_CHANCE,
  MONSTER_SPECIAL_EFFECTS,
  MONSTER_SLOWS,
  PLAYER_ATTACK_EFFECTS,
  PLAYER_STUNS_AND_SLOWS,
  GEAR_EFFECTS,
  COMBO_STACK,
  entriesOf,
  computeHitChance,
  type AppliedEffect,
  effectivePreservationRatio,
   meanMonsterDropGp,
   playerMaxHitpoints,
   xpForLevel,
  xpRemaining,
} from "./rates.ts";
import type {
  CombatEquipmentItemSnapshot,
  CombatPrayerSnapshot,
  CombatSpellSnapshot,
  CompletionSnapshot,
  MonsterSnapshot,
  PassiveCombatModifiers,
  SpecialAttackSpec,
} from "./types.ts";

export type CombatStyle = "melee" | "ranged" | "magic";
export type MeleeSubStyle = "Attack" | "Strength" | "Defence";
export type LoadoutProgressionMode = "owned" | "milestone";

/** Repeat farming requires idle; manual-first-clear requires a separately verified sequence. */
export type CombatEligibility = "idle" | "manual-first-clear" | "unsafe" | "unresolved";

// Captured v1.3.1 attack IDs reviewed against the combat topic and effect tables.
const KNOWN_MONSTER_ATTACKS: readonly string[] = [
  "Frostburn", "Volley", "RazorSharpClaws", "Dragonbreath", "Venom", "LesserDragonbreath",
  "RapidFire", "Fleetness", "Ram", "Barrage", "WindBlade", "Whirlwind", "Tornado",
  "Cyclone", "IcyChill", "FrozenSpears", "IceBreak", "FlashFreeze", "Winterland",
  "FrigidWaves", "StoneWall", "Charge", "Boulder", "GraspingRoots", "SeismicSlam",
  "Fireball", "BurningClaws", "ScorchingRay", "MeteorShower", "Cataclysm",
  "BurningFireball", "HornShots", "Spores", "DrowsySporesEnemy", "ElementalImpactStun",
  "ElementalImpactFreeze", "ElementalImpactBurn", "ElementalImpactFrostburn", "Webshot",
  "Drain", "CurseofFear", "HunterExpertise", "GreaterDragonbreath", "ChaoticSlam",
  "Agility", "Elusiveness", "RapidOnslaught", "ShockwaveEnemy", "CurseoftheDeep",
  "BurningTrail", "InfernalVolley", "TailWhip", "PenetratingClaws", "Inferno", "Sealing",
  "ShadowBurst", "IntotheMist", "FallenLight", "PoisonBreath", "ToxicBite", "NoxiousPowder",
  "Burrow", "PenetratingSpikeShot", "ToxicNeedles", "CursedFlames", "CursedFrostShards",
  "CursedTether", "CrushingClaws", "Cleave", "BoneCrush", "SpikedTailWhip", "Desecration",
  "FragileMind", "MistWalk", "Suffocate", "OverwhelmingPower", "UnknownThreat",
];

// Exact item namespaces in idle-miolite-hardcore.txt. No substitutions for the wake-order bound.
const MONARCH_MAGIC_GEAR = [
  "melvorF:Air_Adept_Wizard_Hat", "melvorF:Air_Adept_Wizard_Robes",
  "melvorF:Air_Adept_Wizard_Bottoms", "melvorF:Air_Adept_Wizard_Boots",
  "melvorD:Magic_Wand_Powerful", "melvorD:Rune_Shield_T_G", "melvorF:Silver_Diamond_Ring",
  "melvorF:Paladin_Gloves",
];
// The paired Volcanic Cave controls recorded healing between these strikes.
// A positive interval alone does not establish Auto Eat order for other attacks.
function hasSeparateAutoEatChecks(monsterId: string, attack: SpecialAttackSpec): boolean {
  if (attack.damageEntries.length !== 1) return false;
  if (monsterId === "melvorD:PratTheProtectorOfSecrets") {
    return attack.id === "melvorD:Volley" && attack.attackCount === 3 && attack.attackIntervalMs === 200;
  }
  if (monsterId !== "melvorD:MalcsTheGuardianOfMelvor") return false;
  return (attack.id === "melvorD:RazorSharpClaws" && attack.attackCount === 2 && attack.attackIntervalMs === 200) ||
    (attack.id === "melvorD:Dragonbreath" && attack.attackCount === 30 && attack.attackIntervalMs === 100);
}

/** Optional consumable effects whose costs are accounted for by the current-save method. */
export interface OwnedCombatSupplies {
  usePrayer?: boolean;
  potion?: { itemId: string; resistancePct?: number; diamondLuck?: boolean };
  familiar?: {
    itemId: string;
    level: number;
    maxHit: number;
    resistancePct?: number;
    accuracyPct?: number;
    maxHitPct?: number;
  };
  /**
   * Optional baseline spell policy. `best` (default) preserves optimized high-tier
   * spell selection; `basic` prefers a spell whose unprovided runes have an accessible
   * current source, falling back to the ordinary selector only if none exists.
   */
  spellPolicy?: "best" | "basic";
}

export interface VirtualCombatLoadout {
  style: CombatStyle;
  meleeSubStyle?: MeleeSubStyle;
  progressionMode: LoadoutProgressionMode;
  slots: Record<string, CombatEquipmentItemSnapshot>;
  spell?: CombatSpellSnapshot;
  prayers: CombatPrayerSnapshot[];
  /** Stats derived from equipment + spell + prayers + passive modifiers + sim modifiers. */
  attackSpeedMs: number;
  accuracy: number;
  minHit: number;
  maxHit: number;
  damageReductionPct: number;
  dragonBreathReductionPct: number;
  evasionMelee: number;
  evasionRanged: number;
  evasionMagic: number;
  specialDamageMultiplier: number;
  slayerAreaNegation: number;
  hasSlayerBypass: boolean;
  damageToSlayerTasksPct: number;
  damageToMonstersInAreaPct: number;
  lifestealPct: number;
  prayerPointsPerPlayer: number;
  /** Unadjusted player prayer point cost (active prayers only); Prayer XP ignores cost modifiers. */
  prayerPointsPerPlayerBase: number;
  prayerPointsPerEnemy: number;
  prayerPointsPerRegen: number;
  prayerPointPreservationPct: number;
  runesPerCast: Array<{ itemId: string; quantity: number }>;
  runePreservationPct: number;
  doubleRuneProvision: boolean;
  /** Extended Base Game combat kit fields (Phase 3). */
  rangedLevel?: number;
  damageDealtPct?: number;
  damageDealtToBossesPct?: number;
  protectFromStyle?: CombatStyle;
  protectChancePct?: number;
  maxHitpointsPct?: number;
  flatMaxHitpoints?: number;
  diamondLuckActive?: boolean;
  curseDamageTakenPct?: number;
  /** Curse debuffs on the MONSTER: its evasion / accuracy reduction percentages. */
  curseEvasionReductionPct?: number;
  curseAccuracyReductionPct?: number;
  summonDps?: number;
  ammoPreservationPct?: number;
  usesAmmo?: boolean;
  potionChargesPerHour?: number;
  summonTabletsPerHour?: number;
  ownedSupplies?: OwnedCombatSupplies;
  /** Curse or aurora cadence is not priced as one ordinary attack cast. */
  auxiliarySpellsActive?: boolean;
}

export interface DetailedMonsterFightResult {
  style: CombatStyle;
  loadout: VirtualCombatLoadout;
  hitChance: number;
  playerDps: number;
  effectiveAvgDamagePerHit: number;
  secondsPerKill: number;
  enemyMaxHitAfterDr: number;
  /** Expected incoming damage multiplier after active resistance debuffs. */
  incomingFactor: number;
  /** Least resistance reachable under documented debuffs, used for idle peaks. */
  worstIncomingFactor: number;
  autoEatThresholdHp: number;
  isIdleSafe: boolean;
  eligibility: CombatEligibility;
  safetyReason?: string;
  /** Fight-long Affliction stack bounds used by the effective max HP and idle-safety floor. */
  afflictionStacks: {
    /** Landed-first-strike lower bound used for effective average max HP. */
    expectedLower: number;
    /** Upper bound if `PostFirstAttack` also rolls after a missed first strike. */
    expectedUpper: number;
    /** Worst reachable stacks, capped at 50, used for the idle-safety HP floor. */
    reachable: number;
  };
  isViable: boolean;
  attackCyclesPerKill: number;
  damagingHitsPerKill: number;
  /** Expected landed single-attack hits eligible for Prayer XP/pet rolls on each kill. */
  prayerRollsPerKill: number;
  activeCombatSeconds: number;
  /** Mean-rate XP diagnostic, not an actual kill award or evidence of a level crossing. */
  xpPerKill: {
    attack: number;
    strength: number;
    defence: number;
    hitpoints: number;
    ranged: number;
    magic: number;
    prayer: number;
    slayer: number;
  };
  foodHpPerHour: number;
  prayerPointsPerHour: number;
  runesPerHour: number;
  /** Per-kill event counts that pay GP when the matching modifier is active. */
  coinEvents: {
    hits: number;
    firstHits: number;
    enemyHits: number;
    enemyFirstHits: number;
    damage: number;
    summonAttacks: number;
    summonDamage: number;
    lifestealHits: number;
    lifestealHealing: number;
    regenTicks: number;
    regenHealing: number;
    playerDrPct: number;
  };
}

/** Keep the actual encounter, including any tier-specific monster stats and wave loadout. */
export interface ScheduledFight {
  monster: MonsterSnapshot;
  fight: DetailedMonsterFightResult;
  count: number;
  onTask?: boolean;
}

/** One ordered slice of the deterministic remaining combat sequence and the XP it earns concurrently. */
export interface CombatXpSegment {
  /** Combat skill driving the segment (or the residual solo skill for the trailing segments). */
  label: string;
  hours: number;
  /** Effective XP (skill XP multipliers already applied) the segment grants the combat style it trains. */
  attackXp: number;
  strengthXp: number;
  defenceXp: number;
  rangedXp: number;
  magicXp: number;
  /** Effective XP (skill XP multipliers already applied). */
  prayerXp: number;
  hitpointsXp: number;
  slayerXp: number;
  /** True while the segment is part of the remaining combat sequence; false for solo residual training. */
  concurrent: boolean;
}

export interface CombatCompletionSimulation {
  /** Missing proof required before consuming the aggregate combat estimate. */
  blockers: string[];
  /** Legacy numeric field; unavailable while `blockers` contains an XP crossing blocker. */
  combatSkillsHours: number;
  /** Only verified timed skill projections; absent skills have no supported duration. */
  bySkillHours: Record<string, number>;
  /** Verified ordered XP stream; empty while the timing of hit awards is unavailable. */
  xpSegments: CombatXpSegment[];
  /** Distance to the Lv 99 table threshold before unverified grind credit. Equality is not completion. */
  remainingXpBySkill: Record<string, number>;
  /** Estimated Slayer Coins earned per hour on best unlocked Slayer Tasks. */
  slayerCoinsPerHour: number;
  /** Kills made while training the residual combat levels, for coin drops. */
  killsByMonster: Record<string, number>;
  /** Training fights with the task status and loadout used in each level bracket. */
  trainingFights: ScheduledFight[];
  /** The share of `killsByMonster` made on Slayer tasks. */
  onTaskKillsByMonster: Record<string, number>;
  /** Diagnostic resupply time for supplied grind use only; honor the independent resupply blocker. */
  upkeepHours: number;
  /** Best simulated loadouts per style in `milestone` and `owned` modes. */
  ownedLoadouts: Record<CombatStyle, VirtualCombatLoadout>;
  milestoneLoadouts: Record<CombatStyle, VirtualCombatLoadout>;
}

const ENHANCEMENT_SLOTS = ["melvorD:Enhancement1", "melvorD:Enhancement2", "melvorD:Enhancement3"] as const;

const EQUIP_SLOTS_ORDERED = [
  "melvorD:Helmet",
  "melvorD:Platebody",
  "melvorD:Platelegs",
  "melvorD:Boots",
  "melvorD:Gloves",
  "melvorD:Cape",
  "melvorD:Amulet",
  "melvorD:Ring",
  "melvorD:Consumable",
  "melvorD:Passive",
  ...ENHANCEMENT_SLOTS,
] as const;

function resolveTriangleDamage(
  snapshot: CompletionSnapshot,
  attacker: "melee" | "ranged" | "magic",
  defender: "melee" | "ranged" | "magic" | "random"
): number {
  const live = snapshot.combat.combatTriangle?.damageModifier?.[attacker]?.[defender];
  if (typeof live === "number" && Number.isFinite(live)) return live;
  return combatTriangleMultiplier(attacker, defender, snapshot.isHardcore);
}

function resolveTriangleDr(
  snapshot: CompletionSnapshot,
  playerStyle: "melee" | "ranged" | "magic",
  enemyStyle: "melee" | "ranged" | "magic" | "random"
): number {
  const live = snapshot.combat.combatTriangle?.reductionModifier?.[playerStyle]?.[enemyStyle];
  if (typeof live === "number" && Number.isFinite(live)) return live;
  return combatTriangleDrMultiplier(playerStyle, enemyStyle, snapshot.isHardcore);
}

interface CachedStaticCombatIndex {
  ownedSet: Set<string>;
  eligibleOwnedBySlot: Map<string, CombatEquipmentItemSnapshot[]>;
  eligibleMilestoneBySlot: Map<string, CombatEquipmentItemSnapshot[]>;
}

const COMBAT_INDEX_CACHE = new WeakMap<CompletionSnapshot, Record<CombatStyle, CachedStaticCombatIndex>>();

export function combatModsCacheKey(mods: SimModifiers): string {
  const fh = mods.flatHiddenSkillLevel
    ? Object.entries(mods.flatHiddenSkillLevel)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${v}`)
        .join(",")
    : "";
  return `${mods.combatDpsBoostPct}:${mods.flatAttackIntervalMs}:${mods.attackIntervalPct ?? 0}:${mods.autoEatBonusPct}:${mods.hasSlayerBypass ? 1 : 0}:${mods.damageReductionPct ?? 0}:${mods.monsterRespawnMs ?? 0}:${mods.slayerAreaNegationFlat ?? 0}:${mods.damageDealtToSlayerTasksPct ?? 0}:${mods.diamondLuckActive ? 1 : 0}:${mods.runePreservationPct ?? 0}:${mods.ammoPreservationPct ?? 0}:${mods.flatPrayerCost ?? 0}:${mods.prayerPointCostPct ?? 0}:${mods.elementalRuneChancePct}:${mods.combatAccuracyPct}:${mods.meleeAccuracyPct}:${mods.rangedAccuracyPct}:${mods.magicAccuracyPct}:${mods.meleeMaxHitPct}:${mods.rangedMaxHitPct}:${mods.magicMaxHitPct}:${mods.combatMinHitFromMaxPct}:${mods.slayerAreaDamagePct}:${mods.combatReflectPct}:${mods.prayerPointPreservationPct}:${mods.magicDoubleRuneProvision ? 1 : 0}:${mods.flatMeleeStrengthBonus ?? 0}:${mods.flatRangedStrengthBonus ?? 0}:${mods.flatMagicDamageBonus ?? 0}:${mods.lifestealPct ?? 0}:${fh}`;
}

const VIRTUAL_LOADOUT_CACHE = new WeakMap<CompletionSnapshot, Map<string, VirtualCombatLoadout>>();
const BEST_FIGHT_CACHE = new WeakMap<CompletionSnapshot, Map<string, DetailedMonsterFightResult>>();
const DUNGEON_CLEAR_CACHE = new WeakMap<CompletionSnapshot, Map<string, DungeonClearResult>>();

export function emptyPassive(): PassiveCombatModifiers {
  return {
    accuracyPct: 0,
    meleeAccuracyPct: 0,
    rangedAccuracyPct: 0,
    magicAccuracyPct: 0,
    damageDealtPct: 0,
    meleeMaxHitPct: 0,
    rangedMaxHitPct: 0,
    magicMaxHitPct: 0,
    attackIntervalPct: 0,
    flatAttackIntervalMs: 0,
    damageReductionPct: 0,
    evasionPct: 0,
    meleeEvasionPct: 0,
    rangedEvasionPct: 0,
    magicEvasionPct: 0,
    minHitFromMaxPct: 0,
    flatMinHit: 0,
    lifestealPct: 0,
    runePreservationPct: 0,
    ammoPreservationPct: 0,
    prayerPointPreservationPct: 0,
    slayerAreaDamagePct: 0,
    slayerTaskCurrencyPct: 0,
    flatSlayerTaskCurrencyMelee: 0,
    flatSlayerTaskCurrencyRanged: 0,
    flatSlayerTaskCurrencyMagic: 0,
    slayerAreaNegation: 0,
    hasSlayerBypass: false,
  };
}

/** Resolve combat assumptions before comparing gear, without changing the snapshot's base stats. */
function effectiveGear(item: CombatEquipmentItemSnapshot, style?: CombatStyle): CombatEquipmentItemSnapshot {
  const bonus = CONDITIONAL_GEAR[item.id];
  if (!bonus || (bonus.style && bonus.style !== style)) return item;
  return {
    ...item,
    maxHitPct: item.maxHitPct + (bonus.maxHitPct ?? 0),
    lifestealPct: item.lifestealPct + (bonus.lifestealPct ?? 0),
    flatAttackIntervalMs: item.flatAttackIntervalMs + (bonus.flatAttackIntervalMs ?? 0),
    meleeDefenceBonus: item.meleeDefenceBonus + (bonus.meleeDefenceBonus ?? 0),
    damageReductionPct: item.damageReductionPct + (bonus.damageReductionPct ?? 0),
  };
}

function hasAnyCombatStat(it: CombatEquipmentItemSnapshot): boolean {
  return (
    it.stabAttackBonus !== 0 ||
    it.slashAttackBonus !== 0 ||
    it.blockAttackBonus !== 0 ||
    it.meleeStrengthBonus !== 0 ||
    it.rangedAttackBonus !== 0 ||
    it.rangedStrengthBonus !== 0 ||
    it.magicAttackBonus !== 0 ||
    it.magicDamageBonus !== 0 ||
    it.meleeDefenceBonus !== 0 ||
    it.rangedDefenceBonus !== 0 ||
    it.magicDefenceBonus !== 0 ||
    it.damageReductionPct !== 0 ||
    it.accuracyRatingPct !== 0 ||
    it.meleeAccuracyPct !== 0 ||
    it.rangedAccuracyPct !== 0 ||
    it.magicAccuracyPct !== 0 ||
    it.maxHitPct !== 0 ||
    it.meleeMaxHitPct !== 0 ||
    it.rangedMaxHitPct !== 0 ||
    it.magicMaxHitPct !== 0 ||
    it.flatMagicMaxHit !== 0 ||
    it.flatMinHit !== 0 ||
    it.minHitFromMaxPct !== 0 ||
    it.attackIntervalPct !== 0 ||
    it.flatAttackIntervalMs !== 0 ||
    it.lifestealPct !== 0 ||
    it.dragonBreathReductionPct !== 0 ||
    it.bypassSlayerItems ||
    it.slayerAreaNegation !== 0 ||
    it.damageToSlayerTasksPct !== 0 ||
    it.damageToMonstersInAreaPct !== 0 ||
    it.specialDamageMultiplier > 1 ||
    it.providedRunes.length > 0 ||
    it.doubleRuneProvision
  );
}

function isStrictlyDominated(a: CombatEquipmentItemSnapshot, b: CombatEquipmentItemSnapshot, isWeapon: boolean): boolean {
  const aSpecs = a.specialAttacks?.length ?? 0;
  const bSpecs = b.specialAttacks?.length ?? 0;
  if (aSpecs > 0 && bSpecs === 0) return false;
  if (a.providedRunes.some((r) => !b.providedRunes.includes(r))) return false;
  if (
    b.meleeStrengthBonus < a.meleeStrengthBonus ||
    b.rangedStrengthBonus < a.rangedStrengthBonus ||
    b.magicDamageBonus < a.magicDamageBonus ||
    b.flatMagicMaxHit < a.flatMagicMaxHit ||
    b.stabAttackBonus < a.stabAttackBonus ||
    b.slashAttackBonus < a.slashAttackBonus ||
    b.blockAttackBonus < a.blockAttackBonus ||
    b.rangedAttackBonus < a.rangedAttackBonus ||
    b.magicAttackBonus < a.magicAttackBonus ||
    b.meleeDefenceBonus < a.meleeDefenceBonus ||
    b.rangedDefenceBonus < a.rangedDefenceBonus ||
    b.magicDefenceBonus < a.magicDefenceBonus ||
    b.damageReductionPct < a.damageReductionPct ||
    (b.evasionPct ?? 0) < (a.evasionPct ?? 0) ||
    (b.meleeEvasionPct ?? 0) < (a.meleeEvasionPct ?? 0) ||
    (b.rangedEvasionPct ?? 0) < (a.rangedEvasionPct ?? 0) ||
    (b.magicEvasionPct ?? 0) < (a.magicEvasionPct ?? 0) ||
    (b.damageDealtToBossesPct ?? 0) < (a.damageDealtToBossesPct ?? 0) ||
    (b.flatMaxHitpoints ?? 0) < (a.flatMaxHitpoints ?? 0) ||
    (b.maxHitpointsPct ?? 0) < (a.maxHitpointsPct ?? 0) ||
    b.specialDamageMultiplier < a.specialDamageMultiplier ||
    b.dragonBreathReductionPct < a.dragonBreathReductionPct ||
    b.slayerAreaNegation < a.slayerAreaNegation ||
    b.damageToSlayerTasksPct < a.damageToSlayerTasksPct ||
    b.damageToMonstersInAreaPct < a.damageToMonstersInAreaPct ||
    b.lifestealPct < a.lifestealPct ||
    b.maxHitPct < a.maxHitPct ||
    b.meleeMaxHitPct < a.meleeMaxHitPct ||
    b.rangedMaxHitPct < a.rangedMaxHitPct ||
    b.magicMaxHitPct < a.magicMaxHitPct ||
    b.accuracyRatingPct < a.accuracyRatingPct ||
    b.meleeAccuracyPct < a.meleeAccuracyPct ||
    b.rangedAccuracyPct < a.rangedAccuracyPct ||
    b.magicAccuracyPct < a.magicAccuracyPct ||
    b.flatMinHit < a.flatMinHit ||
    b.minHitFromMaxPct < a.minHitFromMaxPct ||
    b.attackIntervalPct > a.attackIntervalPct ||
    b.flatAttackIntervalMs > a.flatAttackIntervalMs ||
    b.runePreservationPct < a.runePreservationPct ||
    b.ammoPreservationPct < a.ammoPreservationPct ||
    b.prayerPointPreservationPct < a.prayerPointPreservationPct ||
    (a.bypassSlayerItems && !b.bypassSlayerItems) ||
    (a.doubleRuneProvision && !b.doubleRuneProvision) ||
    (isWeapon && b.attackSpeedMs > a.attackSpeedMs)
  ) {
    return false;
  }
  return (
    b.meleeStrengthBonus > a.meleeStrengthBonus ||
    b.rangedStrengthBonus > a.rangedStrengthBonus ||
    b.magicDamageBonus > a.magicDamageBonus ||
    b.damageReductionPct > a.damageReductionPct ||
    b.specialDamageMultiplier > a.specialDamageMultiplier ||
    b.dragonBreathReductionPct > a.dragonBreathReductionPct ||
    b.lifestealPct > a.lifestealPct ||
    b.meleeDefenceBonus > a.meleeDefenceBonus ||
    b.attackIntervalPct < a.attackIntervalPct ||
    b.flatAttackIntervalMs < a.flatAttackIntervalMs ||
    (isWeapon && b.attackSpeedMs < a.attackSpeedMs)
  );
}

const PRUNED_SLOT_CACHE = new WeakMap<CompletionSnapshot, Map<string, CombatEquipmentItemSnapshot[]>>();

function hasDotAttack(spec: { id?: string }): boolean {
  return Boolean(spec.id && (BLEED_ATTACKS[spec.id] || DOT_ATTACKS[spec.id]));
}

// data3.attacks declares attackTypes on these player specials independent of their source items.
function playerAttackMatchesStyle(spec: { id?: string }, style: CombatStyle): boolean {
  if (spec.id === "melvorF:BarragePlayer") return style === "ranged";
  if (spec.id === "melvorF:SpiritPower") return style === "magic";
  return true;
}

// Static gear scores cannot price status effects, combos, or resistance against a particular target.
function hasPlayerStatusAttack(spec: SpecialAttackSpec, style?: CombatStyle): boolean {
  if (!spec.id || spec.chance <= 0 || (style && !playerAttackMatchesStyle(spec, style))) return false;
  const id = spec.id.split(":").pop() ?? "";
  return Boolean(spec.stunChance > 0 || hasDotAttack(spec) || PLAYER_STUNS_AND_SLOWS[id] ||
    PLAYER_ATTACK_EFFECTS[id] || COMBO_STACK[id]);
}

function hasPlayerStatusGear(item: CombatEquipmentItemSnapshot, style?: CombatStyle, onSlayerTask = true): boolean {
  const id = item.id;
  if (BLEED_GEAR[id]) return true;
  const dot = DOT_GEAR[id];
  if (dot && (!dot.burnPerMagicHit || !style || style === "magic")) return true;
  const gear = GEAR_EFFECTS[id];
  if (gear && (!gear.onTaskOnly || onSlayerTask) &&
      (gear.enemyDrPct || gear.enemyAccuracyPct || gear.stackPerHit ||
        (gear.enemyEvasionPct && (!style || gear.enemyEvasionPct[style] !== undefined)))) return true;
  if (entriesOf(PLAYER_STUNS_AND_SLOWS[id]).some((e) =>
    !style || ((!e.meleeOnly || style === "melee") && (!e.magicOnly || style === "magic"))
  )) return true;
  return item.specialAttacks?.some((spec) => hasPlayerStatusAttack(spec, style)) ?? false;
}

function hasPlayerStatusSpell(spell: CombatSpellSnapshot): boolean {
  return !!spell.specialAttack && hasPlayerStatusAttack(spell.specialAttack, "magic");
}

// Check the proposed placement without treating the item it replaces as still equipped.
function canEquipAlongside(
  item: CombatEquipmentItemSnapshot,
  slot: string,
  slots: VirtualCombatLoadout["slots"]
): boolean {
  for (const placedSlot in slots) {
    if (slot === placedSlot) continue;
    const placed = slots[placedSlot]!;
    if (item.id === placed.id || item.cantEquipWith?.includes(placed.id) ||
        placed.cantEquipWith?.includes(item.id) || item.occupiesSlots.includes(placedSlot) ||
        placed.occupiesSlots.includes(slot)) return false;
  }
  return true;
}

function pruneMilestoneSlot(
  slot: string,
  list: CombatEquipmentItemSnapshot[],
  ownedSet: Set<string>,
  statusSpellItemIds: ReadonlySet<string>
): CombatEquipmentItemSnapshot[] {
  if (list.length <= 6) return list;
  const isWeapon = slot === "melvorD:Weapon";
  const groups = new Map<string, CombatEquipmentItemSnapshot[]>();
  for (const it of list) {
    const reqSig = [...it.skillReqs]
      .sort((a, b) => a.skillId.localeCompare(b.skillId))
      .map((r) => `${r.skillId}:${r.level}`)
      .join(",");
    const gKey = `${it.attackType ?? ""}|${it.ammoTypeRequired ?? ""}|${it.ammoType ?? ""}|${it.is2H ? 1 : 0}|${it.dungeonReqId ?? ""}|${reqSig}`;
    let g = groups.get(gKey);
    if (!g) {
      g = [];
      groups.set(gKey, g);
    }
    g.push(it);
  }
  const kept: CombatEquipmentItemSnapshot[] = [];
  for (const g of groups.values()) {
    for (const a of g) {
      if (ownedSet.has(a.id) || statusSpellItemIds.has(a.id) || hasPlayerStatusGear(a) ||
          !g.some((b) => b !== a && isStrictlyDominated(a, b, isWeapon))) {
        kept.push(a);
      }
    }
  }
  return kept;
}

// Strip equipment stats before applying conditional modifiers, which can affect the same fields.
function passiveSlotGear(item: CombatEquipmentItemSnapshot): CombatEquipmentItemSnapshot {
  return {
    ...item,
    stabAttackBonus: 0,
    slashAttackBonus: 0,
    blockAttackBonus: 0,
    meleeStrengthBonus: 0,
    rangedAttackBonus: 0,
    rangedStrengthBonus: 0,
    magicAttackBonus: 0,
    magicDamageBonus: 0,
    meleeDefenceBonus: 0,
    rangedDefenceBonus: 0,
    magicDefenceBonus: 0,
    damageReductionPct: item.flatResistancePct ?? 0,
  };
}

function getCombatIndex(snapshot: CompletionSnapshot, style: CombatStyle): CachedStaticCombatIndex {
  const cached = COMBAT_INDEX_CACHE.get(snapshot);
  if (cached) return cached[style];

  const catalog = snapshot.combatCatalog!;
  const ownedSet = new Set(catalog.ownedEquipmentIds);
  const statusSpellItemIds = new Set<string>();
  for (const spell of catalog.spells) {
    if (spell.requiredItemId && hasPlayerStatusSpell(spell)) statusSpellItemIds.add(spell.requiredItemId);
  }
  const makeIndex = (): CachedStaticCombatIndex => ({
    ownedSet,
    eligibleOwnedBySlot: new Map(),
    eligibleMilestoneBySlot: new Map(),
  });
  const indices = { melee: makeIndex(), ranged: makeIndex(), magic: makeIndex() };
  const bySlot = new Map<string, Array<{ item: CombatEquipmentItemSnapshot; owned: boolean }>>();
  const add = (item: CombatEquipmentItemSnapshot, owned: boolean) => {
    for (const slot of item.validSlots) {
      // Stronghold rewards aren't projected by the milestone model.
      if (!owned && ENHANCEMENT_SLOTS.some((id) => id === slot)) continue;
      let list = bySlot.get(slot);
      if (!list) {
        list = [];
        bySlot.set(slot, list);
      }
      list.push({ item: slot === "melvorD:Passive" ? passiveSlotGear(item) : item, owned });
    }
  };
  // Preserve owned-first tie breaking in both progression modes.
  for (const id of ownedSet) {
    const item = catalog.equipment[id];
    if (item) add(item, true);
  }
  const idCleared = (snapshot.dungeons["melvorF:Impending_Darkness"]?.completions ?? 0) > 0;
  for (const [id, item] of Object.entries(catalog.equipment)) {
    if (ownedSet.has(id) || id === "melvorF:Cape_of_Completion") continue;
    if (item.dungeonReqId === "melvorF:Impending_Darkness" && !idCleared) continue;
    add(item, false);
  }

  for (const [slot, items] of bySlot) {
    const candidates = (forStyle?: CombatStyle) => {
      const owned: CombatEquipmentItemSnapshot[] = [];
      const milestone: CombatEquipmentItemSnapshot[] = [];
      for (const entry of items) {
        const item = effectiveGear(entry.item, forStyle);
        if (entry.owned) owned.push(item);
        else if (!hasAnyCombatStat(item) && !hasPlayerStatusGear(item) && !statusSpellItemIds.has(item.id)) continue;
        // Milestone progression keeps every owned item; only unowned upgrades need combat value.
        milestone.push(item);
      }
      return { owned, milestone: pruneMilestoneSlot(slot, milestone, ownedSet, statusSpellItemIds) };
    };
    // Only recompute dominance for slots with a style-specific effect (e.g. Knight's Defender).
    const shared = candidates();
    for (const st of ["melee", "ranged", "magic"] as const) {
      const pool = items.some(({ item }) => CONDITIONAL_GEAR[item.id]?.style === st) ? candidates(st) : shared;
      indices[st].eligibleOwnedBySlot.set(slot, pool.owned);
      indices[st].eligibleMilestoneBySlot.set(slot, pool.milestone);
    }
  }
  COMBAT_INDEX_CACHE.set(snapshot, indices);
  return indices[style];
}

export function counterAttackStyle(
  defender: "melee" | "ranged" | "magic" | "random",
  fallback: CombatStyle
): CombatStyle {
  switch (defender) {
    case "ranged":
      return "melee";
    case "magic":
      return "ranged";
    case "melee":
      return "magic";
    default:
      return fallback;
  }
}

function roundToTick(ms: number): number {
  return Math.max(MIN_ACTION_INTERVAL_MS, Math.floor(ms / TICK_INTERVAL_MS) * TICK_INTERVAL_MS);
}

function calcStdStat(effectiveLevel: number, bonus: number): number {
  return (Math.max(1, effectiveLevel) + 9) * (bonus + 64);
}

/** Standard max hit; `numberMultiplier` is the live engine damage scale (`NUMBER_MULTIPLIER` fallback). */
function calcStdMaxHit(baseLevel: number, strengthBonus: number, numberMultiplier: number): number {
  const eff = Math.max(1, baseLevel) + 9;
  return Math.max(
    10,
    Math.floor(numberMultiplier * (1.3 + eff / 10 + strengthBonus / 80 + (eff * strengthBonus) / 640))
  );
}

function dungeonTierRequirementLevel(dungeonId: string): number {
  if (dungeonId === "melvorF:Impending_Darkness") return 999; // Never assumed in milestone without actual clears.
  if (dungeonId === "melvorF:Into_the_Mist") return 92;
  if (dungeonId.endsWith("_God_Dungeon")) return 85;
  if (dungeonId === "melvorF:Infernal_Stronghold" || dungeonId === "melvorD:Volcanic_Cave") return 70;
  return 50;
}

function meetsEquipmentRequirements(
  item: CombatEquipmentItemSnapshot,
  snapshot: CompletionSnapshot,
  effectiveLevels: Record<string, number>,
  progressionMode: LoadoutProgressionMode
): boolean {
  for (const req of item.skillReqs) {
    const lvl = effectiveLevels[req.skillId] ?? snapshot.skills[req.skillId]?.level ?? 1;
    if (lvl < req.level) return false;
  }
  if (item.dungeonReqId) {
    const clears = snapshot.dungeons[item.dungeonReqId]?.completions ?? 0;
    const reqCount = item.dungeonReqCount ?? 1;
    if (clears < reqCount) {
      if (progressionMode === "owned") return false;
      // Tier-gated milestone progression: only unlock dungeon-gated gear once combat levels reach that dungeon's tier.
      const maxCombatLvl = Math.max(
        effectiveLevels["melvorD:Attack"] ?? 1,
        effectiveLevels["melvorD:Strength"] ?? 1,
        effectiveLevels["melvorD:Defence"] ?? 1,
        effectiveLevels["melvorD:Ranged"] ?? 1,
        effectiveLevels["melvorD:Magic"] ?? 1
      );
      if (maxCombatLvl < dungeonTierRequirementLevel(item.dungeonReqId)) return false;
    }
  }
  return true;
}

function scoreItemOffense(
  item: CombatEquipmentItemSnapshot,
  style: CombatStyle,
  meleeSubStyle: MeleeSubStyle
): number {
  if (style === "melee") {
    const acc =
      meleeSubStyle === "Attack"
        ? item.stabAttackBonus
        : meleeSubStyle === "Defence"
          ? item.blockAttackBonus
          : item.slashAttackBonus;
    const bestMeleeAcc = Math.max(acc, item.stabAttackBonus, item.slashAttackBonus, item.blockAttackBonus);
    const atkBonus = meleeSubStyle ? acc : bestMeleeAcc;
    return (
      item.meleeStrengthBonus * 4 +
      atkBonus * 1.1 +
      (item.meleeMaxHitPct + item.maxHitPct) * 6 +
      (item.meleeAccuracyPct + item.accuracyRatingPct) * 2 +
      item.minHitFromMaxPct * 2.5 -
      item.flatAttackIntervalMs * 0.15 -
      item.attackIntervalPct * 8
    );
  }
  if (style === "ranged") {
    return (
      item.rangedStrengthBonus * 4 +
      item.rangedAttackBonus * 1.2 +
      (item.rangedMaxHitPct + item.maxHitPct) * 6 +
      (item.rangedAccuracyPct + item.accuracyRatingPct) * 2 +
      item.minHitFromMaxPct * 2.5 -
      item.flatAttackIntervalMs * 0.15 -
      item.attackIntervalPct * 8
    );
  }
  return (
    item.magicDamageBonus * 9 +
    item.flatMagicMaxHit * 6 +
    item.magicAttackBonus * 1.5 +
    (item.magicMaxHitPct + item.maxHitPct) * 6 +
    (item.magicAccuracyPct + item.accuracyRatingPct) * 2 +
    item.minHitFromMaxPct * 2.5 -
    item.flatAttackIntervalMs * 0.15 -
    item.attackIntervalPct * 8
  );
}

function scoreItemDefense(item: CombatEquipmentItemSnapshot, style: CombatStyle): number {
  const styleDef =
    style === "melee"
      ? item.meleeDefenceBonus
      : style === "ranged"
        ? item.rangedDefenceBonus
        : item.magicDefenceBonus;
  return item.damageReductionPct * 60 + styleDef * 0.35 + item.slayerAreaNegation * 1.5;
}

function canCastSpell(
  sp: CombatSpellSnapshot,
  magicLevel: number,
  progressionMode: LoadoutProgressionMode,
  snapshot: CompletionSnapshot,
  equippedIds: Set<string>
): boolean {
  if (sp.level > magicLevel) return false;
  if (sp.requiresDungeonId) {
    const clears = snapshot.dungeons[sp.requiresDungeonId]?.completions ?? 0;
    if (clears < (sp.requiresDungeonCount ?? 1)) {
      // Milestone mode anticipates Ancient Magicks once Magic reaches the dungeon tier and level 80.
      if (progressionMode === "owned" || magicLevel < Math.max(80, dungeonTierRequirementLevel(sp.requiresDungeonId))) {
        return false;
      }
    }
  }
  return !sp.requiredItemId || equippedIds.has(sp.requiredItemId);
}

function sourceHasAccessibleRequirements(
  snapshot: CompletionSnapshot,
  source: { probability: number; quantity: number; requiresSlayerTasks?: number; requiresSkillId?: string; requiresLevel?: number; requiresDungeonId?: string; requiresDungeonCount?: number; requiresTownshipTasks?: number; requiresTownshipBuildings?: number; kind?: string; sourceId?: string }
): boolean {
  if (!(source.probability > 0) || !(source.quantity > 0)) return false;
  if (source.requiresSlayerTasks) return false;
  if (source.requiresSkillId) {
    const skill = snapshot.skills[source.requiresSkillId];
    if (!skill?.unlocked || skill.level < (source.requiresLevel ?? 1)) return false;
  }
  if (
    source.requiresDungeonId &&
    (snapshot.dungeons[source.requiresDungeonId]?.completions ?? 0) < (source.requiresDungeonCount ?? 1)
  ) {
    return false;
  }
  if ((snapshot.townshipTasksCompleted ?? 0) < (source.requiresTownshipTasks ?? 0)) return false;
  if ((snapshot.townshipBuildingCount ?? 0) < (source.requiresTownshipBuildings ?? 0)) return false;
  if (source.kind === "monster") {
    const monster = snapshot.monsters[source.sourceId ?? ""];
    if (!monster) return false;
    if (monster.slayerLevelReq > (snapshot.skills["melvorD:Slayer"]?.level ?? 1)) return false;
    if (
      monster.slayerAreaRequiresDungeonId &&
      (snapshot.dungeons[monster.slayerAreaRequiresDungeonId]?.completions ?? 0) < 1
    ) {
      return false;
    }
  } else if (source.kind === "dungeon") {
    if (!snapshot.dungeons[source.sourceId ?? ""]) return false;
  }
  return true;
}

function itemHasAccessibleRenewableSource(snapshot: CompletionSnapshot, itemId: string): boolean {
  const item = snapshot.items[itemId];
  if (!item) return false;
  return item.sources.some((source) => sourceHasAccessibleRequirements(snapshot, source));
}

function spellHasRenewableRunes(
  snapshot: CompletionSnapshot,
  spell: CombatSpellSnapshot,
  slots?: Record<string, CombatEquipmentItemSnapshot>
): boolean {
  const infiniteProvided = new Set<string>();
  const providedQty = new Map<string, number>();
  for (const equipped of Object.values(slots ?? {})) {
    for (const runeId of equipped.providedRunes ?? []) infiniteProvided.add(runeId);
    for (const rune of equipped.providedRuneQuantities ?? []) {
      providedQty.set(rune.itemId, (providedQty.get(rune.itemId) ?? 0) + rune.quantity);
    }
  }
  for (const rune of spell.runesPerCast) {
    if (infiniteProvided.has(rune.itemId)) continue;
    const remaining = Math.max(0, rune.quantity - (providedQty.get(rune.itemId) ?? 0));
    if (remaining > 0 && !itemHasAccessibleRenewableSource(snapshot, rune.itemId)) return false;
  }
  return true;
}

function selectBestSpell(
  spells: readonly CombatSpellSnapshot[],
  magicLevel: number,
  progressionMode: LoadoutProgressionMode,
  snapshot: CompletionSnapshot,
  slots: VirtualCombatLoadout["slots"],
  magicDamageBonus = 0,
  requireRenewableRunes = false
): CombatSpellSnapshot | undefined {
  const equippedIds = new Set(Object.values(slots).map((s) => s.id));
  let best: CombatSpellSnapshot | undefined;
  let bestEffectiveHit = -1;
  for (const sp of spells) {
    if (!canCastSpell(sp, magicLevel, progressionMode, snapshot, equippedIds)) continue;
    if (requireRenewableRunes && !spellHasRenewableRunes(snapshot, sp, slots)) continue;
    const baseEffHit = sp.allowDamageModifiers
      ? sp.maxHit * (1 + magicDamageBonus / 100) * (1 + (magicLevel + 6 + 1) / 200)
      : sp.maxHit;
    const specHits = sp.specialAttack ? Math.max(1, sp.specialAttack.attackCount) : 1;
    const cantMissBoost = sp.specialAttack?.cantMiss ? 1.15 : 1;
    const effScore = baseEffHit * specHits * cantMissBoost;
    if (effScore > bestEffectiveHit) {
      bestEffectiveHit = effScore;
      best = sp;
    }
  }
  return best;
}

function selectBestPrayers(
  prayers: readonly CombatPrayerSnapshot[],
  prayerLevel: number,
  style: CombatStyle,
  preferDefense: boolean,
  enemyStyle?: "melee" | "ranged" | "magic" | "random"
): CombatPrayerSnapshot[] {
  const usable = prayers.filter((p) => p.level <= prayerLevel);
  if (usable.length === 0) return [];

  const scorePrayer = (p: CombatPrayerSnapshot): number => {
    const off =
      (style === "melee"
        ? p.meleeMaxHitPct * 5 + p.meleeAccuracyPct * 2
        : style === "ranged"
          ? p.rangedMaxHitPct * 5 + p.rangedAccuracyPct * 2
          : p.magicMaxHitPct * 5 + p.magicAccuracyPct * 2) +
      p.accuracyPct * 2 +
      p.minHitFromMaxPct * 3 +
      (p.damageDealtPct ?? 0) * 5;
    const protectBonus =
      preferDefense && enemyStyle && enemyStyle !== "random" && p.protectFromStyle === enemyStyle
        ? (p.protectChancePct ?? 85) * 14
        : 0;
    const hpBonus = preferDefense ? (p.maxHitpointsPct ?? 0) * 45 : (p.maxHitpointsPct ?? 0) * 10;
    const def =
      p.damageReductionPct * (preferDefense ? 90 : 35) +
      protectBonus +
      hpBonus +
      (p.evasionPct + (p.meleeEvasionPct + p.rangedEvasionPct + p.magicEvasionPct) / 3) * 0.4;
    const cost = Math.max(1, p.pointsPerPlayer + p.pointsPerEnemy + p.pointsPerRegen);
    return (off + def) / Math.pow(cost, 0.25);
  };

  return [...usable]
    .sort((a, b) => scorePrayer(b) - scorePrayer(a))
    .filter((p) => scorePrayer(p) > 0)
    .slice(0, 2);
}

/**
 * Resolves the player's strongest valid virtual loadout for a given style and encounter constraints.
 */
export function buildVirtualCombatLoadout(params: {
  snapshot: CompletionSnapshot;
  style: CombatStyle;
  mods: SimModifiers;
  progressionMode?: LoadoutProgressionMode;
  levelOverrides?: Partial<Record<string, number>>;
  meleeSubStyle?: MeleeSubStyle;
  requiredSlayerItemId?: string;
  preferDragonbreathShield?: boolean;
  preferDefense?: boolean;
  isSlayerTask?: boolean;
  ownedSupplies?: OwnedCombatSupplies;
}): VirtualCombatLoadout {
  const {
    snapshot,
    style,
    mods,
    progressionMode = "owned",
    levelOverrides,
    meleeSubStyle = "Strength",
    requiredSlayerItemId,
    preferDragonbreathShield = false,
    preferDefense = false,
    isSlayerTask = false,
    ownedSupplies,
  } = params;

  let snapCache = VIRTUAL_LOADOUT_CACHE.get(snapshot);
  if (!snapCache) {
    snapCache = new Map<string, VirtualCombatLoadout>();
    VIRTUAL_LOADOUT_CACHE.set(snapshot, snapCache);
  }
  const lvlKey = levelOverrides
    ? Object.entries(levelOverrides)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${v}`)
        .join(",")
    : "";
  const cacheKey = `${style}|${progressionMode}|${preferDefense ? 1 : 0}|${isSlayerTask ? 1 : 0}|${requiredSlayerItemId ?? ""}|${preferDragonbreathShield ? 1 : 0}|${style === "melee" ? meleeSubStyle : ""}|${lvlKey}|${combatModsCacheKey(mods)}|${ownedSupplies ? JSON.stringify(ownedSupplies) : ""}`;
  const cachedLoadout = snapCache.get(cacheKey);
  if (cachedLoadout) return cachedLoadout;

  const lvl = (id: string): number => levelOverrides?.[id] ?? snapshot.skills[id]?.level ?? 1;
  const flatMeleeStr = mods.flatMeleeStrengthBonus ?? 0;
  const flatRangedStr = mods.flatRangedStrengthBonus ?? 0;
  const flatMagicDmg = mods.flatMagicDamageBonus ?? 0;
  const flatHidden = mods.flatHiddenSkillLevel ?? {};
  const effLevels: Record<string, number> = {
    "melvorD:Attack": lvl("melvorD:Attack") + (flatHidden["melvorD:Attack"] ?? 0),
    "melvorD:Strength": lvl("melvorD:Strength") + (flatHidden["melvorD:Strength"] ?? 0),
    "melvorD:Defence": lvl("melvorD:Defence") + (flatHidden["melvorD:Defence"] ?? 0),
    "melvorD:Hitpoints": lvl("melvorD:Hitpoints") + (flatHidden["melvorD:Hitpoints"] ?? 0),
    "melvorD:Ranged": lvl("melvorD:Ranged") + (flatHidden["melvorD:Ranged"] ?? 0),
    "melvorD:Magic": lvl("melvorD:Magic") + (flatHidden["melvorD:Magic"] ?? 0),
    "melvorD:Prayer": lvl("melvorD:Prayer"),
    "melvorD:Slayer": lvl("melvorD:Slayer"),
  };

  const drCap = snapshot.combat.damageReductionCapPct ?? NORMAL_RESISTANCE_CAP_PCT;

  const passive = snapshot.combat.passiveModifiers ?? emptyPassive();
  const catalog = snapshot.combatCatalog;

  // Fallback when running on lightweight mock test snapshots without combatCatalog.
  if (!catalog) {
    const flatAccPct =
      style === "melee"
        ? (flatHidden["melvorD:Attack"] ?? 0) * 0.92
        : style === "ranged"
          ? (flatHidden["melvorD:Ranged"] ?? 0) * 0.92
          : (flatHidden["melvorD:Magic"] ?? 0) * 0.92;
    const flatMaxPct =
      style === "melee"
        ? (flatHidden["melvorD:Strength"] ?? 0) * 0.92 + flatMeleeStr * 0.61
        : style === "ranged"
          ? (flatHidden["melvorD:Ranged"] ?? 0) * 0.92 + flatRangedStr * 0.61
          : (flatHidden["melvorD:Magic"] ?? 0) * 0.33 + flatMagicDmg * 0.26;
    const baseAcc =
      snapshot.combat.accuracy *
      (1 +
        (mods.combatAccuracyPct +
          flatAccPct +
          (style === "melee"
            ? mods.meleeAccuracyPct
            : style === "ranged"
              ? mods.rangedAccuracyPct
              : mods.magicAccuracyPct)) /
          100);
    const styleMax = style === "melee" ? mods.meleeMaxHitPct : style === "ranged" ? mods.rangedMaxHitPct : mods.magicMaxHitPct;
    const baseMax = Math.max(
      10,
      snapshot.combat.maxHit * (1 + (mods.combatDpsBoostPct + styleMax + flatMaxPct) / 100)
    );
    const baseMin = Math.min(baseMax, Math.max(1, snapshot.combat.minHit + (baseMax * mods.combatMinHitFromMaxPct) / 100));
    const atkSpeed = roundToTick(snapshot.combat.attackIntervalMs + mods.flatAttackIntervalMs);
    const fallbackLoadout: VirtualCombatLoadout = {
      style,
      meleeSubStyle: style === "melee" ? meleeSubStyle : undefined,
      progressionMode,
      slots: {},
      prayers: [],
      attackSpeedMs: atkSpeed,
      accuracy: baseAcc,
      minHit: baseMin,
      maxHit: baseMax,
      damageReductionPct: Math.min(drCap, snapshot.combat.damageReductionPct),
      dragonBreathReductionPct: 0,
      evasionMelee: snapshot.combat.evasionMelee,
      evasionRanged: snapshot.combat.evasionRanged,
      evasionMagic: snapshot.combat.evasionMagic,
      specialDamageMultiplier: 1,
      slayerAreaNegation: snapshot.combat.slayerAreaNegation + (mods.slayerAreaNegationFlat ?? 0),
      hasSlayerBypass: snapshot.combat.hasSlayerBypass || mods.hasSlayerBypass,
      damageToSlayerTasksPct: isSlayerTask ? (mods.damageDealtToSlayerTasksPct ?? 0) : 0,
      damageToMonstersInAreaPct: mods.slayerAreaDamagePct,
      lifestealPct: 0,
      prayerPointsPerPlayer: 0,
      prayerPointsPerPlayerBase: 0,
      prayerPointsPerEnemy: 0,
      prayerPointsPerRegen: 0,
      prayerPointPreservationPct: mods.prayerPointPreservationPct,
      runesPerCast: [],
      runePreservationPct: 0,
      doubleRuneProvision: mods.magicDoubleRuneProvision,
    };
    snapCache.set(cacheKey, fallbackLoadout);
    return fallbackLoadout;
  }

  const idx = getCombatIndex(snapshot, style);
  const slotMap = progressionMode === "milestone" ? idx.eligibleMilestoneBySlot : idx.eligibleOwnedBySlot;
  const candidatePool = (slotId: string): CombatEquipmentItemSnapshot[] =>
    (slotMap.get(slotId) ?? []).filter((item) =>
      (!ownedSupplies || /^(melvorD|melvorF):/.test(item.id)) &&
      meetsEquipmentRequirements(item, snapshot, effLevels, progressionMode)
    );

  const slots: Record<string, CombatEquipmentItemSnapshot> = {};
  const canUsePassiveSlot =
    Boolean(snapshot.combat.passiveSlotUnlocked) ||
    (snapshot.dungeons["melvorF:Into_the_Mist"]?.completions ?? 0) > 0 ||
    (progressionMode === "milestone" && effLevels["melvorD:Slayer"]! >= 85 && effLevels["melvorD:Hitpoints"]! >= 95);

  // Pick Weapon & Shield/Quiver cleanly.
  const weapons = candidatePool("melvorD:Weapon").filter((w) => w.attackType === style);
  const quivers = candidatePool("melvorD:Quiver");
  const shields = candidatePool("melvorD:Shield");

  const drWeight = preferDefense ? 4.5 : 0.75;
  const scoreItem = (it: CombatEquipmentItemSnapshot): number => {
    let base = scoreItemOffense(it, style, meleeSubStyle) + drWeight * scoreItemDefense(it, style);
    if (it.attackType === style && it.specialDamageMultiplier > 1) {
      base += (it.specialDamageMultiplier - 1) * 750;
    }
    if (isSlayerTask) base += it.damageToSlayerTasksPct * 4;
    if (preferDragonbreathShield) base += it.dragonBreathReductionPct * 12;
    if (it.bypassSlayerItems) base += 120;
    if (it.slayerAreaNegation > 0) base += it.slayerAreaNegation * 2;
    return base;
  };

  let bestWeaponComboScore = -Infinity;
  let chosenWeapon: CombatEquipmentItemSnapshot | undefined;
  let chosenShield: CombatEquipmentItemSnapshot | undefined;
  let chosenQuiver: CombatEquipmentItemSnapshot | undefined;

  const bestMatchingQuiver = (ammoReq: number | undefined): CombatEquipmentItemSnapshot | undefined => {
    if (ammoReq === undefined) return undefined;
    const matches = quivers.filter((q) => q.ammoType === ammoReq);
    matches.sort((a, b) => scoreItem(b) - scoreItem(a));
    return matches[0];
  };

  const bestShieldChoice = (): CombatEquipmentItemSnapshot | undefined => {
    const list = [...shields];
    list.sort((a, b) => scoreItem(b) - scoreItem(a));
    return list[0];
  };

  const topShield = bestShieldChoice();
  for (const w of weapons) {
    if (w.attackType === "ranged" && w.ammoTypeRequired !== undefined) {
      const q = bestMatchingQuiver(w.ammoTypeRequired);
      if (!q) continue;
      const sh = w.is2H ? undefined : topShield;
      const sc = scoreItem(w) + scoreItem(q) + (sh ? scoreItem(sh) : 0);
      if (sc > bestWeaponComboScore) {
        bestWeaponComboScore = sc;
        chosenWeapon = w;
        chosenQuiver = q;
        chosenShield = sh;
      }
    } else {
      const sh = w.is2H ? undefined : topShield;
      const sc = scoreItem(w) + (sh ? scoreItem(sh) : 0);
      if (sc > bestWeaponComboScore) {
        bestWeaponComboScore = sc;
        chosenWeapon = w;
        chosenShield = sh;
        chosenQuiver = undefined;
      }
    }
  }

  // Also check Ranged self-weapons equipped directly in Quiver (e.g. Throwing Knives / Javelins).
  if (style === "ranged") {
    for (const q of quivers) {
      if (q.attackType !== "ranged") continue;
      const sh = topShield;
      const sc = scoreItem(q) + (sh ? scoreItem(sh) : 0);
      if (sc > bestWeaponComboScore) {
        bestWeaponComboScore = sc;
        chosenWeapon = undefined;
        chosenQuiver = q;
        chosenShield = sh;
      }
    }
  }

  if (chosenWeapon) slots["melvorD:Weapon"] = chosenWeapon;
  if (chosenShield) slots["melvorD:Shield"] = chosenShield;
  if (chosenQuiver) slots["melvorD:Quiver"] = chosenQuiver;

  for (const slotId of EQUIP_SLOTS_ORDERED) {
    if (slotId === "melvorD:Passive" && !canUsePassiveSlot) continue;
    const candidates = candidatePool(slotId).filter((c) =>
      canEquipAlongside(c, slotId, slots) &&
      (slotId !== "melvorD:Consumable" || !GEAR_EFFECTS[c.id] || hasAnyCombatStat(c) ||
        hasPlayerStatusGear(c, style, isSlayerTask))
    );
    if (candidates.length === 0) continue;
    candidates.sort((a, b) => scoreItem(b) - scoreItem(a));
    slots[slotId] = candidates[0]!;
  }

  // Enforce required Slayer Area item (unless Slayer bypass item is equipped or passive).
  const hasSlayerBypassItem = (s: CombatEquipmentItemSnapshot): boolean =>
    s.bypassSlayerItems || s.id === "melvorF:Slayer_Skillcape" || s.id === "melvorF:Max_Skillcape";
  const alreadyHasBypass =
    passive.hasSlayerBypass ||
    mods.hasSlayerBypass ||
    Object.values(slots).some(hasSlayerBypassItem);
  // A defensive swap cannot borrow a shield's resistance while retaining a two-handed weapon.
  const makeRoomForShield = (): boolean => {
    if (!slots["melvorD:Weapon"]?.is2H) return true;
    let oneHand: CombatEquipmentItemSnapshot | undefined;
    for (const weapon of weapons) {
      if (weapon.is2H || (weapon.ammoTypeRequired !== undefined &&
        !quivers.some((q) => q.ammoType === weapon.ammoTypeRequired))) continue;
      if (!oneHand || scoreItem(weapon) > scoreItem(oneHand)) oneHand = weapon;
    }
    if (!oneHand) return false;
    slots["melvorD:Weapon"] = oneHand;
    const ammo = bestMatchingQuiver(oneHand.ammoTypeRequired);
    if (ammo) slots["melvorD:Quiver"] = ammo;
    else delete slots["melvorD:Quiver"];
    return true;
  };
  const equipSlayerBypass = (item: CombatEquipmentItemSnapshot): void => {
    const targetSlot = item.validSlots[0];
    if (!targetSlot || (targetSlot === "melvorD:Shield" && !makeRoomForShield())) return;
    slots[targetSlot] = effectiveGear(item, style);
    if (item.is2H) delete slots["melvorD:Shield"];
  };
  if (requiredSlayerItemId && !alreadyHasBypass) {
    const slayerItem = catalog.equipment[requiredSlayerItemId];
    if (
      slayerItem &&
      (progressionMode === "milestone" || idx.ownedSet.has(requiredSlayerItemId)) &&
      (!ownedSupplies || meetsEquipmentRequirements(slayerItem, snapshot, effLevels, progressionMode))
    ) {
      equipSlayerBypass(slayerItem);
    } else if (ownedSupplies) {
      const bypassItem = Object.values(catalog.equipment)
        .filter(
          (it) =>
            idx.ownedSet.has(it.id) &&
            /^(melvorD|melvorF):/.test(it.id) &&
            hasSlayerBypassItem(it) &&
            meetsEquipmentRequirements(it, snapshot, effLevels, progressionMode)
        )
        .sort((a, b) => scoreItem(b) - scoreItem(a))[0];
      if (bypassItem) equipSlayerBypass(bypassItem);
    }
  }

  // Enforce best Dragonbreath shield dynamically when requested and available.
  if (preferDragonbreathShield) {
    const dragonShield = shields
      .filter((s) => s.dragonBreathReductionPct > 0 && meetsEquipmentRequirements(s, snapshot, effLevels, progressionMode))
      .sort((a, b) => b.dragonBreathReductionPct - a.dragonBreathReductionPct || b.damageReductionPct - a.damageReductionPct)[0];
    if (dragonShield && (!slots["melvorD:Weapon"]?.is2H || (preferDefense && makeRoomForShield()))) {
      slots["melvorD:Shield"] = dragonShield;
    }
  }

  const prayers = ownedSupplies && !ownedSupplies.usePrayer
    ? []
    : selectBestPrayers(
        ownedSupplies ? catalog.prayers.filter((p) => /^(melvorD|melvorF):/.test(p.id)) : catalog.prayers,
        effLevels["melvorD:Prayer"]!,
        style,
        preferDefense
      );
  const eqMagicDmg = Object.values(slots).reduce((s, it) => s + it.magicDamageBonus, 0);
  const baseSpells = ownedSupplies
    ? catalog.spells.filter((s) => /^(melvorD|melvorF):/.test(s.id))
    : catalog.spells;
  const spell =
    style === "magic"
      ? (ownedSupplies?.spellPolicy === "basic"
          ? selectBestSpell(baseSpells, effLevels["melvorD:Magic"]!, progressionMode, snapshot, slots, eqMagicDmg, true)
          : undefined) ??
        selectBestSpell(baseSpells, effLevels["melvorD:Magic"]!, progressionMode, snapshot, slots, eqMagicDmg)
      : undefined;

  const result = assembleLoadoutStats({
    snapshot,
    style,
    meleeSubStyle,
    progressionMode,
    effLevels,
    slots,
    prayers,
    spell,
    mods,
    passive,
    preferDefense,
    ownedSupplies,
  });
  snapCache.set(cacheKey, result);
  return result;
}

function assembleLoadoutStats(params: {
  snapshot: CompletionSnapshot;
  style: CombatStyle;
  meleeSubStyle: MeleeSubStyle;
  progressionMode: LoadoutProgressionMode;
  effLevels: Record<string, number>;
  slots: Record<string, CombatEquipmentItemSnapshot>;
  prayers: CombatPrayerSnapshot[];
  spell: CombatSpellSnapshot | undefined;
  mods: SimModifiers;
  passive: PassiveCombatModifiers;
  preferDefense?: boolean;
  ownedSupplies?: OwnedCombatSupplies;
}): VirtualCombatLoadout {
  const { snapshot, style, meleeSubStyle, progressionMode, effLevels, slots, prayers, spell, mods, passive, preferDefense = false, ownedSupplies } = params;
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;
  const equippedList = Object.values(slots);
  const equippedIds = new Set(equippedList.map((s) => s.id));
  const flatMeleeStr = mods.flatMeleeStrengthBonus ?? 0;
  const flatRangedStr = mods.flatRangedStrengthBonus ?? 0;
  const flatMagicDmg = mods.flatMagicDamageBonus ?? 0;
  const alreadyHasBypass =
    passive.hasSlayerBypass ||
    mods.hasSlayerBypass ||
    equippedList.some((s) => s.bypassSlayerItems || s.id === "melvorF:Slayer_Skillcape" || s.id === "melvorF:Max_Skillcape");

  // Active ItemSynergy bonuses when all required items are equipped.
  let synDrPct = 0;
  let synDmgPct = 0;
  let synAccPct = 0;
  for (const syn of snapshot.combatCatalog?.itemSynergies ?? []) {
    if (syn.itemIds.every((id) => equippedIds.has(id))) {
      for (const m of syn.modifiers) {
        if (m.modifierId === "melvorD:flatResistance") synDrPct += m.value;
        else if (m.modifierId === "melvorD:damageDealtToAllMonsters" || m.modifierId === "melvorD:maxHit") synDmgPct += m.value;
        else if (m.modifierId === "melvorD:accuracyRating") synAccPct += m.value;
      }
    }
  }

  // Combat Potions (Damage Reduction IV for defensive fights, Diamond Luck for offensive/high-tier fights)
  // and Combat Summoning (Yak for DR when defensive, Minotaur/Centaur/Witch for style DPS + familiar attack).
  let drPotionPct = 0;
  let diamondLuckActive = false;
  let potionChargesPerHour = 0;
  // Set by whichever potion branch is taken; the per-hour charge rate derives from the attack interval below.
  let potionChargeActive = false;
  const herbLvl = snapshot.skills["melvorD:Herblore"]?.level ?? 1;
  const hasDrPotOwned =
    (snapshot.items["melvorF:Damage_Reduction_Potion_IV"]?.bankQty ?? 0) > 0 ||
    (snapshot.items["melvorF:Damage_Reduction_Potion_III"]?.bankQty ?? 0) > 0;
  const hasDlPotOwned =
    (snapshot.items["melvorF:Diamond_Luck_Potion_IV"]?.bankQty ?? 0) > 0 ||
    (snapshot.items["melvorF:Diamond_Luck_Potion_III"]?.bankQty ?? 0) > 0;
  const maxEffCombat = Math.max(
    effLevels["melvorD:Attack"] ?? 1,
    effLevels["melvorD:Strength"] ?? 1,
    effLevels["melvorD:Ranged"] ?? 1,
    effLevels["melvorD:Magic"] ?? 1
  );
  if (ownedSupplies) {
    drPotionPct = ownedSupplies.potion?.resistancePct ?? 0;
    diamondLuckActive = ownedSupplies.potion?.diamondLuck ?? false;
    potionChargeActive = ownedSupplies.potion !== undefined;
  } else if (preferDefense && (hasDrPotOwned || (progressionMode === "milestone" && (herbLvl >= 58 || maxEffCombat >= 85)))) {
    drPotionPct = hasDrPotOwned && (snapshot.items["melvorF:Damage_Reduction_Potion_IV"]?.bankQty ?? 0) === 0 ? 8 : 10;
    potionChargeActive = true;
  } else if (!preferDefense && maxEffCombat >= 75 && (hasDlPotOwned || (progressionMode === "milestone" && herbLvl >= 72))) {
    diamondLuckActive = true;
    potionChargeActive = true;
  }

  let summonDrPct = 0;
  let summonAccPct = 0;
  let summonMaxPct = 0;
  let summonDps = 0;
  let summonTabletsPerHour = 0;
  const summLvl = snapshot.skills["melvorD:Summoning"]?.level ?? 1;
  const canUseSummoning =
    summLvl >= 25 &&
    (progressionMode === "milestone" || Object.values(snapshot.summoningMarkCounts).some((c) => c >= 1));
  if (ownedSupplies) {
    const familiar = ownedSupplies.familiar;
    if (familiar) {
      summonDrPct = familiar.resistancePct ?? 0;
      summonAccPct = familiar.accuracyPct ?? 0;
      summonMaxPct = familiar.maxHitPct ?? 0;
      summonDps = ((familiar.maxHit * numberMultiplier + 1) / 2) / 3;
      summonTabletsPerHour = 1_200;
    }
  } else if (canUseSummoning && maxEffCombat >= 65) {
    if (preferDefense && (summLvl >= 80 || (snapshot.summoningMarkCounts["melvorF:Yak"] ?? 0) >= 1)) {
      summonDrPct = 1; // Base Yak +1% DR (plus Yak+Minotaur/Centaur/Witch +2% DR synergy = +3% DR total)
      if (summLvl >= 80) summonDrPct += 2;
      summonDps = 25;
      summonTabletsPerHour = 1200;
    } else if (style === "melee" && (summLvl >= 25 || (snapshot.summoningMarkCounts["melvorF:Minotaur"] ?? 0) >= 1)) {
      summonAccPct = 3;
      summonMaxPct = 3;
      summonDps = 35;
      summonTabletsPerHour = 1200;
    } else if (style === "ranged" && (summLvl >= 35 || (snapshot.summoningMarkCounts["melvorF:Centaur"] ?? 0) >= 1)) {
      summonAccPct = 3;
      summonMaxPct = 3;
      summonDps = 35;
      summonTabletsPerHour = 1200;
    } else if (style === "magic" && (summLvl >= 45 || (snapshot.summoningMarkCounts["melvorF:Witch"] ?? 0) >= 1)) {
      summonAccPct = 3;
      summonMaxPct = 3;
      summonDps = 35;
      summonTabletsPerHour = 1200;
    }
  }

  // Magic Curses & Auroras (when Magic & level >= spell req).
  // Live curses all debuff the MONSTER: Anguish raises damage it takes, Decay/Torment/Petrified lower its
  // evasion, Blinding/Madness lower its accuracy. Any modelled effect makes a curse usable; ranking keeps
  // damage-taken primary and prefers the stronger accuracy/evasion debuff on ties.
  let curseDamageTakenPct = 0;
  let curseEvasionReductionPct = 0;
  let curseAccuracyReductionPct = 0;
  let auroraDmgPct = 0;
  let auroraAccPct = 0;
  const extraSpellRunes: Array<{ itemId: string; quantity: number }> = [];
  let auxiliarySpellsActive = false;
  if (style === "magic" && ownedSupplies?.spellPolicy !== "basic") {
    const magLvlCur = effLevels["melvorD:Magic"]!;
    const bestCurse = (snapshot.combatCatalog?.curses ?? [])
      .filter((c) => (!ownedSupplies || (/^(melvorD|melvorF):/.test(c.id) && c.runesPerCast.length > 0)) &&
        c.level <= magLvlCur && (c.damageTakenPct > 0 || c.evasionReductionPct > 0 || c.accuracyReductionPct > 0))
      .sort(
        (a, b) =>
          b.damageTakenPct - a.damageTakenPct ||
          b.evasionReductionPct + b.accuracyReductionPct - (a.evasionReductionPct + a.accuracyReductionPct)
      )[0];
    if (bestCurse && maxEffCombat >= 75) {
      auxiliarySpellsActive = true;
      curseDamageTakenPct = bestCurse.damageTakenPct;
      curseEvasionReductionPct = bestCurse.evasionReductionPct ?? 0;
      curseAccuracyReductionPct = bestCurse.accuracyReductionPct ?? 0;
      for (const r of bestCurse.runesPerCast) extraSpellRunes.push(r);
    }
    const bestAurora = (snapshot.combatCatalog?.auroras ?? [])
      .filter((a) => (!ownedSupplies || (/^(melvorD|melvorF):/.test(a.id) && a.runesPerCast.length > 0)) && a.level <= magLvlCur)
      .sort((a, b) => b.level - a.level)[0];
    if (bestAurora && maxEffCombat >= 75) {
      for (const m of bestAurora.modifiers) {
        if (m.modifierId === "melvorD:damageDealtToAllMonsters" || m.modifierId === "melvorD:maxHit" || m.modifierId === "melvorD:magicMaxHit") {
          auroraDmgPct += m.value;
        } else if (m.modifierId === "melvorD:accuracyRating" || m.modifierId === "melvorD:magicAccuracyRating") {
          auroraAccPct += m.value;
        }
      }
      if (auroraDmgPct > 0 || auroraAccPct > 0) {
        auxiliarySpellsActive = true;
        for (const r of bestAurora.runesPerCast) extraSpellRunes.push(r);
      }
    }
  }

  const sumEq = (pick: (s: CombatEquipmentItemSnapshot) => number): number => {
    let t = 0;
    for (const s of equippedList) t += pick(s);
    return t;
  };
  const sumPray = (pick: (p: CombatPrayerSnapshot) => number): number => {
    let t = 0;
    for (const p of prayers) t += pick(p);
    return t;
  };

  // Attack interval calculation matching Character.computeAttackInterval + Player.modifyAttackInterval.
  // Ranged uses Rapid stance (-400ms); `halveSkillInterval` does NOT affect combat attack speed.
  const weaponSpeed =
    slots["melvorD:Weapon"]?.attackSpeedMs ??
    (slots["melvorD:Quiver"]?.attackType === "ranged" ? slots["melvorD:Quiver"].attackSpeedMs : 4000);
  const rapidFlatMs = style === "ranged" ? -400 : 0;
  const intervalPct = passive.attackIntervalPct + (mods.attackIntervalPct ?? 0) + sumEq((s) => s.attackIntervalPct);
  const intervalFlat =
    passive.flatAttackIntervalMs + sumEq((s) => s.flatAttackIntervalMs) + mods.flatAttackIntervalMs + rapidFlatMs;
  const attackSpeedMs = roundToTick(weaponSpeed * (1 + intervalPct / 100) + intervalFlat);
  if (potionChargeActive) potionChargesPerHour = 3_600_000 / attackSpeedMs;

  // Accuracy calculation matching Character.calculateStandardStat + Player.getAccuracyValues.
  // Stab/Slash/Block each add six hidden levels to their trained skill.
  const attackBonus =
    style === "melee"
      ? meleeSubStyle === "Attack"
        ? sumEq((s) => s.stabAttackBonus)
        : meleeSubStyle === "Defence"
          ? sumEq((s) => s.blockAttackBonus)
          : sumEq((s) => s.slashAttackBonus)
      : style === "ranged"
        ? sumEq((s) => s.rangedAttackBonus)
        : sumEq((s) => s.magicAttackBonus);
  const meleeAccStyleBonus = style === "melee" && meleeSubStyle === "Attack" ? 6 : 0;
  const meleeStrStyleBonus = style === "melee" && meleeSubStyle === "Strength" ? 6 : 0;
  const meleeDefStyleBonus = style === "melee" && meleeSubStyle === "Defence" ? 6 : 0;
  const magicStyleLevel = effLevels["melvorD:Magic"]! + (style === "magic" ? 6 : 0);
  const effAccLevel =
    style === "melee"
      ? effLevels["melvorD:Attack"]! + meleeAccStyleBonus
      : style === "ranged"
        ? effLevels["melvorD:Ranged"]!
        : magicStyleLevel;
  let rawAccuracy = calcStdStat(effAccLevel, attackBonus);
  const accPct =
    passive.accuracyPct +
    mods.combatAccuracyPct +
    synAccPct +
    summonAccPct +
    auroraAccPct +
    sumEq((s) => s.accuracyRatingPct) +
    sumPray((p) => p.accuracyPct) +
    (style === "melee"
      ? passive.meleeAccuracyPct + mods.meleeAccuracyPct + sumEq((s) => s.meleeAccuracyPct) + sumPray((p) => p.meleeAccuracyPct)
      : style === "ranged"
        ? passive.rangedAccuracyPct + mods.rangedAccuracyPct + sumEq((s) => s.rangedAccuracyPct) + sumPray((p) => p.rangedAccuracyPct)
        : passive.magicAccuracyPct + mods.magicAccuracyPct + sumEq((s) => s.magicAccuracyPct) + sumPray((p) => p.magicAccuracyPct));
  rawAccuracy = Math.max(100, Math.floor(rawAccuracy * Math.max(0.1, 1 + accPct / 100)));

  // Max Hit calculation matching Character.computeMeleeMaxHit / Ranged / Magic + modifyMaxHit.
  let baseMaxHit: number;
  if (style === "melee") {
    baseMaxHit = calcStdMaxHit(effLevels["melvorD:Strength"]! + meleeStrStyleBonus, sumEq((s) => s.meleeStrengthBonus) + flatMeleeStr, numberMultiplier);
  } else if (style === "ranged") {
    baseMaxHit = calcStdMaxHit(effLevels["melvorD:Ranged"]!, sumEq((s) => s.rangedStrengthBonus) + flatRangedStr, numberMultiplier);
  } else {
    const spMax = spell?.maxHit ?? 2;
    const allowSpellMods = spell?.allowDamageModifiers ?? true;
    const magDmgBonus = sumEq((s) => s.magicDamageBonus) + flatMagicDmg;
    baseMaxHit = allowSpellMods
      ? Math.max(
          10,
          Math.floor(
            numberMultiplier *
              spMax *
              (1 + magDmgBonus / 100) *
              (1 + (magicStyleLevel + 1) / 200)
          )
        )
      : Math.max(10, Math.round(numberMultiplier * spMax));
  }
  const styleMaxPct =
    style === "melee"
      ? passive.meleeMaxHitPct + mods.meleeMaxHitPct + sumEq((s) => s.meleeMaxHitPct) + sumPray((p) => p.meleeMaxHitPct)
      : style === "ranged"
        ? passive.rangedMaxHitPct + mods.rangedMaxHitPct + sumEq((s) => s.rangedMaxHitPct) + sumPray((p) => p.rangedMaxHitPct)
        : passive.magicMaxHitPct + mods.magicMaxHitPct + sumEq((s) => s.magicMaxHitPct) + sumPray((p) => p.magicMaxHitPct);
  const totalMaxPct = sumEq((s) => s.maxHitPct) + styleMaxPct + summonMaxPct + auroraDmgPct;
  const damageDealtPct =
    passive.damageDealtPct + mods.combatDpsBoostPct + synDmgPct + sumPray((p) => p.damageDealtPct ?? 0);
  const flatMax = style === "magic" ? numberMultiplier * sumEq((s) => s.flatMagicMaxHit) : 0;
  const maxHit = Math.max(10, Math.floor(baseMaxHit * Math.max(0.1, 1 + totalMaxPct / 100) + flatMax));

  const minFromMaxPct =
    passive.minHitFromMaxPct +
    mods.combatMinHitFromMaxPct +
    sumEq((s) => s.minHitFromMaxPct) +
    sumPray((p) => p.minHitFromMaxPct);
  const flatMin = numberMultiplier * (passive.flatMinHit + sumEq((s) => s.flatMinHit));
  const minHit = Math.min(maxHit, Math.max(1, Math.floor((maxHit * minFromMaxPct) / 100) + flatMin + 1));

  // Defence / Evasion / DR% (including equipment evasion % modifiers).
  const defLvl = effLevels["melvorD:Defence"]! + meleeDefStyleBonus;
  const magLvl = magicStyleLevel;
  const evMult = (pct: number): number => Math.max(0.2, 1 + pct / 100);
  const baseEvPct = passive.evasionPct + sumEq((s) => s.evasionPct ?? 0) + sumPray((p) => p.evasionPct);
  const evasionMelee = Math.floor(
    calcStdStat(defLvl, sumEq((s) => s.meleeDefenceBonus)) *
      evMult(baseEvPct + passive.meleeEvasionPct + sumEq((s) => s.meleeEvasionPct ?? 0) + sumPray((p) => p.meleeEvasionPct))
  );
  const evasionRanged = Math.floor(
    calcStdStat(defLvl, sumEq((s) => s.rangedDefenceBonus)) *
      evMult(baseEvPct + passive.rangedEvasionPct + sumEq((s) => s.rangedEvasionPct ?? 0) + sumPray((p) => p.rangedEvasionPct))
  );
  const evasionMagic = Math.floor(
    calcStdStat(Math.floor(defLvl * 0.3 + magLvl * 0.7), sumEq((s) => s.magicDefenceBonus)) *
      evMult(baseEvPct + passive.magicEvasionPct + sumEq((s) => s.magicEvasionPct ?? 0) + sumPray((p) => p.magicEvasionPct))
  );

  // Keep penalties signed until the fight adds matchup bonuses and applies the triangle and cap.
  const drPct =
    passive.damageReductionPct +
    (mods.damageReductionPct ?? 0) +
    synDrPct +
    drPotionPct +
    summonDrPct +
    sumEq((s) => s.damageReductionPct) +
    sumPray((p) => p.damageReductionPct);
  const protectPrayer = prayers.find((p) => p.protectFromStyle !== undefined);
  const maxHitpointsPct =
    (passive.maxHitpointsPct ?? 0) + sumEq((s) => s.maxHitpointsPct ?? 0) + sumPray((p) => p.maxHitpointsPct ?? 0);
  const flatMaxHitpoints = (passive.flatMaxHitpoints ?? 0) + sumEq((s) => s.flatMaxHitpoints ?? 0);
  const damageDealtToBossesPct =
    (passive.damageDealtToBossesPct ?? 0) + sumEq((s) => s.damageDealtToBossesPct ?? 0);

  const doubleRuneProvision =
    mods.magicDoubleRuneProvision || equippedList.some((s) => s.doubleRuneProvision);
  const providedRuneQty = new Map<string, number>();
  const infiniteProvidedRunes = new Set<string>();
  for (const s of equippedList) {
    if (s.providedRuneQuantities && s.providedRuneQuantities.length > 0) {
      const mult = doubleRuneProvision ? 2 : 1;
      for (const r of s.providedRuneQuantities) {
        providedRuneQty.set(r.itemId, (providedRuneQty.get(r.itemId) ?? 0) + r.quantity * mult);
      }
    } else {
      for (const r of s.providedRunes) infiniteProvidedRunes.add(r);
    }
  }
  const runesPerCast: Array<{ itemId: string; quantity: number }> = [];
  for (const r of [...(spell?.runesPerCast ?? []), ...extraSpellRunes]) {
    if (infiniteProvidedRunes.has(r.itemId)) continue;
    const rem = Math.max(0, r.quantity - (providedRuneQty.get(r.itemId) ?? 0));
    if (rem > 0) runesPerCast.push({ itemId: r.itemId, quantity: rem });
  }
  const usesAmmo =
    style === "ranged" &&
    (slots["melvorD:Weapon"]?.ammoTypeRequired !== undefined || slots["melvorD:Quiver"]?.attackType === "ranged");

  return {
    style,
    meleeSubStyle: style === "melee" ? meleeSubStyle : undefined,
    progressionMode,
    slots,
    spell,
    prayers,
    attackSpeedMs,
    accuracy: rawAccuracy,
    minHit,
    maxHit,
    damageReductionPct: drPct,
    dragonBreathReductionPct: Math.min(100, sumEq((s) => s.dragonBreathReductionPct)),
    evasionMelee,
    evasionRanged,
    evasionMagic,
    specialDamageMultiplier: Math.max(1, slots["melvorD:Weapon"]?.specialDamageMultiplier ?? 1),
    slayerAreaNegation: passive.slayerAreaNegation + (mods.slayerAreaNegationFlat ?? 0) + sumEq((s) => s.slayerAreaNegation),
    hasSlayerBypass: alreadyHasBypass,
    damageToSlayerTasksPct: sumEq((s) => s.damageToSlayerTasksPct) + (mods.damageDealtToSlayerTasksPct ?? 0),
    damageToMonstersInAreaPct: passive.slayerAreaDamagePct + mods.slayerAreaDamagePct + sumEq((s) => s.damageToMonstersInAreaPct),
    lifestealPct: passive.lifestealPct + (mods.lifestealPct ?? 0) + sumEq((s) => s.lifestealPct),
    prayerPointsPerPlayer: Math.max(
      0,
      (sumPray((p) => p.pointsPerPlayer) + (prayers.length > 0 ? (mods.flatPrayerCost ?? 0) : 0)) *
        Math.max(0, 1 + (mods.prayerPointCostPct ?? 0) / 100)
    ),
    prayerPointsPerPlayerBase: sumPray((p) => p.pointsPerPlayer),
    prayerPointsPerEnemy: Math.max(
      0,
      (sumPray((p) => p.pointsPerEnemy) + (prayers.length > 0 ? (mods.flatPrayerCost ?? 0) : 0)) *
        Math.max(0, 1 + (mods.prayerPointCostPct ?? 0) / 100)
    ),
    prayerPointsPerRegen: Math.max(
      0,
      (sumPray((p) => p.pointsPerRegen) + (prayers.length > 0 ? (mods.flatPrayerCost ?? 0) : 0)) *
        Math.max(0, 1 + (mods.prayerPointCostPct ?? 0) / 100)
    ),
    prayerPointPreservationPct:
      passive.prayerPointPreservationPct + mods.prayerPointPreservationPct + sumEq((s) => s.prayerPointPreservationPct),
    runesPerCast,
    runePreservationPct: passive.runePreservationPct + (mods.runePreservationPct ?? 0) + sumEq((s) => s.runePreservationPct),
    doubleRuneProvision,
    rangedLevel: effLevels["melvorD:Ranged"]!,
    damageDealtPct,
    damageDealtToBossesPct,
    ...(protectPrayer ? { protectFromStyle: protectPrayer.protectFromStyle, protectChancePct: protectPrayer.protectChancePct } : {}),
    maxHitpointsPct,
    flatMaxHitpoints,
    diamondLuckActive: diamondLuckActive || Boolean(mods.diamondLuckActive),
    curseDamageTakenPct,
    curseEvasionReductionPct,
    curseAccuracyReductionPct,
    summonDps,
    ammoPreservationPct: passive.ammoPreservationPct + (mods.ammoPreservationPct ?? 0) + sumEq((s) => s.ammoPreservationPct),
    usesAmmo,
    potionChargesPerHour,
    summonTabletsPerHour,
    ownedSupplies,
    auxiliarySpellsActive,
  };
}

interface WornEffects {
  wornIds: string[];
  style: CombatStyle;
  onSlayerTask: boolean;
  wornStunsAndSlows: Array<{ id: string; effect: StunOrSlow }>;
  enemyEvasionPct: number;
  enemyDrPct: number;
  enemyAccuracyPct: number;
  stackAccuracyPct: number;
  stackMaxHitPct: number;
  stackEvasionPct: number;
  stackBurnPct: number;
  noGearPoison: number;
  noGearBurn: number;
  elementalChance: number;
  bleedIgnore: number;
  shellRingChance: number;
  gearBleedLifesteal: number;
  shellSet: boolean;
  burnIgnore: number;
  poisonIgnore: number;
  frostburnIgnore: number;
  poisonWhenHit: number;
}

/** Only the ordered item IDs, potion, style and task flag feed these static effect tables. */
function resolveWornEffects(
  gear: readonly CombatEquipmentItemSnapshot[],
  potionId: string,
  style: CombatStyle,
  onSlayerTask: boolean
): WornEffects {
  const wornIds = gear.map((item) => item.id);
  wornIds.push(potionId);
  const wornStunsAndSlows = wornIds.flatMap((id) =>
    entriesOf(PLAYER_STUNS_AND_SLOWS[id])
      .filter((e) => !(e.meleeOnly && style !== "melee") && !(e.magicOnly && style !== "magic"))
      .map((effect) => ({ id, effect }))
  );
  let enemyEvasionPct = 0;
  let enemyDrPct = 0;
  let enemyAccuracyPct = 0;
  let stackAccuracyPct = 0;
  let stackMaxHitPct = 0;
  let stackEvasionPct = 0;
  let stackBurnPct = 0;
  let elementalPct = 0;
  let elementalBurnPct = 0;
  for (const id of wornIds) {
    const effect = GEAR_EFFECTS[id];
    if (effect && (!effect.onTaskOnly || onSlayerTask)) {
      enemyEvasionPct += effect.enemyEvasionPct?.[style] ?? 0;
      enemyDrPct += effect.enemyDrPct ?? 0;
      enemyAccuracyPct += effect.enemyAccuracyPct ?? 0;
    }
    // Enhancements build one stack per landed hit; use half the cap of five.
    const stacks = effect?.stackPerHit;
    if (stacks) {
      stackAccuracyPct += 2.5 * (stacks.accuracyPct ?? 0);
      stackMaxHitPct += 2.5 * (stacks.maxHitPct ?? 0);
      stackEvasionPct += 2.5 * (stacks.evasionPct ?? 0);
      stackBurnPct += 2.5 * (stacks.burnPerAttackPct ?? 0);
    }
    if (style === "magic") {
      const chance = MAGIC_ELEMENTAL_GEAR[id] ?? 0;
      elementalPct += chance;
      // The ring is already in DOT_GEAR, so only add the shield to Burn.
      if (DOT_GEAR[id]?.burnPerMagicHit === undefined) elementalBurnPct += chance;
    }
  }

  const potionDot = DOT_GEAR[potionId];
  const gearDot = (pick: (effect: NonNullable<typeof potionDot>) => number | undefined): number => {
    let total = potionDot ? pick(potionDot) ?? 0 : 0;
    for (const item of gear) {
      const effect = DOT_GEAR[item.id];
      if (effect) total += pick(effect) ?? 0;
    }
    return total / 100;
  };
  const physicalPoison = style === "magic" ? 0 : gearDot((g) => g.poisonPerPhysicalHit);
  const noGearPoison = (1 - gearDot((g) => g.poisonPerNormalHit)) * (1 - physicalPoison);
  const noGearBurn = 1 - ((style === "magic" ? gearDot((g) => g.burnPerMagicHit) : 0) + elementalBurnPct / 300);
  let bleedIgnore = 0;
  let shellRingChance = 0;
  let gearBleedLifesteal = 0;
  for (const item of gear) {
    const effect = BLEED_GEAR[item.id];
    if (!effect) continue;
    bleedIgnore += (effect.ignoreChancePct ?? 0) / 100;
    shellRingChance += (effect.reflectChancePct ?? 0) / 100;
    gearBleedLifesteal += effect.lifestealPct ?? 0;
  }
  return {
    wornIds, style, onSlayerTask, wornStunsAndSlows,
    enemyEvasionPct, enemyDrPct, enemyAccuracyPct,
    stackAccuracyPct, stackMaxHitPct, stackEvasionPct, stackBurnPct,
    noGearPoison, noGearBurn, elementalChance: elementalPct / 300,
    bleedIgnore, shellRingChance, gearBleedLifesteal,
    shellSet: shellRingChance > 0 && gear.some((it) => it.id === "melvorF:Spiked_Shell_Gloves"),
    burnIgnore: Math.min(1, gearDot((g) => g.burnIgnore)),
    poisonIgnore: Math.min(1, gearDot((g) => g.poisonIgnore)),
    frostburnIgnore: Math.min(1, gearDot((g) => g.frostburnIgnore)),
    poisonWhenHit: gearDot((g) => g.poisonWhenHit),
  };
}

const wornEffectsByLoadout = new WeakMap<VirtualCombatLoadout, WornEffects>();

/** Recheck mutable slots and the active potion; never cache target-dependent effects or attack specs. */
function wornEffects(
  loadout: VirtualCombatLoadout,
  gear: readonly CombatEquipmentItemSnapshot[],
  potionId: string,
  onSlayerTask: boolean
) {
  const cached = wornEffectsByLoadout.get(loadout);
  if (cached && cached.style === loadout.style && cached.onSlayerTask === onSlayerTask &&
      cached.wornIds.length === gear.length + 1 && cached.wornIds[gear.length] === potionId &&
      gear.every((item, index) => cached.wornIds[index] === item.id)) return cached;
  const effects = resolveWornEffects(gear, potionId, loadout.style, onSlayerTask);
  wornEffectsByLoadout.set(loadout, effects);
  return effects;
}

/**
 * Analytical fight evaluator for a monster using a resolved virtual loadout.
 */
export function evaluateDetailedMonsterFight(params: {
  snapshot: CompletionSnapshot;
  monster: MonsterSnapshot;
  loadout: VirtualCombatLoadout;
  mods: SimModifiers;
  /** Unmodified level-derived HP in displayed units, before passive and loadout modifiers. */
  maxHpOverride?: number;
  allowManualClears?: boolean;
  onSlayerTask?: boolean;
  /** Additional PostFirstAttack Affliction chance per selected monster attack sequence. */
  additionalAfflictionChance?: number;
}): DetailedMonsterFightResult {
  const {
    snapshot, monster, loadout, mods, maxHpOverride, onSlayerTask = false,
    additionalAfflictionChance = 0,
  } = params;
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;
  const baseMaxHp = maxHpOverride ?? snapshot.combat.baseMaxHitpoints ?? snapshot.combat.maxHitpoints;
  const flatHp = loadout.flatMaxHitpoints ?? 0;
  const hpPct = loadout.maxHitpointsPct ?? 0;
  const maxHp = playerMaxHitpoints(baseMaxHp, flatHp, hpPct, numberMultiplier);
  // Live values include the active set's ring; virtual Ring and Passive slots replace it.
  const gear = Object.values(loadout.slots);
  const virtualWastefulRing = gear.some((item) => item.id === "melvorF:Wasteful_Ring");
  const wastefulRingDelta = Number(virtualWastefulRing) - Number(snapshot.combat.activeWastefulRing ?? false);
  const autoEatPct = Math.max(0, snapshot.combat.autoEatThresholdPct + mods.autoEatBonusPct + 5 * wastefulRingDelta);
  const autoEatEfficiencyPct = snapshot.combat.autoEatEfficiencyPct - 25 * wastefulRingDelta;
  const area = monster.slayerAreaEffect;
  const neg = loadout.slayerAreaNegation;

  // Apply Slayer Area effects mitigated by flatSlayerAreaEffectNegation.
  const mitigate = (val: number): number => {
    if (val === 0) return 0;
    const sign = val < 0 ? -1 : 1;
    const mag = Math.max(0, Math.abs(val) - neg);
    return sign * mag;
  };
  const areaAccMult = area ? Math.max(0.25, 1 + mitigate(area.accuracyPct) / 100) : 1;
  const areaIntMult = area ? Math.max(0.5, 1 + mitigate(area.attackIntervalPct) / 100) : 1;
  const areaAutoEatEffPct = area ? mitigate(area.autoEatEfficiencyPct) : 0;
  const areaPrayCostPct = area ? Math.max(0, mitigate(area.prayerCostPct)) : 0;

  let effPlayerAcc = loadout.accuracy * areaAccMult;
  let stormsnapMaxHitScale = 1;
  if (loadout.style === "ranged" && loadout.slots["melvorD:Weapon"]?.id === "melvorF:Stormsnap") {
    const targetMagic = monster.magicLevel ?? Math.max(1, Math.round(monster.combatLevel * 0.6));
    effPlayerAcc += Math.floor(124 * (1 + (targetMagic * 6) / 5500));
    const stormsnapStrBonus = Math.floor(129 + (1 + (targetMagic * 6) / 33));
    const rangedLvl = loadout.rangedLevel ?? snapshot.skills["melvorD:Ranged"]?.level ?? 99;
    let baseRangedStr = mods.flatRangedStrengthBonus ?? 0;
    for (const s of gear) baseRangedStr += s.rangedStrengthBonus;
    stormsnapMaxHitScale =
      calcStdMaxHit(rangedLvl, baseRangedStr + stormsnapStrBonus, numberMultiplier) /
      Math.max(1, calcStdMaxHit(rangedLvl, baseRangedStr, numberMultiplier));
  }

  // --- Status effects -------------------------------------------------------------------------------
  // Each effect is averaged over the share of the fight it is active. A non-stacking effect lasts `turns`
  // turns of the one it lands on, then waits for the next application: uptime = d / (d + 1 / rate). Rates use
  // the fight's values before status effects, and the multipliers are applied once afterwards.
  const shortId = (id: string | undefined): string => id?.slice(id.lastIndexOf(":") + 1) ?? "";
  // Ancient Magicks spells with a special replace normal weapon attacks.
  const activePlayerSpecs: SpecialAttackSpec[] = [];
  if (loadout.style === "magic" && loadout.spell?.specialAttack) {
    activePlayerSpecs.push(loadout.spell.specialAttack);
  } else {
    for (const slot of gear) {
      if (!slot.specialAttacks) continue;
      for (const spec of slot.specialAttacks) {
        if (playerAttackMatchesStyle(spec, loadout.style)) activePlayerSpecs.push(spec);
      }
    }
  }
  const playerChanceTotal = activePlayerSpecs.reduce((sum, spec) => sum + spec.chance, 0);
  const playerChanceScale = Math.max(100, playerChanceTotal);
  const normalPlayerChance = Math.max(0, 1 - playerChanceTotal / 100);
  const playerSpecChance = (spec: SpecialAttackSpec): number => spec.chance / playerChanceScale;
  // The virtual builder's Damage Reduction or Diamond Luck potion replaces the saved potion.
  const potion = loadout.potionChargesPerHour ? undefined : snapshot.activePotions?.["melvorD:Combat"];
  const potionId = loadout.ownedSupplies
    ? loadout.ownedSupplies.potion?.itemId ?? ""
    : potion && potion.charges > 0 ? potion.itemId : "";
  const worn = wornEffects(loadout, gear, potionId, onSlayerTask);
  const { wornStunsAndSlows, noGearPoison, noGearBurn } = worn;
  const styleEvasion = (e: AppliedEffect, style: CombatStyle): number | undefined =>
    style === "melee" ? e.meleeEvasionPct : style === "ranged" ? e.rangedEvasionPct : e.magicEvasionPct;
  // No turn limit (0) means the effect lasts the rest of the fight once it has been applied.
  const effectUptime = (turns: number, turnSec: number, procsPerSec: number): number => {
    if (turns === 0) return procsPerSec > 0 ? 1 : 0;
    const duration = turns * turnSec;
    return duration > 0 && procsPerSec > 0 ? Math.min(1, duration / (duration + 1 / procsPerSec)) : 0;
  };
  const monsterTurnSec = Math.max(0.25, monster.attackIntervalMs / 1000);
  const playerTurnSec = Math.max(0.25, (loadout.attackSpeedMs * areaIntMult) / 1000);
  const mSpecs = monster.specialAttacks;
  // Allocate in catalog percentage points: 1 - 0.7 - 0.3 leaves a phantom normal hit for Malcs.
  let remainingAttackPct = 100;
  let channelSecPerTurn = 0;
  const monsterSpecs = (mSpecs ?? []).flatMap((sp) => {
    const selectedPct = Math.min(remainingAttackPct, sp.chance);
    if (selectedPct <= 0) return [];
    remainingAttackPct -= selectedPct;
    const chance = selectedPct / 100;
    const id = shortId(sp.id);
    const extraSec = Math.max(0, sp.attackCount - 1) * sp.attackIntervalMs / 1000;
    channelSecPerTurn += chance * extraSec;
    return [{ sp, id, chance, extraSec }];
  });
  const normalMonsterChance = remainingAttackPct / 100;
  // Channel effects start before the first hit and end with the last hit, not at the end of the fight.
  const monsterSpecialEffects = monsterSpecs.flatMap(({ id, chance, extraSec }) => {
    const effect = MONSTER_SPECIAL_EFFECTS[id];
    return effect ? [{ effect, chance, channelSec: effect.channel ? extraSec : 0 }] : [];
  });
  const enemyBaseCycleSec = monsterTurnSec + channelSecPerTurn;
  const areaEvPct = area ? mitigate(area.evasionPct) : 0;
  const areaMagEvPct = area && loadout.style !== "magic" ? mitigate(area.magicEvasionIfNotMagicPct) : 0;
  const enemyStyle = monster.attackType;
  const monsterAccuracy = monster.accuracy * Math.max(0, 1 - (loadout.curseAccuracyReductionPct ?? 0) / 100);
  const landedAgainst = (style: CombatStyle, accuracy: number, cantMiss: boolean, evasionMult: number, debuff: number): number => {
    const protection = loadout.protectFromStyle === style ? (loadout.protectChancePct ?? 85) : 0;
    if (protection > 0) return Math.max(0, 1 - protection / 100);
    if (cantMiss) return 1;
    const evasion = style === "melee" ? loadout.evasionMelee : style === "ranged" ? loadout.evasionRanged : loadout.evasionMagic;
    const areaMod = 1 + (areaEvPct + (style === "magic" ? areaMagEvPct : 0)) / 100;
    return computeHitChance(accuracy, evasion * Math.max(0.25, areaMod * evasionMult * Math.max(0.1, 1 + debuff / 100)));
  };
  const monsterLandingChance = (
    accuracy: number,
    cantMiss: boolean,
    evasionMult = 1,
    debuffFor?: (style: CombatStyle) => number
  ): number => {
    const landed = (style: CombatStyle): number => landedAgainst(style, accuracy, cantMiss, evasionMult, debuffFor?.(style) ?? 0);
    return enemyStyle === "random" ? (landed("melee") + landed("ranged") + landed("magic")) / 3 : landed(enemyStyle);
  };
  const baseMonsterHitChance = monsterLandingChance(monsterAccuracy, false);
  const baseUnavoidableHitChance = monsterLandingChance(monsterAccuracy, true);
  // Monster status rates are based on the selected attack before any status effects.
  const monsterAttackRate = (sp: SpecialAttackSpec, chance: number, prehit: boolean): number =>
    (chance * (prehit ? 1 : 1 - (1 - (sp.cantMiss ? baseUnavoidableHitChance : baseMonsterHitChance)) ** sp.attackCount)) /
    enemyBaseCycleSec;
  const monsterAttackEffects = monsterSpecs.flatMap(({ sp, id, chance }) =>
    (MONSTER_ATTACK_EFFECTS[id] ?? []).map((e) => ({
      e,
      rate: monsterAttackRate(sp, chance, e.on === "self" || !!e.prehit),
    }))
  );
  // Normalized monster attack totals for additive fight-long status rates.
  // Units: selected attack sequences and landed first strikes per active combat second.
  const monsterActionRate = 1 / enemyBaseCycleSec;
  const monsterFirstStrikeRate = (
    normalMonsterChance * baseMonsterHitChance +
    monsterSpecs.reduce((sum, { sp, chance }) =>
      sum + chance * (sp.cantMiss ? baseUnavoidableHitChance : baseMonsterHitChance), 0)
  ) / enemyBaseCycleSec;
  // Additive fight-long Affliction rates. `landedFirstStacksPerSec` requires the triggering first
  // strike to land; `anyOutcomeStacksPerSec` allows `PostFirstAttack` to roll on a miss.
  const afflictionRate = {
    landedFirstStacksPerSec: 0,
    anyOutcomeStacksPerSec: 0,
    reachableStacks: 0,
  };
  const addAfflictionRate = (
    landedFirstStacksPerSec: number,
    anyOutcomeStacksPerSec: number,
    reachableStacks: number,
  ): void => {
    if (landedFirstStacksPerSec > 0) afflictionRate.landedFirstStacksPerSec += landedFirstStacksPerSec;
    if (anyOutcomeStacksPerSec > 0) afflictionRate.anyOutcomeStacksPerSec += anyOutcomeStacksPerSec;
    if (reachableStacks > 0) {
      afflictionRate.reachableStacks = Math.min(AFFLICTION.maxStacks, afflictionRate.reachableStacks + reachableStacks);
    }
  };
  // `melvorF:UnknownThreat0` is a one-turn Self effect whose `PostFirstAttack` stat carries a 5%
  // Affliction chance. `melvorF:Afflicted` documents the same field as once per turn, so one roll
  // belongs to each selected sequence, not each of the two strikes.
  for (const { sp, id, chance } of monsterSpecs) {
    if (id !== "UnknownThreat" || chance <= 0) continue;
    const selectedRate = monsterAttackRate(sp, chance, true);
    const firstStrikeLanded = sp.cantMiss ? baseUnavoidableHitChance : baseMonsterHitChance;
    addAfflictionRate(
      selectedRate * firstStrikeLanded * AFFLICTION.unknownThreatChance,
      selectedRate * AFFLICTION.unknownThreatChance,
      AFFLICTION.maxStacks,
    );
  }
  // Additional additive Affliction sources can call addAfflictionRate(...) here.
  const passiveAfflictionChance =
    (MONSTER_PASSIVE_AFFLICTION_CHANCE[monster.id] ?? 0) + Math.max(0, additionalAfflictionChance);
  if (passiveAfflictionChance > 0) {
    addAfflictionRate(
      passiveAfflictionChance * monsterFirstStrikeRate,
      passiveAfflictionChance * monsterActionRate,
      AFFLICTION.maxStacks,
    );
  }
  const channelEvasionPct = monsterSpecialEffects.reduce(
    (sum, { effect, chance, channelSec }) =>
      sum + ((effect.channel?.evasionPct ?? 0) * chance * channelSec) / enemyBaseCycleSec,
    0
  );
  // Weighted sum of what a list of effects changes: stacking ones at their average stacks.
  const weighted = (
    effects: Array<{ e: AppliedEffect; rate: number }>,
    on: "self" | "target",
    turnSec: number,
    pick: (e: AppliedEffect) => number | undefined
  ): number =>
    effects.reduce((sum, { e, rate }) => {
      const value = e.on === on ? pick(e) : undefined;
      if (value === undefined || rate <= 0) return sum;
      return sum + (e.stacks ?? effectUptime(e.turns, e.countsMonsterTurns ? enemyBaseCycleSec : turnSec, rate)) * value;
    }, 0);
  // The monster's own buffs: accuracy, evasion, damage reduction and attack speed, averaged by uptime.
  const monsterSelf = (pick: (e: AppliedEffect) => number | undefined): number =>
    weighted(monsterAttackEffects, "self", monsterTurnSec, pick);
  const monsterIntervalChange = monsterSelf((e) => e.attackIntervalPct);
  const monsterSelfAccuracy = monsterSelf((e) => e.accuracyPct);
  const monsterSelfEvasion = monsterSelf((e) => e.evasionPct) + channelEvasionPct;
  const monsterSelfDr = monsterSelf((e) => e.damageReductionPct);
  const basePlayerTurnRate = 1 / playerTurnSec;
  const ignoresStun = ignoresCombatEffect(monster, "melvorD:StunLike");
  const ignoresSleep = ignoresCombatEffect(monster, "melvorD:Sleep");
  const ignoresSlow = ignoresCombatEffect(monster, "melvorD:Slow");
  const ignoresDebuff = ignoresCombatEffect(monster, "melvorD:Debuff");
  // Combos build one stack per landed hit up to their cap and lose it on a miss; taken at half the cap.
  const combos = activePlayerSpecs.flatMap((spec) => {
    const id = shortId(spec.id);
    const perStack = COMBO_STACK[id];
    const definition = PLAYER_ATTACK_EFFECTS[id]?.[0];
    return perStack && definition ? [{ perStack, avgStacks: (definition.stacks ?? 0) / 2 }] : [];
  });
  const comboAvg = (pick: (perStack: (typeof combos)[number]["perStack"]) => number): number =>
    combos.reduce((sum, c) => sum + c.avgStacks * pick(c.perStack), 0);

  // Curses lower the MONSTER's evasion against the player's style.
  const targetEvasion = Math.max(
    1,
    (loadout.style === "melee"
      ? monster.evasionMelee
      : loadout.style === "ranged"
        ? monster.evasionRanged
        : monster.evasionMagic) *
      Math.max(0, 1 + (worn.enemyEvasionPct - (loadout.curseEvasionReductionPct ?? 0)) / 100)
  );
  // Diamond Luck rolls twice and uses the better outcome, after applying rating modifiers.
  const rollPlayerHit = (accuracy: number, evasion: number): number => {
    const chance = computeHitChance(accuracy, evasion);
    return loadout.diamondLuckActive ? 1 - (1 - chance) ** 2 : chance;
  };
  const baseHitChance = rollPlayerHit(effPlayerAcc, targetEvasion);
  const playerSpecialHitChance = (spec: SpecialAttackSpec, ordinaryChance: number): number => {
    // These Ancient Magicks use the 20k accuracy requirement in GameData/data3 attacks.
    const requiresAccuracy = spec.id === "melvorF:Incinerate" || spec.id === "melvorF:SlicingWinds" || spec.id === "melvorF:Gust";
    return spec.cantMiss && (!requiresAccuracy || effPlayerAcc > 20_000) ? 1 : ordinaryChance;
  };
  const playerStatusCycle = playerTurnSec + activePlayerSpecs.reduce(
    (total, spec) => total + playerSpecChance(spec) * (spec.attackCount - 1) * spec.attackIntervalMs / 1000,
    0
  );
  const playerSpecRate = (spec: SpecialAttackSpec, procPct = 100): number => {
    const proc = playerSpecialHitChance(spec, baseHitChance) * procPct / 100;
    return playerSpecChance(spec) * (1 - (1 - proc) ** spec.attackCount) / playerStatusCycle;
  };
  const yourAttackEffects = activePlayerSpecs.flatMap((spec) =>
    (PLAYER_ATTACK_EFFECTS[shortId(spec.id)] ?? []).flatMap((e) =>
      e.on === "target" && ignoresDebuff ? [] : [{ e, rate: playerSpecRate(spec) }]
    )
  );
  const monsterAccuracyDebuff = weighted(yourAttackEffects, "target", monsterTurnSec, (e) => e.accuracyPct);
  const monsterEvasionDebuff = weighted(yourAttackEffects, "target", monsterTurnSec, (e) => styleEvasion(e, loadout.style));
  const monsterDrDebuff =
    weighted(yourAttackEffects, "target", monsterTurnSec, (e) => e.damageReductionPct) + worn.enemyDrPct;
  const yourAccuracyBuff = weighted(yourAttackEffects, "self", playerTurnSec, (e) => e.accuracyPct);
  const yourEvasionBuff = weighted(yourAttackEffects, "self", playerTurnSec, (e) => e.evasionPct);

  // Early pre-status fight length for fight-long Affliction. It uses raw strike damage, base hit chance
  // and summon DPS; status, healing and reflection feedback is not re-solved.
  const preliminaryResistance = 1 - Math.max(0, Math.min(95, monster.damageReductionPct)) / 100;
  const preliminaryDamageScale =
    resolveTriangleDamage(snapshot, loadout.style, monster.attackType) *
    Math.max(0.1, 1 + (loadout.damageDealtPct ?? 0) / 100) *
    (1 + Math.max(0, loadout.curseDamageTakenPct ?? 0) / 100) *
    (1 + (
      (monster.inSlayerArea ? loadout.damageToMonstersInAreaPct : 0) +
      (onSlayerTask ? loadout.damageToSlayerTasksPct : 0) +
      (monster.isBoss ? (loadout.damageDealtToBossesPct ?? 0) : 0)
    ) / 100) * preliminaryResistance;
  const preliminaryDps =
    baseHitChance * ((loadout.minHit + loadout.maxHit) / 2) *
      (loadout.specialDamageMultiplier ?? 1) * preliminaryDamageScale / playerTurnSec +
    (loadout.summonDps ?? 0) * preliminaryResistance;
  const preliminaryActiveSec = monster.maxHitpoints / Math.max(1, preliminaryDps);
  // Average stacks on a mean-rate linear ramp capped at the Affliction cap.
  const cappedAfflictionMean = (stacksPerSec: number, activeSec: number): number => {
    if (!(stacksPerSec > 0) || !(activeSec > 0)) return 0;
    const uncapped = stacksPerSec * activeSec;
    return uncapped <= AFFLICTION.maxStacks
      ? uncapped / 2
      : AFFLICTION.maxStacks - (AFFLICTION.maxStacks ** 2) / (2 * uncapped);
  };
  const staticAfflictionStacks = Math.min(
    AFFLICTION.maxStacks,
    monsterAttackEffects.reduce((sum, { e, rate }) =>
      rate > 0 && e.on === "target" ? sum + (e.averageAfflictionStacks ?? 0) : sum, 0),
  );
  const staticAfflictionReachable = monsterAttackEffects.some(({ e, rate }) =>
    rate > 0 && e.on === "target" && (e.averageAfflictionStacks ?? 0) > 0
  ) ? AFFLICTION.maxStacks : 0;
  const afflictionExpectedLower = Math.min(
    AFFLICTION.maxStacks,
    staticAfflictionStacks + cappedAfflictionMean(afflictionRate.landedFirstStacksPerSec, preliminaryActiveSec),
  );
  const afflictionExpectedUpper = Math.min(
    AFFLICTION.maxStacks,
    staticAfflictionStacks + cappedAfflictionMean(afflictionRate.anyOutcomeStacksPerSec, preliminaryActiveSec),
  );
  const afflictionReachable = Math.min(
    AFFLICTION.maxStacks,
    staticAfflictionReachable + afflictionRate.reachableStacks,
  );

  // Signed changes (negative values are debuffs). Resolve resistance before rounding individual strikes.
  const yourAccuracyChange = weighted(monsterAttackEffects, "target", playerTurnSec, (e) => e.accuracyPct);
  const yourMaxHitChange = weighted(monsterAttackEffects, "target", playerTurnSec, (e) => e.maxHitPct);
  const yourMaxHpChangePct = afflictionExpectedLower * AFFLICTION.maxHpPctPerStack;
  const yourDrChange = weighted(monsterAttackEffects, "target", playerTurnSec, (e) => e.damageReductionPct);
  const worstTargetChange = (pick: (e: AppliedEffect) => number | undefined): number =>
    monsterAttackEffects.reduce((sum, { e, rate }) =>
      rate > 0 && e.on === "target" ? sum + Math.min(0, pick(e) ?? 0) * (e.stacks ? e.stacks * 2 : 1) : sum, 0);
  const drCap = snapshot.combat.damageReductionCapPct ?? NORMAL_RESISTANCE_CAP_PCT;
  const amulet = loadout.slots["melvorD:Amulet"];
  const passiveItem = loadout.slots["melvorD:Passive"];
  const amuletMatch = amulet && STYLE_MATCHUP_NECKLACES[amulet.id];
  const passiveMatch = passiveItem && STYLE_MATCHUP_NECKLACES[passiveItem.id];
  const resistanceAgainst = (style: CombatStyle, bonus: number): number => {
    const dr = loadout.damageReductionPct + bonus +
      (amuletMatch?.style === loadout.style && amuletMatch.target === style ? 1 : 0) +
      (passiveMatch?.style === loadout.style && passiveMatch.target === style ? 1 : 0);
    return Math.max(0, Math.min(drCap, dr * resolveTriangleDr(snapshot, loadout.style, style)));
  };
  const matchupDr = (bonus: number, worst = false): number => {
    if (enemyStyle !== "random") return resistanceAgainst(enemyStyle, bonus);
    const melee = resistanceAgainst("melee", bonus);
    const ranged = resistanceAgainst("ranged", bonus);
    const magic = resistanceAgainst("magic", bonus);
    return worst ? Math.min(melee, ranged, magic) : (melee + ranged + magic) / 3;
  };
  const totalDr = matchupDr(yourDrChange);
  const incomingFactor = 1 - totalDr / 100;
  const worstDrChange = worstTargetChange((e) => e.damageReductionPct);
  const worstIncomingFactor = 1 - matchupDr(worstDrChange, true) / 100;
  const dbFactor = Math.max(0, 1 - loadout.dragonBreathReductionPct / 100);
  const effectiveHp = (change: number): number => Math.max(numberMultiplier, Math.floor(maxHp * Math.max(0.1, 1 + change / 100)));
  const effectiveMaxHp = effectiveHp(yourMaxHpChangePct);
  const minimumMaxHp = effectiveHp(afflictionReachable * AFFLICTION.maxHpPctPerStack);
  const monsterMinHit = Math.min(monster.maxHit, Math.max(1, monster.minHit ?? 1));
  const monsterDamageEntry = (sp: SpecialAttackSpec, strike: number) =>
    sp.damageEntries[Math.min(strike, Math.max(0, sp.damageEntries.length - 1))];
  const monsterStrikeMax = (d: SpecialAttackSpec["damageEntries"][number] | undefined, targetHp: number): number => {
    if (!d) return monster.maxHit;
    if (d.kind === "Fixed") return (d.fixedValue > 0 ? d.fixedValue : d.maxPct) * numberMultiplier;
    if (d.kind === "MaxHP") return monster.maxHitpoints * d.maxPct / 100;
    if (d.kind === "TargetMaxHP") return targetHp * d.maxPct / 100;
    return d.roll ? Math.floor(monster.maxHit * d.maxPct / 100) : monster.maxHit * d.maxPct / 100;
  };
  const monsterStrikeMin = (d: SpecialAttackSpec["damageEntries"][number] | undefined, high: number): number => {
    if (!d) return monsterMinHit;
    return d.roll && d.kind !== "Fixed" && d.kind !== "MaxHP" && d.kind !== "TargetMaxHP"
      ? Math.min(high, Math.floor(monsterMinHit * d.minPct / 100))
      : high;
  };
  const mistWalkFallback = (chance: number): number => effectUptime(5, monsterTurnSec, chance / enemyBaseCycleSec);
  const regenOnlySpecial = (sp: SpecialAttackSpec, id: string): boolean =>
    sp.damageEntries.length === 0 && MONSTER_SPECIAL_EFFECTS[id]?.regen !== undefined;
  const fighterProcRate = (): number => {
    const threshold = effectiveMaxHp * 0.3;
    const byStyle = (style: CombatStyle): number => {
      const factor = 1 - resistanceAgainst(style, yourDrChange) / 100;
      const qualifies = (min: number, max: number, scale: number): number => {
        if (Math.floor(max * scale) <= threshold) return 0;
        if (Math.floor(min * scale) > threshold) return 1;
        // Find the first qualifying integer roll; even very wide damage ranges are exact.
        let low = min + 1;
        let high = max;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          if (Math.floor(mid * scale) > threshold) high = mid;
          else low = mid + 1;
        }
        return (max - low + 1) / (max - min + 1);
      };
      let hits =
        normalMonsterChance * landedAgainst(style, monsterAccuracy, false, 1, 0) *
        qualifies(monsterMinHit, monster.maxHit, factor);
      for (const { sp, id, chance } of monsterSpecs) {
        if (regenOnlySpecial(sp, id)) {
          if (id === "MistWalk") hits += chance * mistWalkFallback(chance) *
            landedAgainst(style, monsterAccuracy, false, 1, 0) *
            qualifies(monsterMinHit, monster.maxHit, factor);
          continue;
        }
        const landed = landedAgainst(style, monsterAccuracy, sp.cantMiss, 1, 0);
        if (landed <= 0) continue;
        const scale = factor * (sp.isDragonbreath ? dbFactor : 1);
        for (let i = 0; i < sp.attackCount; i++) {
          const d = monsterDamageEntry(sp, i);
          const high = monsterStrikeMax(d, effectiveMaxHp);
          hits += chance * landed * qualifies(monsterStrikeMin(d, high), high, scale);
        }
      }
      return hits;
    };
    const hits = enemyStyle === "random" ? (byStyle("melee") + byStyle("ranged") + byStyle("magic")) / 3 : byStyle(enemyStyle);
    return hits / enemyBaseCycleSec;
  };
  let stunLoad = 0;
  let freezeLoad = 0;
  let sleepLoad = 0;
  let stunLockoutLoad = 0;
  let monsterSlowPct = 0;
  type Control = (typeof wornStunsAndSlows)[number]["effect"];
  const addPlayerControl = (e: Control, rate: number, kind: "stun" | "freeze" | "sleep"): void => {
    if (rate <= 0) return;
    if (e.kind === "slow") {
      if (!ignoresSlow) monsterSlowPct += effectUptime(e.turns, monsterTurnSec, rate) * (e.magnitude ?? 0);
    } else if (kind === "sleep") {
      if (!ignoresSleep) sleepLoad += e.turns * monsterTurnSec * rate;
    } else if (!ignoresStun) {
      if (kind === "freeze") freezeLoad += e.turns * monsterTurnSec * rate;
      else {
        stunLoad += e.turns * monsterTurnSec * rate;
        stunLockoutLoad += Math.max(3 - e.turns, 0) * monsterTurnSec * rate;
      }
    }
  };
  for (const { id, effect } of wornStunsAndSlows) {
    const normalProc = normalPlayerChance * baseHitChance * effect.chance / 100 / playerStatusCycle;
    const rate = effect.whenHit
      ? fighterProcRate() * effect.chance / 100
      : activePlayerSpecs.reduce((sum, spec) => sum + playerSpecRate(spec, effect.chance), normalProc);
    addPlayerControl(effect, rate, MAGIC_ELEMENTAL_GEAR[id] ? "freeze" : "stun");
  }
  for (const spec of activePlayerSpecs) {
    const id = shortId(spec.id);
    for (const e of entriesOf(PLAYER_STUNS_AND_SLOWS[id])) {
      const kind = id === "DrowsySpores" ? "sleep" : id === "IcePrison" || id === "Frostbite" || id === "NaturesWrath" ? "freeze" : "stun";
      const rate = playerSpecRate(spec, e.chance);
      addPlayerControl(e, rate, kind);
      if (id === "NaturesWrath") addPlayerControl(e, rate, "sleep");
    }
  }
  // Stun and Freeze share a slot; the Stun immunity period reduces later Stun opportunities only.
  const adjustedStunLoad = stunLoad / (1 + stunLockoutLoad);
  const stunLikeUptime = (adjustedStunLoad + freezeLoad) / (1 + adjustedStunLoad + freezeLoad);
  const sleepUptime = sleepLoad / (1 + sleepLoad);
  const monsterStunUptime = 1 - (1 - stunLikeUptime) * (1 - sleepUptime);
  const playerAccuracyMult = Math.max(
    0.1,
    1 +
      (yourAccuracyBuff +
        yourAccuracyChange +
        worn.stackAccuracyPct +
        comboAvg((c) => c.accuracyPct ?? 0)) /
        100
  );
  const playerMaxHitMult = Math.max(
    0.1,
    1 + (yourMaxHitChange + worn.stackMaxHitPct) / 100
  );
  const playerEvasionMult = Math.max(0.1, 1 + (yourEvasionBuff + worn.stackEvasionPct) / 100);
  const effectiveTargetEvasion = targetEvasion * Math.max(0.1, 1 + (monsterSelfEvasion + monsterEvasionDebuff) / 100);
  const hitChance = monsterStunUptime +
    (1 - monsterStunUptime) * rollPlayerHit(effPlayerAcc * playerAccuracyMult, effectiveTargetEvasion);
  const triMult = resolveTriangleDamage(snapshot, loadout.style, monster.attackType);

  const slayerAreaBonus = monster.inSlayerArea ? loadout.damageToMonstersInAreaPct : 0;
  const slayerTaskBonus = onSlayerTask ? loadout.damageToSlayerTasksPct : 0;
  const bossBonus = monster.isBoss ? (loadout.damageDealtToBossesPct ?? 0) : 0;
  const dmgDealtMult = Math.max(0.1, 1 + (loadout.damageDealtPct ?? 0) / 100);
  const curseMult = 1 + Math.max(0, loadout.curseDamageTakenPct ?? 0) / 100;
  const adjustedMaxHit = Math.max(
    loadout.minHit,
    loadout.maxHit * (1 + comboAvg((c) => c.maxHitPct ?? 0) / 100) * playerMaxHitMult * stormsnapMaxHitScale
  );
  const rawAvg = (loadout.minHit + adjustedMaxHit) / 2;
  const channelResistance = monsterSpecialEffects.reduce((sum, { effect, chance, channelSec }) => {
    const resistance = effect.channel?.resistance;
    if (!resistance || channelSec <= 0) return sum;
    // Stacks ramp from zero at the landed-hit rate, then stay at the cap for the remainder of the channel.
    const hits = hitChance * basePlayerTurnRate * channelSec;
    const cap = resistance.maxStacks;
    const meanStacks = hits <= cap ? hits / 2 : cap * (1 - cap / (2 * hits));
    return sum + (chance * channelSec / enemyBaseCycleSec) * meanStacks * resistance.pctPerHit;
  }, 0);
  const monsterDr = Math.max(0, Math.min(95, monster.damageReductionPct + monsterSelfDr + channelResistance + monsterDrDebuff));
  const monsterResistance = 1 - monsterDr / 100;
  const outgoingScale = triMult * dmgDealtMult * curseMult * (1 + (slayerAreaBonus + slayerTaskBonus + bossBonus) / 100);
  const dmgScale = outgoingScale * monsterResistance;
  const incapacitatedDamageMult = 1 + 0.3 * stunLikeUptime + 0.2 * sleepUptime;
  const strikeScale = dmgScale * incapacitatedDamageMult;
  const afterMods = rawAvg * strikeScale;
  const baseMaxAfterMods = adjustedMaxHit * strikeScale;
  const fixedStrikeScale = monsterResistance * incapacitatedDamageMult;

  const playerAtkSec = Math.max(0.25, playerTurnSec + comboAvg((c) => c.attackIntervalMs ?? 0) / 1000);
  let effectiveAvgDamagePerHit: number;
  let prayerLandedHitsPerCycle = hitChance;
  let effectiveCycleSec = playerAtkSec;
  let hitsPerCycle = hitChance;
  let firstHitsPerCycle = hitChance;
  let specialLifestealHitsPerCycle = 0;
  let extraSpecialLifestealPerAttack = 0;
  // Share of expected damage per attack from single-attack sources; Prayer XP accrues only for attacks
  // with `attackCount === 1`, so multi-attack specials dilute it (stays 1 without specials).
  let prayerEligibleDamageShare = 1;

  // Ancient Magicks spells with `specialAttack` replace normal weapon attacks; otherwise collect specials across all equipped slots.
  const weaponBleed = { chance: 0, weightedTick: 0 };
  const ringBleed = { chance: 0, weightedTick: 0 };
  const canBleed = !ignoresCombatEffect(monster, "melvorD:BleedDOT");
  const dragon = (snapshot.combat.dragonBurnChancePct ?? 0) / 100;
  const dragonSynergy = dragon > 0 ? snapshot.activeSummoningSynergyKey : undefined;
  const noDragonBurn = (1 - dragon) *
    (dragonSynergy === "melvorF:Centaur|melvorF:Dragon" && loadout.style === "ranged" ? 0.9 : 1);
  // PostAttack also fires on a miss. Count one opening opportunity per attack action,
  // not a roll per summon swing or an unverified roll on each later strike.
  const normalAttackBurn = 1 - noDragonBurn * (1 - hitChance * (1 - noGearBurn));
  let rendChance = 0;
  const attackDot = { burn: 0, poison: 0, frostburn: 0 };
  let poisonedHitExtraPerCycle = 0;

  if (activePlayerSpecs.length > 0) {
    let expectedSpecDmg = 0;
    let expectedSingleAttackSpecDmg = 0;
    let expectedSingleAttackSpecHits = 0;
    let expectedSpecSec = 0;
    let expectedSpecHits = 0;
    let expectedSpecFirstHits = 0;
    for (const spec of activePlayerSpecs) {
      const prob = playerSpecChance(spec);
      if (prob <= 0) continue;
      const effHitP = playerSpecialHitChance(spec, hitChance);
      const specHits = prob * effHitP * spec.attackCount;
      expectedSpecHits += specHits;
      expectedSpecFirstHits += prob * (1 - (1 - effHitP) ** spec.attackCount);
      let specDmgSum = 0;
      const dArr = spec.damageEntries;
      const bleed = BLEED_ATTACKS[spec.id ?? ""];
      // The three bleed weapons use Normal(100), not a guaranteed max hit. The
      // catalog represents both endpoints as 100% of their respective bounds.
      const normalBleedHit = bleed && (!dArr.length || dArr[0]?.roll);
      if (normalBleedHit) {
        specDmgSum = meanRoll(loadout.minHit, Math.floor(adjustedMaxHit), (hit) => Math.floor(hit * strikeScale));
      } else if (dArr.length === 0) {
        specDmgSum = spec.attackCount * afterMods;
      } else {
        for (let i = 0; i < spec.attackCount; i += 1) {
          const d = dArr[Math.min(i, dArr.length - 1)]!;
          if (d.kind === "Fixed") {
            specDmgSum += (d.fixedValue > 0 ? d.fixedValue : d.maxPct) * numberMultiplier * fixedStrikeScale;
          } else if (d.kind === "FixedPlusMaxHit50") {
            specDmgSum +=
              (d.fixedValue > 0 ? d.fixedValue : d.maxPct) * numberMultiplier * fixedStrikeScale +
              baseMaxAfterMods * 0.5;
          } else if (d.kind === "PoisonMax35") {
            const damage = (bonus: number) => meanRoll(
              Math.floor(loadout.minHit * (d.minPct + bonus) / 100),
              Math.floor(adjustedMaxHit * (d.maxPct + bonus) / 100),
              (hit) => Math.floor(hit * strikeScale)
            );
            const plainDamage = damage(0);
            specDmgSum += plainDamage;
            poisonedHitExtraPerCycle += prob * effHitP * (damage(35) - plainDamage);
          } else if (d.kind === "MaxHitScaledByHP" || d.kind === "TargetMaxHP") {
            specDmgSum += monster.maxHitpoints * (d.maxPct / 100) * 0.5 * fixedStrikeScale;
          } else {
            specDmgSum += d.roll
              ? ((d.minPct + d.maxPct) / 200) * baseMaxAfterMods
              : (d.maxPct / 100) * baseMaxAfterMods;
          }
        }
      }
      // Only the first strike uses the weapon interval. Further strikes have fixed spacing.
      const specCycleSec = playerAtkSec + Math.max(0, spec.attackCount - 1) * spec.attackIntervalMs / 1000;
      expectedSpecSec += prob * specCycleSec;
      expectedSpecDmg += prob * effHitP * specDmgSum;
      const dot = DOT_ATTACKS[spec.id ?? ""];
      const spacing = spec.attackIntervalMs / 1000;
      const burnOnHit = effHitP * (1 - noGearBurn * (1 - (dot?.burn ?? 0) / 100));
      const poisonOnHit = effHitP * (1 - noGearPoison * (1 - (dot?.poison ?? 0) / 100));
      const openingBurn = 1 - noDragonBurn * (1 - burnOnHit);
      if (dot?.frostburn) attackDot.frostburn += prob * (1 - (1 - effHitP * dot.frostburn / 100) ** spec.attackCount);
      attackDot.burn += prob * dotStarts(burnOnHit, spec.attackCount, spacing, DOTS.burn.seconds, 0.25, 0, openingBurn);
      attackDot.poison += prob * dotStarts(poisonOnHit, spec.attackCount, spacing, DOTS.poison.seconds, 2.5);
      if (spec.id === "melvorF:Rend") rendChance += prob * effHitP;
      if (bleed && canBleed) {
        const chance = prob * effHitP;
        const fixed = (bleed.fixed ?? 0) * numberMultiplier +
          Math.floor(((bleed.pctMaxHp ?? 0) / 100) * monster.maxHitpoints);
        // DamageDealt is the raw roll. Apply the target's resistance to the bleed
        // group once, independently of the separately rounded direct strike.
        const tick = (roll: number) =>
          bleedTick((fixed + Math.floor(((bleed.pctOfHit ?? 0) / 100) * roll)) * dmgScale);
        weaponBleed.chance += chance;
        weaponBleed.weightedTick += chance * (normalBleedHit && bleed.pctOfHit
          ? meanRoll(loadout.minHit, Math.floor(adjustedMaxHit), tick)
          : tick(adjustedMaxHit));
      }
      if (Math.max(1, spec.attackCount) <= 1) {
        expectedSingleAttackSpecDmg += prob * effHitP * specDmgSum;
        expectedSingleAttackSpecHits += prob * effHitP;
      }
      if (spec.lifestealPct > 0) {
        specialLifestealHitsPerCycle += specHits;
        extraSpecialLifestealPerAttack += prob * effHitP * specDmgSum * (spec.lifestealPct / 100);
      }
    }
    const normalFrac = normalPlayerChance;
    attackDot.burn += normalFrac * normalAttackBurn;
    attackDot.poison += normalFrac * hitChance * (1 - noGearPoison);
    hitsPerCycle = normalFrac * hitChance + expectedSpecHits;
    firstHitsPerCycle = normalFrac * hitChance + expectedSpecFirstHits;
    prayerLandedHitsPerCycle = normalFrac * hitChance + expectedSingleAttackSpecHits;
    effectiveCycleSec = Math.max(0.25, normalFrac * playerAtkSec + expectedSpecSec);
    const rawExpectedDamage = normalFrac * hitChance * afterMods + expectedSpecDmg;
    effectiveAvgDamagePerHit = Math.max(1, rawExpectedDamage);
    // Share against the RAW expected damage; the DPS floor of 1 must not shrink it (a
    // single-hit-spec loadout at sub-1 expected damage still earns full Prayer XP).
    prayerEligibleDamageShare =
      rawExpectedDamage > 0
        ? Math.min(1, (normalFrac * hitChance * afterMods + expectedSingleAttackSpecDmg) / rawExpectedDamage)
        : 1;
  } else {
    effectiveAvgDamagePerHit = Math.max(1, hitChance * afterMods * loadout.specialDamageMultiplier);
    attackDot.burn = normalAttackBurn;
    attackDot.poison = hitChance * (1 - noGearPoison);
  }

  // Apply the estimated status changes once, after computing their pre-effect proc rates.
  const yourEvasionDebuff = (style: CombatStyle): number =>
    weighted(monsterAttackEffects, "target", playerTurnSec, (e) => e.evasionPct ?? styleEvasion(e, style));
  let playerSlowPct = monsterSpecs.reduce((sum, { sp, id, chance }) => {
    const slow = MONSTER_SLOWS[id];
    return slow ? sum + effectUptime(slow.turns, playerTurnSec, monsterAttackRate(sp, chance, !!slow.prehit)) * slow.magnitude : sum;
  }, 0);
  const effectiveMonsterAccuracy = monsterAccuracy *
    Math.max(0.1, 1 + (monsterSelfAccuracy + monsterAccuracyDebuff + worn.enemyAccuracyPct) / 100);
  const monsterActs = 1 - monsterStunUptime;
  const monsterHitChance = monsterLandingChance(effectiveMonsterAccuracy, false, playerEvasionMult, yourEvasionDebuff);

  let specSkipRatio = monster.specialSummary?.playerSkipRatio ?? 0;
  let enemyMaxHitAfterDr: number;
  let worstUnseparatedDamage = 0;
  let maxHitWhileAwake: number | undefined;
  let worstDotTick = 0;
  let enemyTurnHealHp = monster.maxHitpoints * (monster.specialSummary?.healPerTurnPct ?? 0);
  let expectedEnemyDmgPerTurn: number;
  let enemyHitsPerTurn = monsterActs * monsterHitChance;
  let enemyFirstHitsPerTurn = enemyHitsPerTurn;
  const { bleedIgnore, shellRingChance, gearBleedLifesteal, shellSet, poisonIgnore, frostburnIgnore } = worn;
  const reflectChance = canBleed ? shellRingChance : 0;
  const bleedingFactor = shellSet ? 1 - matchupDr(yourDrChange + 5) / 100 : incomingFactor;
  const worstBleedingFactor = shellSet ? 1 - matchupDr(worstDrChange + 5, true) / 100 : worstIncomingFactor;
  const bleedingHitChance = shellSet
    ? monsterLandingChance(effectiveMonsterAccuracy, false, playerEvasionMult * 1.3, yourEvasionDebuff)
    : monsterHitChance;
  let bleedingTurnDamage = 0;
  let fixedDamageRounding = 0;
  let bleedingFixedDamageRounding = 0;
  let bleedChance = 0;
  let weightedBleedTick = 0;
  let peakBleedTick = 0;
  const hide = monster.id === "melvorF:LegaranWurm" ? 0.2 : 0;
  let poisonChance = 0;
  let spikeChance = 0;
  let poisonedSpikeTick = 0;
  let savageSpikeChance = 0;
  let savagePeak = 0;
  const firstHitBleed = (chance: number, low: number, high: number, scale: number) => {
    if (!reflectChance || !chance) return;
    // HitByFirstAttack rolls once, not once per strike or on the sum of a combo.
    ringBleed.chance += chance * reflectChance;
    ringBleed.weightedTick += chance * reflectChance * meanRoll(low, high, (hit) =>
      bleedTick(3 * hit * scale * monsterResistance)
    );
  };
  const burnIgnore = dragonSynergy === "melvorF:Dragon|melvorF:Yak" ? 1 : worn.burnIgnore;
  // Frostburn caps its current-HP damage group before resistance; numberMultiplier scales the raw cap.
  const frostburnTick = (hp: number, resistance: number): number =>
    Math.max(1, Math.floor(
      Math.min(FROSTBURN.cap * numberMultiplier, hp * FROSTBURN.maxHpPct / 100) * resistance
    ));
  let burnChance = 0;
  let frostburnChance = 0;

  if (mSpecs && mSpecs.length > 0) {
    const normalAvgHit = (monsterMinHit + monster.maxHit) / 2;
    let skipSum = 0;
    let healHpSum = 0;
    let weightedSpecDmg = 0;
    let weightedSpecHits = 0;
    let weightedSpecFirstHits = 0;
    // The captured Standard Ice Shortbow can slow the enemy and does not meet the
    // no-other-turn-effects premise. See dungeon-controls.md#monarch-wake-boundary.
    const spores = mSpecs.length === 1 ? mSpecs[0] : undefined;
    const monarchWakeBound = monster.id === "melvorF:MioliteMonarch" && monster.attackType === "magic" &&
      snapshot.gamemodeId === "melvorF:Hardcore" && snapshot.isHardcore && numberMultiplier === 10 &&
      loadout.style === "magic" && loadout.spell?.id === "melvorD:WindWave" && !loadout.spell.specialAttack &&
      gear.length === MONARCH_MAGIC_GEAR.length && MONARCH_MAGIC_GEAR.every((id) => gear.some((item) => item.id === id)) &&
      loadout.prayers.length === 2 && loadout.prayers.some((p) => p.id === "melvorF:Mystic_Lore") &&
      loadout.prayers.some((p) => p.id === "melvorF:Mystic_Will") &&
      monster.attackIntervalMs === 3000 && monster.maxHit === 183 && playerTurnSec === 2.6 &&
      !area && !monster.passives?.length && !potionId && !loadout.potionChargesPerHour &&
      !loadout.ownedSupplies?.familiar && !loadout.summonDps && !loadout.summonTabletsPerHour &&
      !loadout.auxiliarySpellsActive && !loadout.curseDamageTakenPct && !loadout.curseEvasionReductionPct &&
      !loadout.curseAccuracyReductionPct && additionalAfflictionChance === 0 &&
      activePlayerSpecs.length === 0 && wornStunsAndSlows.length === 0 &&
      spores?.id === "melvorF:DrowsySporesEnemy" && spores.chance === 25 &&
      spores.attackCount === 1 && spores.cantMiss && spores.stunChance === 100 && spores.stunTurns === 1 &&
      spores.lifestealPct === 0 && spores.healPct === 0 && !spores.isDragonbreath &&
      spores.damageEntries.length === 1 && spores.damageEntries[0]?.kind === "Fixed" &&
      spores.damageEntries[0].character === "Attacker" && !spores.damageEntries[0].roll &&
      monsterStrikeMax(spores.damageEntries[0], effectiveMaxHp) === 200;
    // A stun can precede any strike, regardless of the order of the special attack list.
    const stunMult = monsterSpecs.some(({ sp }) => sp.stunChance > 0 && !["Spores", "DrowsySporesEnemy"].includes(shortId(sp.id)))
      ? 1.3
      : monsterSpecs.some(({ id }) => id === "Spores" || id === "DrowsySporesEnemy") && !monarchWakeBound ? 1.2 : 1;
    if (stunMult === 1.2) maxHitWhileAwake = 0;
    enemyMaxHitAfterDr = 0;
    let fallbackNormalChance = 0;
    for (const { sp, id: attackId, chance } of monsterSpecs) {
      const prob = chance * monsterActs;
      if (regenOnlySpecial(sp, attackId)) {
        // Mist Walk explicitly falls back to a normal attack while its five-turn buff is active.
        if (attackId === "MistWalk") fallbackNormalChance += chance * mistWalkFallback(chance);
        continue;
      }
      const specDb = sp.isDragonbreath ? dbFactor : 1;
      const stunP = sp.stunChance / 100;
      if (stunP > 0) {
        skipSum += prob * stunP * Math.max(1, sp.stunTurns) * 0.65;
      }
      if (sp.healPct > 0) healHpSum += prob * monster.maxHitpoints * (sp.healPct / 100);
      const effHitP = sp.cantMiss ? baseUnavoidableHitChance : monsterHitChance;
      const bleedingHitP = sp.cantMiss ? baseUnavoidableHitChance : bleedingHitChance;
      // Poisonous Hide and Toxic Needles are distinct chances on a landed strike.
      const dot = DOT_ATTACKS[sp.id ?? ""];
      const poisonPerHit = 1 - (1 - hide) * (1 - (dot?.poison ?? 0) / 100);
      const spacing = sp.attackIntervalMs / 1000;
      if (poisonPerHit > 0) poisonChance += prob * dotStarts(
        effHitP * poisonPerHit * (1 - poisonIgnore), sp.attackCount, spacing, DOTS.poison.seconds, 2.5, poisonIgnore
      );
      if (dot?.burn) burnChance += prob * dotStarts(
        effHitP * dot.burn / 100 * (1 - burnIgnore), sp.attackCount, spacing, DOTS.burn.seconds, 0.25, burnIgnore
      );
      const frostburnPerHit = (dot?.frostburn ?? 0) / 100;
      if (frostburnPerHit > 0) {
        frostburnChance += prob * dotStarts(
          effHitP * frostburnPerHit * (1 - frostburnIgnore),
          sp.attackCount,
          spacing,
          FROSTBURN.turns * playerTurnSec,
          playerTurnSec,
          0
        );
      }
      weightedSpecHits += prob * effHitP * sp.attackCount;
      weightedSpecFirstHits += prob * (1 - (1 - effHitP) ** sp.attackCount);
      let maxRawStrike = 0;
      let specAvgDmg = 0;
      let fixedRounding = 0;
      let bleedingFixedRounding = 0;
      for (let i = 0; i < sp.attackCount; i += 1) {
        const d = monsterDamageEntry(sp, i);
        const hitMax = monsterStrikeMax(d, effectiveMaxHp);
        const hitMin = monsterStrikeMin(d, hitMax);
        maxRawStrike = Math.max(maxRawStrike, d?.kind === "TargetMaxHP" ? monsterStrikeMax(d, maxHp) : hitMax);
        if (i === 0 && reflectChance) {
          firstHitBleed(prob * effHitP, Math.floor(hitMin), Math.floor(hitMax), specDb);
        }
        specAvgDmg += (hitMin + hitMax) / 2 * specDb;
        // Fixed attacks such as Malcs's breath round every strike, not the sum.
        // A mean resistance is insufficient when the enemy can change styles or debuff it.
        if (d?.kind === "Fixed" && !d.roll && enemyStyle !== "random" && yourDrChange === 0) {
          const raw = hitMax * specDb;
          fixedRounding += Math.floor(raw * incomingFactor) - raw * incomingFactor;
          bleedingFixedRounding += Math.floor(raw * bleedingFactor) - raw * bleedingFactor;
        }
      }
      const turnPeak = Math.floor(maxRawStrike * stunMult * specDb * worstIncomingFactor);
      if (maxHitWhileAwake !== undefined) {
        maxHitWhileAwake = Math.max(maxHitWhileAwake, Math.floor(maxRawStrike * specDb * worstIncomingFactor));
      }
      if (sp.attackCount > 1 && !hasSeparateAutoEatChecks(monster.id, sp)) {
        worstUnseparatedDamage = Math.max(worstUnseparatedDamage, turnPeak * sp.attackCount);
      }
      enemyMaxHitAfterDr = Math.max(enemyMaxHitAfterDr, turnPeak);
      const expectedActualDmg = prob * effHitP * (specAvgDmg * incomingFactor + fixedRounding);
      weightedSpecDmg += prob * effHitP * specAvgDmg;
      bleedingTurnDamage += prob * bleedingHitP * specAvgDmg;
      fixedDamageRounding += prob * effHitP * fixedRounding;
      bleedingFixedDamageRounding += prob * bleedingHitP * bleedingFixedRounding;
      const bleed = BLEED_ATTACKS[sp.id ?? ""];
      if (bleed && effHitP > 0 && bleedIgnore < 1) {
        if (sp.id === "melvorF:PenetratingSpikeShot") {
          spikeChance += prob * effHitP;
          poisonedSpikeTick = bleedTick(bleed.fixed! * numberMultiplier * bleedingFactor);
        } else {
          const fixed = (bleed.fixed ?? 0) * numberMultiplier;
          const tick = (hit: number) => bleedTick((fixed + hit * (bleed.pctOfHit ?? 0) / 100) * bleedingFactor);
          const meanTick = bleed.pctOfHit ? meanRoll(monsterMinHit, monster.maxHit, tick) : tick(0);
          bleedChance += prob * effHitP;
          weightedBleedTick += prob * effHitP * meanTick;
          const peak = (fixed + monster.maxHit * (bleed.pctOfHit ?? 0) / 100) * worstBleedingFactor;
          peakBleedTick = Math.max(peakBleedTick, bleedTick(peak));
        }
      }
      if (sp.id === "melvorF:SavageSpike") {
        savageSpikeChance = prob * bleedingHitP;
        const bleedingStrike = maxRawStrike + SAVAGE_SPIKE_BLEEDING_BONUS * numberMultiplier;
        savagePeak = Math.max(savagePeak, Math.floor(bleedingStrike * stunMult * specDb * worstBleedingFactor));
      }
      if (sp.lifestealPct > 0) {
        healHpSum += expectedActualDmg * (sp.lifestealPct / 100);
      }
    }
    const normalChance = normalMonsterChance + fallbackNormalChance;
    const normalFrac = normalChance * monsterActs;
    if (normalChance > 0) {
      if (maxHitWhileAwake !== undefined) {
        maxHitWhileAwake = Math.max(maxHitWhileAwake, Math.floor(monster.maxHit * worstIncomingFactor));
      }
      enemyMaxHitAfterDr = Math.max(enemyMaxHitAfterDr, Math.floor(monster.maxHit * stunMult * worstIncomingFactor));
      firstHitBleed(normalFrac * monsterHitChance, monsterMinHit, monster.maxHit, 1);
      bleedingTurnDamage += normalFrac * bleedingHitChance * normalAvgHit;
      poisonChance += normalFrac * monsterHitChance * hide * (1 - poisonIgnore);
    }
    enemyHitsPerTurn = normalFrac * monsterHitChance + weightedSpecHits;
    enemyFirstHitsPerTurn = normalFrac * monsterHitChance + weightedSpecFirstHits;
    expectedEnemyDmgPerTurn = normalFrac * monsterHitChance * normalAvgHit + weightedSpecDmg;
    specSkipRatio = Math.min(0.5, skipSum);
    enemyTurnHealHp = Math.min(monster.maxHitpoints * 0.25, healHpSum);
  } else {
    const enemySpecMult = monster.specialSummary?.expectedDamageMultiplier ?? 1;
    const specDb = monster.specialSummary?.hasDragonbreath ? dbFactor : 1;
    enemyMaxHitAfterDr = Math.floor((monster.specialSummary?.peakRawHit ?? monster.maxHit) * specDb * worstIncomingFactor);
    expectedEnemyDmgPerTurn = monster.maxHit * 0.5 * enemySpecMult * enemyHitsPerTurn * specDb;
    firstHitBleed(enemyFirstHitsPerTurn, monsterMinHit, monster.maxHit, enemySpecMult * specDb);
    poisonChance = enemyHitsPerTurn * hide * (1 - poisonIgnore);
  }

  enemyTurnHealHp +=
    area?.enemyHealEveryNTurns
      ? monster.maxHitpoints *
        (Math.max(0, area.enemyHealEveryNTurns.pct - neg) / 100 / Math.max(1, area.enemyHealEveryNTurns.turns))
      : 0;
  // Rend1 modifies the next two turns, separately from the target's exclusive Rend0.
  if (rendChance > 0 && hitChance > 0) {
    const share = 1 - (1 - rendChance) ** 2;
    const buffedHit = monsterStunUptime +
      (1 - monsterStunUptime) * rollPlayerHit(effPlayerAcc * (playerAccuracyMult + 0.2), effectiveTargetEvasion);
    const hitRatio = 1 + share * (buffedHit / hitChance - 1);
    const damageRatio = (loadout.minHit + loadout.maxHit * 1.2) / (loadout.minHit + loadout.maxHit);
    effectiveAvgDamagePerHit *= 1 - share + share * damageRatio * buffedHit / hitChance;
    effectiveCycleSec = Math.max(0.25, effectiveCycleSec - playerAtkSec * 0.2 * share);
    hitsPerCycle *= hitRatio;
    firstHitsPerCycle *= hitRatio;
  }
  // Incoming Frostburn slows by 10% for two player turns; use its landed application rate.
  if (frostburnChance > 0) {
    playerSlowPct += effectUptime(FROSTBURN.turns, playerTurnSec, frostburnChance / enemyBaseCycleSec) * FROSTBURN.slowPct;
  }
  const playerCyclesPerSec = Math.max(0.5, 1 - specSkipRatio) / (effectiveCycleSec * (1 + playerSlowPct / 100));
  const landedPlayerHitsPerSec = hitsPerCycle * playerCyclesPerSec;
  // Each magic item rolls independently, with a third of its chance going to each outcome.
  // Frostburn uses the Debuff group too, so Purity blocks it; CursedRobes only lists Frostburn.
  const canMonsterFrostburn =
    !ignoresCombatEffect(monster, "melvorD:Frostburn") &&
    !ignoresCombatEffect(monster, "melvorD:Debuff");
  const elementalRollsPerSec = canMonsterFrostburn
    ? attackDot.frostburn * playerCyclesPerSec + (loadout.style === "magic"
      ? worn.elementalChance * landedPlayerHitsPerSec
      : 0)
    : 0;
  const enemyAtkSecBeforeFrostburn =
    monsterTurnSec * Math.max(0.1, 1 + (monsterSlowPct + monsterIntervalChange) / 100) + channelSecPerTurn;
  const monsterFrostburnSec = FROSTBURN.turns * enemyAtkSecBeforeFrostburn;
  const monsterFrostburnUptime = effectUptime(FROSTBURN.turns, enemyAtkSecBeforeFrostburn, elementalRollsPerSec);
  // Frostburn modifies the interval directly; ignoring the Slow effect group does not stop it.
  const enemyAtkSec = enemyAtkSecBeforeFrostburn * (1 + monsterFrostburnUptime * FROSTBURN.slowPct / 100);
  // Regens share an exclusive slot. Average healing over the active time plus the wait for the next application.
  let regenPctPerTurn = 0;
  let regenSecPerTurn = 0;
  for (const { id, chance } of monsterSpecs) {
    const regen = MONSTER_SPECIAL_EFFECTS[id]?.regen;
    if (!regen) continue;
    const startChance = monsterActs * chance * (id === "MistWalk" ? 1 - mistWalkFallback(chance) : 1);
    regenPctPerTurn += startChance * regen.maxHpPct;
    regenSecPerTurn += startChance * regen.seconds;
  }
  const enemyHealPerSec =
    enemyTurnHealHp / enemyAtkSec + (monster.maxHitpoints * regenPctPerTurn / 100) / (enemyAtkSec + regenSecPerTurn);
  const enemyDot = { burn: burnChance, poison: poisonChance, frostburn: frostburnChance };
  const directDamageWindow = Math.max(worstUnseparatedDamage, enemyMaxHitAfterDr);
  let enemyDotDps = 0;
  for (const kind of ["burn", "poison"] as const) {
    if (enemyDot[kind] <= 0) continue;
    const dot = DOTS[kind];
    const ignore = kind === "burn" ? burnIgnore : poisonIgnore;
    const ticks = expectedDotTicks(dot.ticks, ignore);
    const blocked = blockedTurns(enemyAtkSec, ignore, dot.seconds / dot.ticks, dot.seconds);
    const cycle = enemyAtkSec / enemyDot[kind] + enemyAtkSec * blocked;
    const basis = kind === "burn" ? effectiveMaxHp * 0.75 : effectiveMaxHp;
    enemyDotDps += dotTick(kind, basis, incomingFactor, numberMultiplier) * ticks / cycle;
    // An application can occur at full HP before any max-HP loss. Auto Eat checks individual ticks.
    const peakTick = dotTick(kind, maxHp, worstIncomingFactor, numberMultiplier);
    worstDotTick += peakTick;
    enemyMaxHitAfterDr = Math.max(enemyMaxHitAfterDr, peakTick);
  }
  if (enemyDot.frostburn > 0) {
    const duration = FROSTBURN.turns / playerCyclesPerSec;
    const tick = frostburnTick(effectiveMaxHp * 0.75, incomingFactor);
    enemyDotDps += FROSTBURN.turns * tick / (duration + enemyAtkSec / enemyDot.frostburn);
    // An application can occur at full nominal HP before any max-HP loss. Auto Eat checks individual ticks.
    const peakTick = frostburnTick(maxHp, worstIncomingFactor);
    worstDotTick += peakTick;
    enemyMaxHitAfterDr = Math.max(enemyMaxHitAfterDr, peakTick);
  }
  if (spikeChance > 0) {
    const poisonedTurns = poisonChance * blockedTurns(enemyAtkSec, poisonIgnore, 2.5);
    const poisonedShare = poisonedTurns / (1 + poisonedTurns);
    // The Poisoned roll contributes zero without prior poison, but the applied
    // effect still ticks for the DOT minimum. A later poison cannot change it.
    bleedChance += spikeChance;
    weightedBleedTick += spikeChance * (1 + (poisonedSpikeTick - 1) * poisonedShare);
    peakBleedTick = Math.max(peakBleedTick, poisonedShare > 0 ? poisonedSpikeTick : 1);
  }
  // Ignore can prevent application. Later successful ignores end the effect but
  // still deal that tick, so the expected tick count starts with a guaranteed one.
  bleedChance *= 1 - bleedIgnore;
  weightedBleedTick *= 1 - bleedIgnore;
  // On a turn with an active bleed no new source can start. Only direct attacks
  // make an evasion roll; the already-applied bleed never rolls to hit again.
  const occupied = bleedChance > 0 ? bleedChance * blockedTurns(enemyAtkSec, bleedIgnore) : 0;
  const playerBleedingShare = occupied / (1 + occupied);
  const expectedTicks = expectedDotTicks(20, bleedIgnore);
  const enemyBleedDps = weightedBleedTick * expectedTicks / ((1 + occupied) * enemyAtkSec);
  const savageDamage = savageSpikeChance * SAVAGE_SPIKE_BLEEDING_BONUS * numberMultiplier;
  const directEnemyDps = (
    (expectedEnemyDmgPerTurn * incomingFactor + fixedDamageRounding) * (1 - playerBleedingShare) +
    ((bleedingTurnDamage + savageDamage) * bleedingFactor + bleedingFixedDamageRounding) * playerBleedingShare
  ) / enemyAtkSec;
  worstDotTick += peakBleedTick;
  const bleedingPeak = occupied > 0 ? savagePeak : 0;
  // Count a simultaneous tick of each DoT once, never as both a direct strike and a tick.
  const damageWindow = Math.max(directDamageWindow, bleedingPeak) + worstDotTick;
  enemyMaxHitAfterDr = Math.max(enemyMaxHitAfterDr, peakBleedTick, bleedingPeak);
  const enemyRawDps = directEnemyDps + enemyBleedDps + enemyDotDps;
  // Reflect cannot kill, so it contributes to food use but not the lethal Auto Eat bound.
  // It cannot trigger return reflect and has a 2s cooldown.
  const reflectProcsPerSec = Math.min(0.5, landedPlayerHitsPerSec);
  const enemyReflectDps = monsterSpecialEffects.reduce(
    (sum, { effect, chance, channelSec }) =>
      sum + (effect.channel?.flatReflect ?? 0) * numberMultiplier * ((chance * channelSec) / enemyAtkSec) * reflectProcsPerSec,
    0
  );
  const passiveMods = snapshot.combat.passiveModifiers ?? emptyPassive();
  const reflectDps =
    enemyRawDps * ((mods.combatReflectPct + (passiveMods.reflectDamagePct ?? 0)) / 100) +
    (passiveMods.flatReflectDamage ?? 0) / enemyAtkSec;
  const summonNetDps = (loadout.summonDps ?? 0) * (1 - monsterDr / 100);

  let directDps = effectiveAvgDamagePerHit * playerCyclesPerSec;
  const killSecBeforeBleed = monster.maxHitpoints / Math.max(1, directDps + reflectDps + summonNetDps);
  const bleedDps = outgoingBleedDps(weaponBleed, 1 / playerCyclesPerSec, ringBleed, enemyAtkSec, killSecBeforeBleed);
  const shieldPoison = worn.poisonWhenHit * enemyFirstHitsPerTurn / enemyAtkSec;
  // Dragon Enhancement rolls Burn once after each player attack, not once per strike.
  attackDot.burn += worn.stackBurnPct / 100;
  const monsterDotDps = { burn: 0, poison: 0 };
  for (const kind of ["burn", "poison"] as const) {
    const group = kind === "burn" ? "melvorD:BurnDOT" : "melvorD:PoisonDOT";
    const playerProcRate = attackDot[kind] * playerCyclesPerSec;
    const shieldRate = kind === "poison" ? shieldPoison : 0;
    const procRate = playerProcRate + shieldRate;
    if (procRate <= 0 || ignoresCombatEffect(monster, group)) continue;
    const dot = DOTS[kind];
    const tickSeconds = dot.seconds / dot.ticks;
    const firstOpportunity = Math.min(
      playerProcRate > 0 ? playerAtkSec : Infinity,
      shieldRate > 0 ? Math.max(0.25, monster.attackIntervalMs / 1000) : Infinity
    );
    const ticks = Math.min(dot.ticks, Math.floor((killSecBeforeBleed - firstOpportunity) / tickSeconds));
    if (ticks <= 0) continue;
    const opportunityPeriod = 1 / ((playerProcRate > 0 ? playerCyclesPerSec : 0) + (shieldRate > 0 ? 1 / enemyAtkSec : 0));
    const blockedSeconds = opportunityPeriod * blockedTurns(opportunityPeriod, 0, tickSeconds, dot.seconds);
    const cycle = 1 / procRate + blockedSeconds;
    // Approximate current HP with its midpoint over the kill.
    const basis = kind === "burn" ? monster.maxHitpoints * 0.5 : monster.maxHitpoints;
    monsterDotDps[kind] = dotTick(kind, basis, monsterResistance, numberMultiplier) * ticks / cycle;
    if (kind === "poison" && poisonedHitExtraPerCycle > 0) {
      // The strike gets the bonus only when an earlier attack or the shield already poisoned the target.
      const poisonedShare = blockedSeconds / cycle * (1 - firstOpportunity / killSecBeforeBleed);
      const extra = poisonedHitExtraPerCycle * poisonedShare;
      effectiveAvgDamagePerHit += extra;
      directDps += extra * playerCyclesPerSec;
    }
  }
  const frostburnTickDamage = frostburnTick(monster.maxHitpoints * 0.5, monsterResistance);
  const monsterFrostburnDps =
    (FROSTBURN.turns * frostburnTickDamage * monsterFrostburnUptime *
      Math.min(1, killSecBeforeBleed / monsterFrostburnSec)) / monsterFrostburnSec;
  const grossDps =
    directDps +
    bleedDps +
    monsterDotDps.burn +
    monsterDotDps.poison +
    monsterFrostburnDps +
    reflectDps +
    summonNetDps;
  const netDps = Math.max(grossDps * 0.2, grossDps - enemyHealPerSec);
  const respawnSec = Math.max(0.25, (snapshot.combat.monsterRespawnMs + (mods.monsterRespawnMs ?? 0)) / 1000);
  const activeCombatSec = monster.maxHitpoints / netDps;
  const secondsPerKill = activeCombatSec + respawnSec;

  const autoEatThresholdHp = (minimumMaxHp * Math.min(100, autoEatPct)) / 100;
  const effectiveKillSec = secondsPerKill;

  // Damage-to-XP exact Melvor ratios: `damage / numberMultiplier`, times the live attack style's XP ratio
  // (snapshot `attackStyleXpRatios`: 4 for the pure styles in v1.3.1, 2 for split styles like Defensive) for
  // Style and 1.33 for HP. Prayer XP covers only single-attack damage (`prayerEligibleDamageShare`).
  // These are mean-rate diagnostics, not actual per-hit awards. In particular, damage
  // shares and healing can vary by kill; never use them to certify XP transitions.
  const directDamage = (directDps * activeCombatSec) / numberMultiplier;
  const styleRatio = (skillId: string): number => snapshot.combatCatalog?.attackStyleXpRatios?.[skillId] ?? 4;
  const hpXpBase = directDamage * 1.33;
  const prayerXpBase = (loadout.prayerPointsPerPlayerBase / 3) * directDamage * prayerEligibleDamageShare;
  const normHp = monster.maxHitpoints / numberMultiplier;
  const slayerXpBase = (monster.inSlayerArea ? normHp * 0.5 : 0) + (onSlayerTask ? normHp : 0);

  const playerCycles = activeCombatSec * playerCyclesPerSec;
  const bleedLifestealPct = (passiveMods.bleedLifestealPct ?? 0) + gearBleedLifesteal;
  const lifestealHealPerSec =
    directDps * (loadout.lifestealPct / 100) +
    bleedDps * (bleedLifestealPct / 100) +
    (dragonSynergy === "melvorF:Dragon|melvorF:Unicorn" ? monsterDotDps.burn : 0) +
    extraSpecialLifestealPerAttack * playerCyclesPerSec;
  // heal() returns only the HP restored. In a sustained fight, healing cannot exceed damage taken.
  const lifestealPerKill = Math.min(enemyRawDps + enemyReflectDps, lifestealHealPerSec) * activeCombatSec;
  const remainingDamage = Math.max(0, enemyRawDps + enemyReflectDps - lifestealHealPerSec) * activeCombatSec;
  // Hardcore has no passive regeneration. Area negation reduces the signed
  // regeneration penalty, but cannot turn it into a bonus.
  const areaRegenPct = area ? mitigate(area.hpRegenPct) : 0;
  const regenPerTick = snapshot.isHardcore
    ? 0
    : Math.max(0, Math.floor((effectiveMaxHp / 100) * (1 + areaRegenPct / 100)));
  const regenPerKill = Math.min(remainingDamage, (secondsPerKill / 10) * regenPerTick);
  const foodHpPerKill = remainingDamage - regenPerKill;
  const eatEffMult =
    autoEatEfficiencyPct > 0
      ? Math.max(0.1, (autoEatEfficiencyPct + areaAutoEatEffPct) / 100)
      : 1;
  const foodHealBonusMult = Math.max(0.5, 1 + (passiveMods.foodHealingValuePct ?? 0) / 100);
  const netFoodHpPerHour = (foodHpPerKill * 3600) / (effectiveKillSec * eatEffMult * foodHealBonusMult);

  // Prayer points consumed per hour (including per-regen 10s ticks = 360/hr).
  const playerActionsPerHour = playerCycles * 3600 / effectiveKillSec;
  const enemyActionsPerHour = (activeCombatSec / effectiveKillSec) * (monsterActs * 3600 / enemyAtkSec);
  const rawPrayPtsPerHour =
    loadout.prayerPointsPerPlayer * playerActionsPerHour +
    loadout.prayerPointsPerEnemy * enemyActionsPerHour +
    loadout.prayerPointsPerRegen * 360;
  const prayPres = Math.max(0, Math.min(BASE_PRESERVATION_CAP_PCT, loadout.prayerPointPreservationPct)) / 100;
  const prayerPointsPerHour = rawPrayPtsPerHour * (1 - prayPres) * (1 + areaPrayCostPct / 100);

  // Runes consumed per hour (when Magic).
  const runePres = Math.max(0, Math.min(BASE_PRESERVATION_CAP_PCT, loadout.runePreservationPct)) / 100;
  const runesPerCastQty = loadout.runesPerCast.reduce((s, r) => s + r.quantity, 0);
  const runesPerHour =
    loadout.style === "magic" ? playerActionsPerHour * runesPerCastQty * (1 - runePres) : 0;

  const isViable = enemyMaxHitAfterDr < minimumMaxHp && directDps + summonNetDps > 0 &&
    grossDps > enemyHealPerSec && Number.isFinite(secondsPerKill);
  // .agents/references/hp-observations.md: ordinary levels give 10 HP each. The
  // Standard controls bound the new projections; they don't test other modes,
  // fractional penalties, or percentage order at the minimum.
  const hpLevel = baseMaxHp / numberMultiplier;
  const standardHp = snapshot.gamemodeId === "melvorD:Standard" && numberMultiplier === NUMBER_MULTIPLIER &&
    Number.isInteger(hpLevel) && hpLevel >= 10 && hpLevel <= 100;
  const unknownBase = snapshot.combat.baseMaxHitpoints === undefined && maxHpOverride === undefined;
  const unverifiedHp = enemyMaxHitAfterDr > 0 && (
    (unknownBase && (flatHp !== 0 || hpPct !== 0 || Object.values(snapshot.items).some((item) => {
      if (!item.equipped) return false;
      const gear = snapshot.combatCatalog?.equipment[item.id];
      return (gear?.flatMaxHitpoints ?? 0) !== 0 || (gear?.maxHitpointsPct ?? 0) !== 0;
    }))) ||
    (maxHpOverride !== undefined && hpLevel !== 99 && !(standardHp && (hpLevel === 10 || hpLevel >= 97))) ||
    (maxHpOverride === undefined && !standardHp && hpLevel !== 99 && maxHp !== snapshot.combat.maxHitpoints) ||
    (hpPct !== 0 && baseMaxHp + numberMultiplier * flatHp <= numberMultiplier) ||
    (flatHp < 0 && !(standardHp && hpLevel === 10 && [-3, -8, -11].includes(flatHp) && hpPct === 0)) ||
    (flatHp !== 0 && hpPct !== 0 && !(standardHp && hpLevel >= 97 && flatHp === 3 && hpPct === 3))
  );
  const summaryOnly = !mSpecs?.length && monster.specialSummary !== undefined &&
    (monster.specialSummary.expectedDamageMultiplier !== 1 ||
      monster.specialSummary.peakRawHit !== monster.maxHit ||
      monster.specialSummary.hasDragonbreath ||
      monster.specialSummary.healPerTurnPct !== 0 ||
      monster.specialSummary.playerSkipRatio !== 0);
  const unknownAttack = monsterSpecs.some(({ sp, id }) =>
    !sp.id || !KNOWN_MONSTER_ATTACKS.includes(id) ||
    sp.damageEntries.some((entry) =>
      !["Normal", "MaxHit", "Fixed", "MaxHP", "TargetMaxHP"].includes(entry.kind) ||
      entry.character !== "Attacker") ||
    sp.damageEntries.length > 1
  );
  const unknownPlayerAttack = activePlayerSpecs.some((sp) => {
    if (sp.chance <= 0) return false;
    const id = shortId(sp.id);
    return !sp.id ||
      !(PLAYER_ATTACK_EFFECTS[id] || PLAYER_STUNS_AND_SLOWS[id] || COMBO_STACK[id] ||
        BLEED_ATTACKS[sp.id] || DOT_ATTACKS[sp.id]) ||
      sp.damageEntries.length === 0 || sp.damageEntries.some((entry) =>
        !["Normal", "MaxHit", "Fixed", "FixedPlusMaxHit50", "PoisonMax35", "MaxHitScaledByHP", "TargetMaxHP"].includes(entry.kind));
  });
  const unpriced = (loadout.potionChargesPerHour ?? 0) > 0 || loadout.auxiliarySpellsActive === true ||
    (loadout.style === "magic" && ((loadout.curseDamageTakenPct ?? 0) !== 0 ||
      (loadout.curseEvasionReductionPct ?? 0) !== 0 || (loadout.curseAccuracyReductionPct ?? 0) !== 0));
  let safetyReason: string | undefined;
  let eligibility: CombatEligibility;
  if (summaryOnly || unknownAttack || unknownPlayerAttack || unverifiedHp || unpriced) {
    eligibility = "unresolved";
    safetyReason = summaryOnly ? "Attack summary does not establish the full attack sequence."
      : unknownAttack || unknownPlayerAttack ? "Attack damage or effects have not been verified."
      : unverifiedHp ? "Maximum HP for this level, mode or combination of modifiers is unverified."
      : "Potion or auxiliary spell upkeep is unverified.";
  } else if (maxHitWhileAwake !== undefined && maxHitWhileAwake < minimumMaxHp &&
      maxHitWhileAwake <= autoEatThresholdHp &&
      (enemyMaxHitAfterDr >= minimumMaxHp || enemyMaxHitAfterDr > autoEatThresholdHp)) {
    eligibility = "unresolved";
    safetyReason = "A hit during Sleep could exceed the safe damage limit. Attack and wake order is unverified.";
  } else if (enemyMaxHitAfterDr >= minimumMaxHp) {
    eligibility = "unsafe";
    safetyReason = "A reachable incoming hit is lethal from full HP.";
  } else if (!isViable) {
    eligibility = "unresolved";
    safetyReason = "Damage and healing rates do not establish a sustainable fight.";
  } else if ((autoEatPct <= 0 && enemyMaxHitAfterDr > 0) || enemyMaxHitAfterDr > autoEatThresholdHp) {
    eligibility = "unsafe";
    safetyReason = "Worst modeled incoming damage exceeds the Auto Eat threshold.";
  } else if (monsterSpecs.some(({ id }) => id === "Spores" || id === "DrowsySporesEnemy")) {
    // The hit bound alone does not establish Drowsy's expected cadence or supply use.
    eligibility = "unresolved";
    safetyReason = "Drowsy timing and fight-long resource use are unverified.";
  } else if (damageWindow >= minimumMaxHp || damageWindow > autoEatThresholdHp) {
    eligibility = "unresolved";
    safetyReason = "Auto Eat ordering within the reachable hit and damage-over-time sequence is unverified.";
  } else if (enemyMaxHitAfterDr === autoEatThresholdHp && !Number.isInteger(autoEatThresholdHp)) {
    eligibility = "unresolved";
    safetyReason = "Fractional Auto Eat equality has not been verified.";
  } else {
    eligibility = "idle";
  }
  const isIdleSafe = eligibility === "idle";

  return {
    style: loadout.style,
    loadout,
    hitChance,
    playerDps: netDps,
    effectiveAvgDamagePerHit,
    secondsPerKill: effectiveKillSec,
    enemyMaxHitAfterDr,
    incomingFactor,
    worstIncomingFactor,
    autoEatThresholdHp,
    isIdleSafe,
    eligibility,
    ...(safetyReason ? { safetyReason } : {}),
    afflictionStacks: {
      expectedLower: afflictionExpectedLower,
      expectedUpper: afflictionExpectedUpper,
      reachable: afflictionReachable,
    },
    isViable,
    attackCyclesPerKill: playerCycles,
    damagingHitsPerKill: playerCycles * hitsPerCycle,
    prayerRollsPerKill: playerCycles * prayerLandedHitsPerCycle,
    activeCombatSeconds: activeCombatSec,
    xpPerKill: {
      attack: loadout.style === "melee" && loadout.meleeSubStyle === "Attack" ? directDamage * styleRatio("melvorD:Attack") : 0,
      strength:
        loadout.style === "melee" && (loadout.meleeSubStyle === "Strength" || !loadout.meleeSubStyle)
          ? directDamage * styleRatio("melvorD:Strength")
          : 0,
      defence: loadout.style === "melee" && loadout.meleeSubStyle === "Defence" ? directDamage * styleRatio("melvorD:Defence") : 0,
      hitpoints: hpXpBase,
      ranged: loadout.style === "ranged" ? directDamage * styleRatio("melvorD:Ranged") : 0,
      magic: loadout.style === "magic" ? directDamage * styleRatio("melvorD:Magic") : 0,
      prayer: prayerXpBase,
      slayer: slayerXpBase,
    },
    foodHpPerHour: netFoodHpPerHour,
    prayerPointsPerHour,
    runesPerHour,
    coinEvents: {
      hits: playerCycles * hitsPerCycle,
      firstHits: playerCycles * firstHitsPerCycle,
      enemyHits: (activeCombatSec / enemyAtkSec) * enemyHitsPerTurn,
      enemyFirstHits: (activeCombatSec / enemyAtkSec) * enemyFirstHitsPerTurn,
      damage: directDamage,
      summonAttacks: summonNetDps > 0 ? activeCombatSec / 3 : 0,
      summonDamage: (summonNetDps * activeCombatSec) / numberMultiplier,
      lifestealHits: playerCycles * (loadout.lifestealPct > 0 ? hitsPerCycle : specialLifestealHitsPerCycle),
      lifestealHealing: lifestealPerKill / numberMultiplier,
      regenTicks: regenPerTick > 0 ? regenPerKill / regenPerTick : 0,
      regenHealing: regenPerKill / numberMultiplier,
      playerDrPct: totalDr,
    },
  };
}

/**
 * GP from scheduled kills: coin drops (`kills` only, never non-final dungeon monsters) plus every
 * per-hit, per-damage and per-kill effect. `onTask` is the share of `kills` made on a Slayer task.
 * `extraPct` is GP% beyond the save's live global and combat bonuses.
 */
export function monsterCoinGp(params: {
  snapshot: CompletionSnapshot;
  extraPct: number;
  kills: Record<string, number>;
  onTask?: Record<string, number>;
  fights: readonly ScheduledFight[];
  /** Owned advice does not assume the save's active summoning synergy is equipped. */
  useActiveSummoningSynergy?: boolean;
}): number {
  const { snapshot, extraPct, kills, fights, onTask = {}, useActiveSummoningSynergy = true } = params;
  const b = snapshot.combatGp ?? {};
  const pct = snapshot.globalModifiers.currencyGainPct + (b.combatGainPct ?? 0) + extraPct;
  // CombatManager floors the modified award before adding the flat bonus, not the fight total.
  const paid = (amount: number): number =>
    amount > 0 ? Math.max(0, Math.floor(amount * (1 + pct / 100)) + (b.flatPerReward ?? 0)) : 0;
  // Golbin Thief + Dragon pays +200% drop GP while the monster burns. The condition is absent from live
  // modifiers, so use burn uptime: the Dragon applies a 2.5s Burn on 10% of its attacks, one every 3s.
  const burnChance =
    useActiveSummoningSynergy && snapshot.activeSummoningSynergyKey === "melvorF:Dragon|melvorF:GolbinThief"
      ? 0.1 * (2.5 / 3)
      : 0;
  const dropPct = pct + (b.dropGainPct ?? 0);
  const dropReward = (drop: { min: number; max: number }, gainPct: number): number => {
    const base = meanMonsterDropGp(drop, gainPct, b.flatPerDrop, b.flatPerReward);
    if (!burnChance) return base;
    const burning = meanMonsterDropGp(drop, gainPct + 200, b.flatPerDrop, b.flatPerReward);
    return base + burnChance * (burning - base);
  };
  const millionPct = b.damagePctPerMillionGp
    ? Math.min(Math.max((snapshot.gp / 1e6) * b.damagePctPerMillionGp, b.minDamagePct ?? 0), b.maxDamagePct ?? 0)
    : 0;
  // Skip the event calculation for saves without combat effects.
  const needsFight = [
    b.perHit, b.perHitPerCombatLevel, b.perTaskHitPerResistance, b.whenHitPerResistance, b.damagePct, b.meleeDamagePct,
    b.rangedDamagePct, b.magicDamagePct, b.magicTaskDamagePct, b.summonDamagePct, millionPct, b.lifestealPct, b.regenPct,
  ].some(Boolean);

  let total = 0;
  for (const [id, count] of Object.entries(kills)) {
    const drop = snapshot.monsters[id]?.gpDrop;
    if (!drop) continue;
    const boosted = b.slayerDropGainPct ? Math.min(count, onTask[id] ?? 0) : 0;
    if (count > boosted) total += (count - boosted) * dropReward(drop, dropPct);
    if (boosted) total += boosted * dropReward(drop, dropPct + (b.slayerDropGainPct ?? 0));
  }

  // A single monster can appear in several different loadouts, tiers and scaled waves.
  // Only drop eligibility is shared by monster ID; event rewards follow the scheduled fights.
  if (!needsFight && !b.killEvasionPct && !b.killPerCombatLevel) return total;
  const perEvent = (events: number, sum: number): number => (events > 0 ? events * paid(sum / events) : 0);
  for (const { monster, count, fight, onTask: task } of fights) {
    const evasion = Math.max(monster.evasionMelee, monster.evasionRanged, monster.evasionMagic);
    total += count *
      (paid((evasion * (b.killEvasionPct ?? 0)) / 100) + paid(monster.combatLevel * (b.killPerCombatLevel ?? 0)));
    if (!needsFight) continue;
    const e = fight.coinEvents;
    const stylePct =
      fight.style === "melee" ? b.meleeDamagePct : fight.style === "ranged" ? b.rangedDamagePct : b.magicDamagePct;
    const damagePct =
      (b.damagePct ?? 0) + (stylePct ?? 0) +
      (fight.loadout.slots["melvorD:Weapon"]?.id === "melvorF:Confetti_Crossbow" ? millionPct : 0) +
      (task && fight.style === "magic" ? (b.magicTaskDamagePct ?? 0) : 0);
    const hitFlat = (b.perHit ?? 0) + (task ? (b.perTaskHitPerResistance ?? 0) * monster.damageReductionPct : 0);
    // onHit combines both bonuses in one payout on the first successful strike.
    const firstHitFlat = hitFlat + (b.perHitPerCombatLevel ?? 0) * monster.combatLevel;
    total += count * (
      e.firstHits * paid(firstHitFlat) + (e.hits - e.firstHits) * paid(hitFlat) +
      perEvent(e.hits, (e.damage * damagePct) / 100) +
      e.enemyFirstHits * paid((b.whenHitPerResistance ?? 0) * e.playerDrPct) +
      perEvent(e.lifestealHits, (e.lifestealHealing * (b.lifestealPct ?? 0)) / 100) +
      perEvent(e.regenTicks, (e.regenHealing * (b.regenPct ?? 0)) / 100) +
      perEvent(e.summonAttacks, (e.summonDamage * (b.summonDamagePct ?? 0)) / 100)
    );
  }
  return total;
}

function milestoneLevelsForCombatLevel(
  snapshot: CompletionSnapshot,
  enemyCombatLevel: number
): Partial<Record<string, number>> | undefined {
  const floor = Math.min(99, Math.max(1, Math.round(enemyCombatLevel * 0.38 + 15)));
  const combatIds = [
    "melvorD:Attack",
    "melvorD:Strength",
    "melvorD:Defence",
    "melvorD:Hitpoints",
    "melvorD:Ranged",
    "melvorD:Magic",
    "melvorD:Prayer",
    "melvorD:Slayer",
  ];
  if (combatIds.every((sid) => (snapshot.skills[sid]?.level ?? 1) >= floor)) {
    return undefined;
  }
  const out: Partial<Record<string, number>> = {};
  for (const sid of combatIds) {
    out[sid] = Math.max(snapshot.skills[sid]?.level ?? 1, floor);
  }
  return out;
}

function paretoPruneSlot(
  items: readonly CombatEquipmentItemSnapshot[],
  style: CombatStyle,
  meleeSubStyle: MeleeSubStyle,
  isSlayerTask: boolean,
  isDragonbreath: boolean,
  isStatusCandidate: (item: CombatEquipmentItemSnapshot) => boolean
): CombatEquipmentItemSnapshot[] {
  if (items.length <= 3) return [...items];
  let bestOff: CombatEquipmentItemSnapshot | undefined;
  let bestOffScore = -Infinity;
  let bestDef: CombatEquipmentItemSnapshot | undefined;
  let bestDefScore = -Infinity;
  let bestUtil: CombatEquipmentItemSnapshot | undefined;
  let bestUtilScore = -Infinity;
  for (const it of items) {
    const off = scoreItemOffense(it, style, meleeSubStyle) + (it.specialDamageMultiplier - 1) * 750;
    if (off > bestOffScore) {
      bestOffScore = off;
      bestOff = it;
    }
    const def = scoreItemDefense(it, style);
    if (def > bestDefScore) {
      bestDefScore = def;
      bestDef = it;
    }
    const util =
      (isDragonbreath ? it.dragonBreathReductionPct * 20 : 0) +
      (isSlayerTask ? it.damageToSlayerTasksPct * 10 : 0) +
      it.lifestealPct * 15 +
      (it.bypassSlayerItems ? 500 : 0) +
      it.slayerAreaNegation * 5;
    if (util > bestUtilScore) {
      bestUtilScore = util;
      bestUtil = it;
    }
  }
  const out: CombatEquipmentItemSnapshot[] = [];
  const seen = new Set<string>();
  for (const pick of [bestOff, bestDef, bestUtil]) {
    if (pick && !seen.has(pick.id)) {
      seen.add(pick.id);
      out.push(pick);
    }
  }
  for (const item of items) {
    if (!seen.has(item.id) && isStatusCandidate(item)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function isBetterFight(
  cand: DetailedMonsterFightResult,
  cur: DetailedMonsterFightResult,
  allowManualClears: boolean
): boolean {
  if (cand.isIdleSafe !== cur.isIdleSafe) return cand.isIdleSafe;
  // Partial DOT resistance and lifesteal save food, not time or worst-case safety.
  const faster = cand.secondsPerKill < cur.secondsPerKill - 1e-6;
  const savesFood = Math.abs(cand.secondsPerKill - cur.secondsPerKill) <= 1e-6 &&
    cand.foodHpPerHour < cur.foodHpPerHour;
  if (cand.isIdleSafe) return faster || savesFood;
  if (!allowManualClears) {
    if (cand.enemyMaxHitAfterDr !== cur.enemyMaxHitAfterDr) {
      return cand.enemyMaxHitAfterDr < cur.enemyMaxHitAfterDr;
    }
    return faster || savesFood;
  }
  if (cand.enemyMaxHitAfterDr < cur.enemyMaxHitAfterDr * 0.85) return true;
  if (cur.enemyMaxHitAfterDr < cand.enemyMaxHitAfterDr * 0.85) return false;
  return faster || (cand.enemyMaxHitAfterDr <= cur.enemyMaxHitAfterDr && savesFood);
}

/**
 * Picks optimal style and evaluates fight against a single monster.
 */
export function evaluateBestMonsterFight(params: {
  snapshot: CompletionSnapshot;
  monster: MonsterSnapshot;
  mods: SimModifiers;
  progressionMode?: LoadoutProgressionMode;
  levelOverrides?: Partial<Record<string, number>>;
  allowManualClears?: boolean;
  onSlayerTask?: boolean;
  forcedStyle?: CombatStyle;
}): DetailedMonsterFightResult {
  const {
    snapshot,
    monster,
    mods,
    progressionMode = "milestone",
    levelOverrides,
    allowManualClears = true,
    onSlayerTask = false,
    forcedStyle,
  } = params;
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;

  let fightCache = BEST_FIGHT_CACHE.get(snapshot);
  if (!fightCache) {
    fightCache = new Map<string, DetailedMonsterFightResult>();
    BEST_FIGHT_CACHE.set(snapshot, fightCache);
  }
  const lvlKey = levelOverrides
    ? Object.entries(levelOverrides)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${v}`)
        .join(",")
    : "";
  const fightKey = `${monster.id}|${progressionMode}|${allowManualClears ? 1 : 0}|${onSlayerTask ? 1 : 0}|${forcedStyle ?? ""}|${lvlKey}|${combatModsCacheKey(mods)}`;
  const cachedFight = fightCache.get(fightKey);
  if (cachedFight) return cachedFight;

  const effectiveOverrides =
    levelOverrides ??
    (progressionMode === "milestone"
      ? milestoneLevelsForCombatLevel(snapshot, monster.combatLevel)
      : undefined);

  const isDragonbreath = Boolean(monster.specialSummary?.hasDragonbreath ||
    monster.specialAttacks?.some((attack) => attack.chance > 0 && attack.isDragonbreath));
  const requiredSlayerItemId = monster.slayerAreaItemReq;
  const preferredStyle =
    forcedStyle ?? counterAttackStyle(monster.attackType, snapshot.combat.attackType);

  const tryStyle = (st: CombatStyle, preferDefense: boolean, baseline = false): DetailedMonsterFightResult => {
    const loadout = buildVirtualCombatLoadout({
      snapshot,
      style: st,
      mods,
      progressionMode,
      levelOverrides: effectiveOverrides,
      requiredSlayerItemId,
      preferDragonbreathShield: isDragonbreath,
      preferDefense,
      isSlayerTask: onSlayerTask,
      ...(baseline ? { ownedSupplies: { usePrayer: false, spellPolicy: "basic" as const } } : {}),
    });
    return evaluateDetailedMonsterFight({
      snapshot,
      monster,
      loadout,
      mods,
      maxHpOverride: effectiveOverrides?.["melvorD:Hitpoints"] !== undefined
        ? effectiveOverrides["melvorD:Hitpoints"] * numberMultiplier
        : undefined,
      allowManualClears,
      onSlayerTask,
    });
  };

  let res = tryStyle(preferredStyle, false);
  let preferDefense = false;
  if (!res.isIdleSafe) {
    const baseline = tryStyle(preferredStyle, false, true);
    if (isBetterFight(baseline, res, allowManualClears)) res = baseline;
    if (!res.isIdleSafe) {
      const defensiveBaseline = tryStyle(preferredStyle, true, true);
      if (isBetterFight(defensiveBaseline, res, allowManualClears)) {
        res = defensiveBaseline;
        preferDefense = true;
      }
    }
  }
  if (!res.isIdleSafe && monster.combatLevel >= 100) {
    const defRes = tryStyle(preferredStyle, true);
    if (isBetterFight(defRes, res, allowManualClears)) {
      res = defRes;
      preferDefense = true;
    }
  }

  // Pareto-pruned 1-pass coordinate descent over key gear slots to optimize real TTK + idle safety.
  if (snapshot.combatCatalog) {
    const idx = getCombatIndex(snapshot, preferredStyle);
    const slotMap = progressionMode === "milestone" ? idx.eligibleMilestoneBySlot : idx.eligibleOwnedBySlot;
    const statusOnly = res.isIdleSafe && !monster.isBoss && monster.combatLevel < 100;
    const optSlots = ["melvorD:Weapon", "melvorD:Shield"];
    if (!res.isIdleSafe || monster.isBoss) {
      optSlots.push("melvorD:Helmet", "melvorD:Platebody", "melvorD:Platelegs", "melvorD:Cape");
    }
    optSlots.push("melvorD:Ring", "melvorD:Amulet", "melvorD:Consumable", ...ENHANCEMENT_SLOTS);
    if (monster.specialAttacks?.some(hasDotAttack) || monster.id === "melvorF:LegaranWurm") {
      optSlots.push("melvorD:Gloves");
    }
    if (
      snapshot.combat.passiveSlotUnlocked ||
      (snapshot.dungeons["melvorF:Into_the_Mist"]?.completions ?? 0) > 0 ||
      (progressionMode === "milestone" &&
        (effectiveOverrides?.["melvorD:Slayer"] ?? snapshot.skills["melvorD:Slayer"]?.level ?? 1) >= 85 &&
        (effectiveOverrides?.["melvorD:Hitpoints"] ?? snapshot.skills["melvorD:Hitpoints"]?.level ?? 1) >= 95)
    ) optSlots.push("melvorD:Passive");
    const spells = preferredStyle === "magic" ? snapshot.combatCatalog.spells : undefined;
    const statusSpells = spells?.filter(hasPlayerStatusSpell);
    const statusSpellsByItem = new Map<string, CombatSpellSnapshot[]>();
    for (const spell of statusSpells ?? []) {
      if (!spell.requiredItemId) continue;
      let itemSpells = statusSpellsByItem.get(spell.requiredItemId);
      if (!itemSpells) statusSpellsByItem.set(spell.requiredItemId, itemSpells = []);
      itemSpells.push(spell);
    }
    const isStatusCandidate = (it: CombatEquipmentItemSnapshot) =>
      hasPlayerStatusGear(it, preferredStyle, onSlayerTask) || statusSpellsByItem.has(it.id);
    if (
      statusOnly &&
      !statusSpells?.length &&
      !optSlots.some((slot) => slotMap.get(slot)?.some((it) =>
        (slot !== "melvorD:Weapon" || it.attackType === preferredStyle) && isStatusCandidate(it)
      ))
    ) {
      fightCache.set(fightKey, res);
      return res;
    }
    const lvl = (id: string): number => effectiveOverrides?.[id] ?? snapshot.skills[id]?.level ?? 1;
    const flatHidden = mods.flatHiddenSkillLevel ?? {};
    const effLevels: Record<string, number> = {
      "melvorD:Attack": lvl("melvorD:Attack") + (flatHidden["melvorD:Attack"] ?? 0),
      "melvorD:Strength": lvl("melvorD:Strength") + (flatHidden["melvorD:Strength"] ?? 0),
      "melvorD:Defence": lvl("melvorD:Defence") + (flatHidden["melvorD:Defence"] ?? 0),
      "melvorD:Hitpoints": lvl("melvorD:Hitpoints") + (flatHidden["melvorD:Hitpoints"] ?? 0),
      "melvorD:Ranged": lvl("melvorD:Ranged") + (flatHidden["melvorD:Ranged"] ?? 0),
      "melvorD:Magic": lvl("melvorD:Magic") + (flatHidden["melvorD:Magic"] ?? 0),
      "melvorD:Prayer": lvl("melvorD:Prayer"),
      "melvorD:Slayer": lvl("melvorD:Slayer"),
    };
    const passive = snapshot.combat.passiveModifiers ?? emptyPassive();
    const maxHpOver = effectiveOverrides?.["melvorD:Hitpoints"] !== undefined
      ? effectiveOverrides["melvorD:Hitpoints"] * numberMultiplier
      : undefined;
    const consider = (slots: VirtualCombatLoadout["slots"], spell: CombatSpellSnapshot | undefined) => {
      const loadout = assembleLoadoutStats({
        snapshot, style: preferredStyle, meleeSubStyle: "Strength", progressionMode, effLevels,
        slots, prayers: res.loadout.prayers, spell, mods, passive, preferDefense,
        ownedSupplies: res.loadout.ownedSupplies,
      });
      const fight = evaluateDetailedMonsterFight({
        snapshot, monster, loadout, mods, maxHpOverride: maxHpOver, allowManualClears, onSlayerTask,
      });
      if (isBetterFight(fight, res, allowManualClears)) res = fight;
    };
    // One spell pass, not a product of every spell with every gear candidate.
    if (statusSpells?.length) {
      const equipped = new Set(Object.values(res.loadout.slots).map((item) => item.id));
      for (const spell of statusSpells) {
        if (spell === res.loadout.spell) continue;
        if (canCastSpell(spell, effLevels["melvorD:Magic"]!, progressionMode, snapshot, equipped)) {
          consider(res.loadout.slots, spell);
        }
      }
    }
    const reqSlot = requiredSlayerItemId ? snapshot.combatCatalog.equipment[requiredSlayerItemId]?.validSlots[0] : undefined;
    let slotCache = PRUNED_SLOT_CACHE.get(snapshot);
    if (!slotCache) {
      slotCache = new Map();
      PRUNED_SLOT_CACHE.set(snapshot, slotCache);
    }
    const effLvlKey = Object.values(effLevels).join(",");
    for (const slotId of optSlots) {
      if (reqSlot === slotId && !res.loadout.hasSlayerBypass) continue;
      if (slotId === "melvorD:Shield" && res.loadout.slots["melvorD:Weapon"]?.is2H) continue;
      const pKey = `${progressionMode}|${slotId}|${preferredStyle}|${onSlayerTask ? 1 : 0}|${isDragonbreath ? 1 : 0}|${effLvlKey}`;
      let pruned = slotCache.get(pKey);
      if (!pruned) {
        const rawPool = (slotMap.get(slotId) ?? []).filter(
          (it) =>
            meetsEquipmentRequirements(it, snapshot, effLevels, progressionMode) &&
            (slotId !== "melvorD:Weapon" || it.attackType === preferredStyle)
        );
        pruned = paretoPruneSlot(rawPool, preferredStyle, "Strength", onSlayerTask, isDragonbreath, isStatusCandidate);
        slotCache.set(pKey, pruned);
      }
      for (const candItem of pruned) {
        const curSlots = res.loadout.slots;
        if (curSlots[slotId]?.id === candItem.id) continue;
        if ((statusOnly || slotId === "melvorD:Passive") && !isStatusCandidate(candItem)) continue;
        if (slotId !== "melvorD:Weapon" && !canEquipAlongside(candItem, slotId, curSlots)) continue;
        if (slotId === "melvorD:Weapon" && candItem.is2H && reqSlot === "melvorD:Shield" && !res.loadout.hasSlayerBypass) continue;
        const nextSlots = { ...curSlots, [slotId]: candItem };
        if (slotId === "melvorD:Weapon") {
          if (candItem.is2H) {
            delete nextSlots["melvorD:Shield"];
          } else if (!nextSlots["melvorD:Shield"]) {
            // Restore the best ordinary shield when a candidate replaces a two-handed weapon.
            const shields = (slotMap.get("melvorD:Shield") ?? []).filter((it) =>
              meetsEquipmentRequirements(it, snapshot, effLevels, progressionMode) &&
              canEquipAlongside(it, "melvorD:Shield", nextSlots)
            );
            const score = (it: CombatEquipmentItemSnapshot) =>
              scoreItemOffense(it, preferredStyle, "Strength") +
              (preferDefense ? 4.5 : 0.75) * scoreItemDefense(it, preferredStyle) +
              (onSlayerTask ? it.damageToSlayerTasksPct * 4 : 0) +
              (isDragonbreath ? it.dragonBreathReductionPct * 12 : 0) +
              (it.bypassSlayerItems ? 120 : 0) + it.slayerAreaNegation * 2;
            let shield: CombatEquipmentItemSnapshot | undefined;
            for (const candidate of shields) {
              if (!shield || score(candidate) > score(shield)) shield = candidate;
            }
            if (shield) nextSlots["melvorD:Shield"] = shield;
          }
          // A Poisoned Shortbow cannot inherit bolts from the previous weapon or fire without arrows.
          if (candItem.ammoTypeRequired !== undefined && curSlots["melvorD:Quiver"]?.ammoType !== candItem.ammoTypeRequired) {
            let ammo: CombatEquipmentItemSnapshot | undefined;
            for (const q of slotMap.get("melvorD:Quiver") ?? []) {
              if (q.ammoType !== candItem.ammoTypeRequired || !meetsEquipmentRequirements(q, snapshot, effLevels, progressionMode)) continue;
              if (!ammo || scoreItemOffense(q, preferredStyle, "Strength") > scoreItemOffense(ammo, preferredStyle, "Strength")) ammo = q;
            }
            if (!ammo) continue;
            nextSlots["melvorD:Quiver"] = ammo;
          } else if (candItem.ammoTypeRequired === undefined) {
            delete nextSlots["melvorD:Quiver"];
          }
          if (!canEquipAlongside(candItem, slotId, nextSlots)) continue;
        }
        let spell = res.loadout.spell;
        const unlockedSpells = statusSpellsByItem.get(candItem.id);
        if (!spells || (!spell?.requiredItemId && !unlockedSpells)) {
          consider(nextSlots, spell);
          continue;
        }

        const equipped = new Set(Object.values(nextSlots).map((it) => it.id));
        if (spell?.requiredItemId && !equipped.has(spell.requiredItemId)) {
          const magicDmg = Object.values(nextSlots).reduce((sum, it) => sum + it.magicDamageBonus, 0);
          spell = selectBestSpell(spells, effLevels["melvorD:Magic"]!, progressionMode, snapshot, nextSlots, magicDmg);
        }
        consider(nextSlots, spell);
        // A gear change can unlock a specific status spell without retrying every spell for each item.
        for (const unlocked of unlockedSpells ?? []) {
          if (unlocked !== spell && canCastSpell(unlocked, effLevels["melvorD:Magic"]!, progressionMode, snapshot, equipped)) {
            consider(nextSlots, unlocked);
          }
        }
      }
    }
  }
  fightCache.set(fightKey, res);
  return res;
}

/** Visits the fights in one clear, including affliction scaling and the single drop-eligible wave. */
function forEachDungeonWave(
  snapshot: CompletionSnapshot,
  dungeonId: string,
  visit: (monsterId: string, hpScale: number, final: boolean) => void
): void {
  const ids = snapshot.dungeons[dungeonId]?.monsterIds;
  if (!ids?.length) return;
  const impending = dungeonId === "melvorF:Impending_Darkness";
  if (impending) {
    const areas = [
      "melvorF:UnhallowedWasteland",
      "melvorF:Dark_Waters",
      "melvorF:Perilous_Peaks",
      "melvorF:Shrouded_Badlands",
    ];
    const waves = Object.values(snapshot.monsters).filter((m) => m.slayerAreaId && areas.includes(m.slayerAreaId));
    const bane = snapshot.monsters[ids[ids.length - 1]!] ?? snapshot.monsters["melvorF:Bane"];
    if (bane) waves.push(bane);
    if (waves.length) {
      for (let cycle = 0; cycle < 5; cycle += 1) {
        const hpScale = 1 - cycle * 0.05;
        for (let i = 0; i < waves.length; i += 1) {
          visit(waves[i]!.id, hpScale, cycle === 4 && i === waves.length - 1);
        }
      }
      return;
    }
  }
  // Incomplete snapshots without Slayer areas or Bane use the listed roster.
  for (let i = 0; i < ids.length; i += 1) {
    visit(ids[i]!, impending ? 0.85 : 1, i === ids.length - 1);
  }
}

export interface DungeonClearResult {
  fights: ScheduledFight[];
  dropMonsterId: string | undefined;
  seconds: number;
  allIdleSafe: boolean;
  eligibility: CombatEligibility;
  safetyReason?: string;
  minPlayerDrPct: number;
  worstEnemyHitAfterDr: number;
  xpPerClear: DetailedMonsterFightResult["xpPerKill"];
  foodHpPerClear: number;
  prayerPointsPerClear: number;
  runesPerClear: number;
}

export function evaluateDetailedDungeonClear(params: {
  snapshot: CompletionSnapshot;
  dungeonId: string;
  mods: SimModifiers;
  progressionMode?: LoadoutProgressionMode;
  allowManualClears?: boolean;
}): DungeonClearResult {
  const { snapshot, dungeonId, mods, progressionMode = "milestone", allowManualClears = true } = params;
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;
  let dCache = DUNGEON_CLEAR_CACHE.get(snapshot);
  if (!dCache) {
    dCache = new Map();
    DUNGEON_CLEAR_CACHE.set(snapshot, dCache);
  }
  const dKey = `${dungeonId}|${progressionMode}|${allowManualClears ? 1 : 0}|${combatModsCacheKey(mods)}`;
  const cachedD = dCache.get(dKey);
  if (cachedD) return cachedD;
  const fights: ScheduledFight[] = [];
  let dropMonsterId: string | undefined;
  const d = snapshot.dungeons[dungeonId];
  const emptyXp = { attack: 0, strength: 0, defence: 0, hitpoints: 0, ranged: 0, magic: 0, prayer: 0, slayer: 0 };
  if (!d || d.monsterIds.length === 0) {
    return {
      fights,
      dropMonsterId,
      seconds: 120,
      allIdleSafe: false,
      eligibility: "unresolved",
      safetyReason: "Dungeon wave roster is missing.",
      minPlayerDrPct: 0,
      worstEnemyHitAfterDr: 0,
      xpPerClear: emptyXp,
      foodHpPerClear: 0,
      prayerPointsPerClear: 0,
      runesPerClear: 0,
    };
  }

  const boss = snapshot.monsters[d.monsterIds[d.monsterIds.length - 1]!];
  const anyDragonbreath = d.monsterIds.some((mid) => {
    const monster = snapshot.monsters[mid];
    return monster?.specialSummary?.hasDragonbreath ||
      monster?.specialAttacks?.some((attack) => attack.chance > 0 && attack.isDragonbreath);
  });
  const effectiveOverrides =
    progressionMode === "milestone"
      ? milestoneLevelsForCombatLevel(snapshot, Math.max(boss?.combatLevel ?? 150, d.isGatekeeper ? 260 : 120))
      : undefined;
  const maxHpOver = effectiveOverrides?.["melvorD:Hitpoints"] !== undefined
    ? effectiveOverrides["melvorD:Hitpoints"] * numberMultiplier
    : undefined;

  const isMultiStyleEndgame =
    dungeonId === "melvorF:Into_the_Mist" || dungeonId === "melvorF:Impending_Darkness";

  // Build style loadouts cleanly; multi-phase endgame dungeons switch equipment sets per phase/wave.
  const loadoutsByStyle: Partial<Record<CombatStyle, VirtualCombatLoadout>> = {};
  const getStyleLoadout = (st: CombatStyle, defPref: boolean): VirtualCombatLoadout => {
    const existing = loadoutsByStyle[st];
    if (existing && !defPref) return existing;
    const built = buildVirtualCombatLoadout({
      snapshot,
      style: st,
      mods,
      progressionMode,
      levelOverrides: effectiveOverrides,
      preferDragonbreathShield: anyDragonbreath,
      preferDefense: defPref,
    });
    if (!defPref) loadoutsByStyle[st] = built;
    return built;
  };

  const bossStyle = counterAttackStyle(boss?.attackType ?? "random", snapshot.combat.attackType);
  let primaryLoadout = getStyleLoadout(bossStyle, false);
  if (boss) {
    const bossCheck = evaluateDetailedMonsterFight({
      snapshot,
      monster: boss,
      loadout: primaryLoadout,
      mods,
      maxHpOverride: maxHpOver,
      allowManualClears,
    });
    if (!bossCheck.isIdleSafe) {
      primaryLoadout = getStyleLoadout(bossStyle, true);
      loadoutsByStyle[bossStyle] = primaryLoadout;
    }
  }

  let seconds = 0;
  let allIdleSafe = true;
  let eligibility: CombatEligibility = "idle";
  let safetyReason: string | undefined;
  let worstEnemyHitAfterDr = 0;
  let foodHpPerClear = 0;
  let prayerPointsPerClear = 0;
  let runesPerClear = 0;

  const accumulateWave = (m: MonsterSnapshot, useStyleSwitch: boolean, hpScale = 1): void => {
    const waveStyle = useStyleSwitch
      ? counterAttackStyle(m.attackType, bossStyle)
      : bossStyle;
    let waveLoadout = useStyleSwitch ? getStyleLoadout(waveStyle, d.isGatekeeper) : primaryLoadout;
    const waveMaxHp = maxHpOver ? Math.max(numberMultiplier, Math.round(maxHpOver * hpScale)) : undefined;
    let f = evaluateDetailedMonsterFight({
      snapshot,
      monster: m,
      loadout: waveLoadout,
      mods,
      maxHpOverride: waveMaxHp,
      allowManualClears,
    });
    if (useStyleSwitch && !f.isIdleSafe) {
      waveLoadout = getStyleLoadout(waveStyle, true);
      f = evaluateDetailedMonsterFight({
        snapshot,
        monster: m,
        loadout: waveLoadout,
        mods,
        maxHpOverride: waveMaxHp,
        allowManualClears,
      });
    }
    fights.push({ monster: m, fight: f, count: 1 });
    seconds += f.secondsPerKill;
    if (!f.isIdleSafe) {
      allIdleSafe = false;
      if (eligibility === "idle" || f.eligibility === "unsafe") {
        eligibility = f.eligibility;
        safetyReason = `${m.name}: ${f.safetyReason ?? "Fight is not verified idle."}`;
      }
    }
    worstEnemyHitAfterDr = Math.max(worstEnemyHitAfterDr, f.enemyMaxHitAfterDr);
    emptyXp.attack += f.xpPerKill.attack;
    emptyXp.strength += f.xpPerKill.strength;
    emptyXp.defence += f.xpPerKill.defence;
    emptyXp.hitpoints += f.xpPerKill.hitpoints;
    emptyXp.ranged += f.xpPerKill.ranged;
    emptyXp.magic += f.xpPerKill.magic;
    emptyXp.prayer += f.xpPerKill.prayer;
    emptyXp.slayer += f.xpPerKill.slayer;
    foodHpPerClear += (f.foodHpPerHour * f.secondsPerKill) / 3600;
    prayerPointsPerClear += (f.prayerPointsPerHour * f.secondsPerKill) / 3600;
    runesPerClear += (f.runesPerHour * f.secondsPerKill) / 3600;
  };

  forEachDungeonWave(snapshot, dungeonId, (id, hpScale, final) => {
    if (final) dropMonsterId = id;
    const monster = snapshot.monsters[id];
    if (monster) accumulateWave(monster, isMultiStyleEndgame, hpScale);
    else {
      allIdleSafe = false;
      if (eligibility !== "unsafe") eligibility = "unresolved";
      safetyReason = `Missing dungeon wave: ${id}`;
    }
  });

  if (isMultiStyleEndgame) {
    allIdleSafe = false;
    eligibility = fights.some(({ fight }) => fight.eligibility === "unsafe") ? "unsafe" : "unresolved";
    safetyReason = "Multi-phase event effects and equipment switches are not verified.";
  }
  const result = {
    fights,
    dropMonsterId,
    seconds: Math.max(15, seconds),
    allIdleSafe,
    eligibility,
    ...(safetyReason ? { safetyReason } : {}),
    minPlayerDrPct: primaryLoadout.damageReductionPct,
    worstEnemyHitAfterDr,
    xpPerClear: emptyXp,
    foodHpPerClear,
    prayerPointsPerClear,
    runesPerClear,
  };
  dCache.set(dKey, result);
  return result;
}

export interface CombatGrindCredit {
  earnedXp: {
    attack: number;
    strength: number;
    defence: number;
    hitpoints: number;
    ranged: number;
    magic: number;
    prayer: number;
    slayer: number;
  };
  foodHpUsed: number;
  prayerPointsUsed: number;
  runesUsed: number;
  /** Kills that can drop coins: outside dungeons, plus each clear's last monster. */
  killsByMonster: Record<string, number>;
  /** All scheduled encounters, including non-dropping dungeon waves. */
  fights: ScheduledFight[];
}

/** Adds `count` kills of one monster to a kill tally. */
export function addKills(kills: Record<string, number>, monsterId: string, count: number): void {
  if (count > 0) kills[monsterId] = (kills[monsterId] ?? 0) + count;
}

/** Scale without mutating a cached clear shared by other plans. */
export function addClearFights(credit: CombatGrindCredit, clear: { fights: ScheduledFight[] }, clears: number): void {
  if (clears <= 0) return;
  for (const sample of clear.fights) {
    credit.fights.push(clears === 1 ? sample : { ...sample, count: sample.count * clears });
  }
}

/** Only the final encounter of a dungeon clear can also drop coins. */
export function addDungeonClearKills(
  credit: CombatGrindCredit,
  clear: DungeonClearResult,
  clears: number
): void {
  addClearFights(credit, clear, clears);
  if (clear.dropMonsterId) addKills(credit.killsByMonster, clear.dropMonsterId, clears);
}

/** Adds every tally in `from` to `into`. */
export function mergeKills(into: Record<string, number>, from: Record<string, number>): void {
  for (const [monsterId, count] of Object.entries(from)) addKills(into, monsterId, count);
}

export function emptyCombatGrindCredit(): CombatGrindCredit {
  return {
    earnedXp: {
      attack: 0,
      strength: 0,
      defence: 0,
      hitpoints: 0,
      ranged: 0,
      magic: 0,
      prayer: 0,
      slayer: 0,
    },
    foodHpUsed: 0,
    prayerPointsUsed: 0,
    runesUsed: 0,
    killsByMonster: {},
    fights: [],
  };
}

/** Per-kill task payout diagnostic; eligibility must be checked before offering the fight. */
export function slayerCoinsPerFight(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  monster: MonsterSnapshot,
  fight: DetailedMonsterFightResult,
  currencyPercent: number
): number {
  const passive = snapshot.combat.passiveModifiers ?? emptyPassive();
  const gainPct = (passive.slayerCoinGainPct ?? 0) + mods.slayerCoinGainPct;
  const effectMult = Math.max(0, 1 + gainPct / 100);
  const taskMult = Math.max(0, 1 + (gainPct + passive.slayerTaskCurrencyPct) / 100);
  const baseReward = ((monster.maxHitpoints / (snapshot.numberMultiplier ?? NUMBER_MULTIPLIER)) * currencyPercent) / 10;
  const taskReward = (flatPerLevel: number) =>
    Math.floor((baseReward + flatPerLevel * monster.combatLevel) * taskMult);
  const scPerKill =
    monster.attackType === "melee" ? taskReward(passive.flatSlayerTaskCurrencyMelee) :
    monster.attackType === "ranged" ? taskReward(passive.flatSlayerTaskCurrencyRanged) :
    monster.attackType === "magic" ? taskReward(passive.flatSlayerTaskCurrencyMagic) :
    (taskReward(passive.flatSlayerTaskCurrencyMelee) + taskReward(passive.flatSlayerTaskCurrencyRanged) +
      taskReward(passive.flatSlayerTaskCurrencyMagic)) / 3;
  const { damage, hits, lifestealHealing, lifestealHits } = fight.coinEvents;
  const healingSc = lifestealHits > 0 && passive.slayerCoinLifestealPct
    ? lifestealHits * Math.floor((lifestealHealing / lifestealHits) * passive.slayerCoinLifestealPct / 100 * effectMult)
    : 0;
  const magicSc = fight.style === "magic" && hits > 0 && passive.slayerCoinMagicTaskDamagePct
    ? hits * Math.floor((damage / hits) * passive.slayerCoinMagicTaskDamagePct / 100 * effectMult)
    : 0;
  const hitSc = hits * Math.floor((passive.slayerCoinPerTaskHitPerResistance ?? 0) * monster.damageReductionPct * effectMult);
  return scPerKill + healingSc + magicSc + hitSc;
}

/**
 * Computes Slayer Coins / hour across eligible monsters in the highest unlocked Slayer category.
 */
export function estimateSlayerCoinsPerHour(
  snapshot: CompletionSnapshot,
  mods: SimModifiers,
  slayerLevel: number
): {
  slayerCoinsPerHour: number;
  slayerXpPerHour: number;
  combatXpPerHour: number;
  hpXpPerHour: number;
  prayerXpPerHour: number;
  /** Eligible task encounters weighted by their share of one hour. */
  fightsPerHour: ScheduledFight[];
} {
  const passive = snapshot.combat.passiveModifiers ?? emptyPassive();
  const cats = snapshot.combatCatalog?.slayerCategories ?? [];
  const hasBypass = passive.hasSlayerBypass || mods.hasSlayerBypass || snapshot.combat.hasSlayerBypass;
  const taskTargetUnlocked = (monster: MonsterSnapshot): boolean =>
    monster.slayerLevelReq <= slayerLevel &&
    (!monster.slayerAreaRequiresDungeonId ||
      (snapshot.dungeons[monster.slayerAreaRequiresDungeonId]?.completions ?? 0) > 0) &&
    (!monster.slayerAreaItemReq || hasBypass ||
      Boolean(snapshot.items[monster.slayerAreaItemReq]?.bankQty || snapshot.items[monster.slayerAreaItemReq]?.equipped));
  const unlockedCat = [...cats]
    .filter((c) => !c.filterUnavailable && c.levelReq <= slayerLevel && c.monsterIds.length > 0)
    .sort((a, b) => b.levelReq - a.levelReq)
    .find((category) =>
      category.monsterIds.some((id) => {
        const monster = snapshot.monsters[id];
        return monster !== undefined && taskTargetUnlocked(monster);
      }) && category.monsterIds.every((id) => {
        const monster = snapshot.monsters[id];
        if (!monster) return false;
        if (!taskTargetUnlocked(monster)) return true;
        const fight = evaluateBestMonsterFight({
          snapshot, monster, mods, progressionMode: "milestone", allowManualClears: true, onSlayerTask: true,
        });
        // This aggregate rate has no itemized supply plan; only zero-upkeep fights
        // may be exported here. Current methods can price other independent setups.
        return fight.eligibility === "idle" && fight.enemyMaxHitAfterDr <= 0 &&
          fight.foodHpPerHour <= 0 && fight.prayerPointsPerHour <= 0 && fight.runesPerHour <= 0 &&
          !fight.loadout.usesAmmo && !(fight.loadout.summonTabletsPerHour ?? 0);
      }));

  if (!unlockedCat) {
    return {
      slayerCoinsPerHour: 0, slayerXpPerHour: 0, combatXpPerHour: 0,
      hpXpPerHour: 0, prayerXpPerHour: 0, fightsPerHour: [],
    };
  }

  let totalScHr = 0;
  let totalSlayerXpHr = 0;
  let totalCombatXpHr = 0;
  let totalHpXpHr = 0;
  let totalPrayXpHr = 0;
  const fightsPerHour: ScheduledFight[] = [];
  let count = 0;

  for (const mid of unlockedCat.monsterIds) {
    const m = snapshot.monsters[mid];
    if (!m) {
      return {
        slayerCoinsPerHour: 0, slayerXpPerHour: 0, combatXpPerHour: 0,
        hpXpPerHour: 0, prayerXpPerHour: 0, fightsPerHour: [],
      };
    }
    if (!taskTargetUnlocked(m)) continue;
    const fight = evaluateBestMonsterFight({
      snapshot,
      monster: m,
      mods,
      progressionMode: "milestone",
      allowManualClears: true,
      onSlayerTask: true,
    });
    if (fight.eligibility !== "idle") {
      // Task targets are random; omitting a dangerous target would invent a safer distribution.
      return {
        slayerCoinsPerHour: 0, slayerXpPerHour: 0, combatXpPerHour: 0,
        hpXpPerHour: 0, prayerXpPerHour: 0, fightsPerHour: [],
      };
    }
    const kph = 3600 / fight.secondsPerKill;
    fightsPerHour.push({ monster: m, count: kph, fight, onTask: true });
    count += 1;
    totalScHr += kph * slayerCoinsPerFight(snapshot, mods, m, fight, unlockedCat.currencyPercent);
    totalSlayerXpHr += kph * fight.xpPerKill.slayer;
    totalCombatXpHr += kph * (fight.xpPerKill.attack + fight.xpPerKill.strength + fight.xpPerKill.defence + fight.xpPerKill.ranged + fight.xpPerKill.magic);
    totalHpXpHr += kph * fight.xpPerKill.hitpoints;
    totalPrayXpHr += kph * fight.xpPerKill.prayer;
  }

  if (count === 0) {
    return {
      slayerCoinsPerHour: 0, slayerXpPerHour: 0, combatXpPerHour: 0,
      hpXpPerHour: 0, prayerXpPerHour: 0, fightsPerHour: [],
    };
  }

  for (const sample of fightsPerHour) sample.count /= count;
  return {
    fightsPerHour,
    slayerCoinsPerHour: totalScHr / count,
    slayerXpPerHour: totalSlayerXpHr / count,
    combatXpPerHour: totalCombatXpHr / count,
    hpXpPerHour: totalHpXpHr / count,
    prayerXpPerHour: totalPrayXpHr / count,
  };
}

/**
 * Bound all positive integer damage partitions, even physically unreachable ones.
 * Only the first attempt and the retry after a miss have conditional times here;
 * neither is a predicted level arrival. See combat-xp-observations.md.
 */
function plantMeleeBoundary(snapshot: CompletionSnapshot, style: string, name: string): string | undefined {
  const plant = snapshot.monsters["melvorD:Plant"];
  const skill = snapshot.skills[`melvorD:${name}`];
  if (!plant || plant.maxHitpoints !== 20 || !skill || skill.level >= BASE_GAME_SKILL_CAP ||
      !Number.isFinite(skill.xp) || skill.xp < 0 || (snapshot.numberMultiplier ?? NUMBER_MULTIPLIER) !== 10) {
    return undefined;
  }
  const threshold = xpForLevel(skill.level + 1);
  if (skill.xp > threshold) return undefined;
  const lower = [skill.xp];
  const upper = [skill.xp];
  let firstHitNeeded: number | undefined;
  for (let damage = 1; damage <= 20; damage += 1) {
    if (firstHitNeeded === undefined && skill.xp + (damage / 10) * 4 > threshold) firstHitNeeded = damage;
    let min = Infinity;
    let max = -Infinity;
    for (let hit = 1; hit <= damage; hit += 1) {
      const award = (hit / 10) * 4;
      min = Math.min(min, lower[damage - hit]! + award);
      max = Math.max(max, upper[damage - hit]! + award);
    }
    lower.push(min);
    upper.push(max);
  }
  const result = lower[20]! > threshold ? "crosses" :
    upper[20]! <= threshold ? "does not cross" : "may or may not cross";
  const bound = `If unboosted ${style} alone removes a fresh Plant's 20 HP without healing, ${name} ${result} level ${skill.level + 1} by kill end.`;
  const { combat } = snapshot;
  if (firstHitNeeded === undefined || snapshot.gamemodeId !== "melvorD:Standard" ||
      combat.attackType !== "melee" || combat.attackIntervalMs !== 4000 || combat.monsterRespawnMs !== 3000 ||
      plant.attackIntervalMs !== 2400 || combat.maxHit < firstHitNeeded || skill.xpModPct ||
      snapshot.activeSummoningSynergyKey) return bound;
  for (const id in snapshot.items) if (snapshot.items[id]!.equipped) return bound;
  const first = (combat.monsterRespawnMs + combat.attackIntervalMs) / 1000;
  const retry = first + combat.attackIntervalMs / 1000;
  return `${bound} Unarmed, the first hit needs at least ${firstHitNeeded} damage to cross. ` +
    `From selection: first attempt at ${first}s, retry at ${retry}s if it misses. Neither is an expected training time.`;
}

/**
 * Combat completion diagnostics. Untimed or expected grind XP cannot establish
 * training transitions; upkeep from independently supplied grinds stays separate.
 */
export function simulateCombatCompletion(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  grindCredit?: CombatGrindCredit;
}): CombatCompletionSimulation {
  const { snapshot, mods, grindCredit = emptyCombatGrindCredit() } = params;
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;
  const blockers: string[] = [];
  // The first award beyond a bracket and its timing are not established by mean rates.
  if (["Attack", "Strength", "Defence", "Ranged", "Magic", "Hitpoints", "Prayer", "Slayer"].some((name) => {
    const skill = snapshot.skills[`melvorD:${name}`];
    return skill !== undefined && skill.level < BASE_GAME_SKILL_CAP;
  })) {
    blockers.push("Combat XP bracket crossings and final awards are not verified.");
    for (const [style, name] of [["Stab", "Attack"], ["Slash", "Strength"], ["Block", "Defence"]] as const) {
      const boundary = plantMeleeBoundary(snapshot, style, name);
      if (boundary) blockers.push(boundary);
    }
  }

  const ownedLoadouts: Record<CombatStyle, VirtualCombatLoadout> = {
    melee: buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "owned" }),
    ranged: buildVirtualCombatLoadout({ snapshot, style: "ranged", mods, progressionMode: "owned" }),
    magic: buildVirtualCombatLoadout({ snapshot, style: "magic", mods, progressionMode: "owned" }),
  };
  const milestoneLoadouts: Record<CombatStyle, VirtualCombatLoadout> = {
    melee: buildVirtualCombatLoadout({ snapshot, style: "melee", mods, progressionMode: "milestone" }),
    ranged: buildVirtualCombatLoadout({ snapshot, style: "ranged", mods, progressionMode: "milestone" }),
    magic: buildVirtualCombatLoadout({ snapshot, style: "magic", mods, progressionMode: "milestone" }),
  };

  // Expected grind XP and average rates cannot establish an ordered award or
  // crossing. Keep the raw distances as diagnostics, not spendable credit.
  const remainingXpBySkill: Record<string, number> = {};
  for (const name of ["Attack", "Strength", "Defence", "Ranged", "Magic", "Hitpoints", "Prayer", "Slayer"]) {
    const id = `melvorD:${name}`;
    const skill = snapshot.skills[id];
    if (skill) remainingXpBySkill[id] = xpRemaining(skill.xp, BASE_GAME_SKILL_CAP);
  }
  const bySkillHours: Record<string, number> = {};
  const xpSegments: CombatXpSegment[] = [];
  const killsByMonster: Record<string, number> = {};
  const onTaskKillsByMonster: Record<string, number> = {};
  const trainingFights: ScheduledFight[] = [];
  const slayerRates = estimateSlayerCoinsPerHour(snapshot, mods, snapshot.skills["melvorD:Slayer"]?.level ?? 1);

  // These are separately supplied grind diagnostics, not invented training use.
  const grossFoodHp = grindCredit.foodHpUsed;
  const grossPrayerPts = grindCredit.prayerPointsUsed;
  const grossRunes = grindCredit.runesUsed;

  // Deduct existing banked food HP, banked runes, and current player prayer points from combat upkeep.
  const cook = snapshot.skills["melvorD:Cooking"];
  const foodHealByItemId = new Map<string, number>();
  for (const act of cook?.masteryActions ?? []) {
    if (act.healsFor && act.healsFor > 0) {
      if (act.productId) foodHealByItemId.set(act.productId, act.healsFor * numberMultiplier);
      if (act.perfectProductId) foodHealByItemId.set(act.perfectProductId, act.healsFor * numberMultiplier * 1.1);
    }
  }
  let bankedFoodHp = 0;
  let bankedRunes = 0;
  for (const it of Object.values(snapshot.items)) {
    if (it.bankQty <= 0) continue;
    const heal = foodHealByItemId.get(it.id);
    if (heal !== undefined) bankedFoodHp += it.bankQty * heal;
    if (it.type === "Rune" || it.id.endsWith("_Rune")) bankedRunes += it.bankQty;
  }
  const totalFoodHp = Math.max(0, grossFoodHp - bankedFoodHp);
  const totalPrayerPts = Math.max(0, grossPrayerPts - Math.max(0, snapshot.combat.prayerPoints ?? 0));
  // Clamped to [0, 60] the discount's range is [0.7, 1]; the /200 scale and 60 cap are
  // unevidenced heuristics (astrology refs state only "+1% elemental runes from standard runes").
  const elementalRuneDiscount = 1 - Math.min(60, Math.max(0, mods.elementalRuneChancePct)) / 200;
  const totalRunes = Math.max(0, grossRunes * elementalRuneDiscount - bankedRunes);

  // Convert net consumables used into realistic prep hours scaled by live Cooking, Prayer, and Runecrafting efficiency.
  const fish = snapshot.skills["melvorD:Fishing"];
  const cookDbl = 1 + Math.min(100, Math.max(0, (cook?.doublingPct ?? 0) + mods.globalDoublingPct + (mods.skillDoublingBonusPct["melvorD:Cooking"] ?? 0))) / 100;
  const fishDbl = 1 + Math.min(100, Math.max(0, (fish?.doublingPct ?? 0) + mods.globalDoublingPct + (mods.skillDoublingBonusPct["melvorD:Fishing"] ?? 0))) / 100;
  const cookPres = cook
    ? effectivePreservationRatio(
        cook.preservationPct + mods.globalPreservationPct + (mods.skillPreservationBonusPct["melvorD:Cooking"] ?? 0),
        cook.preservationCapPct - BASE_PRESERVATION_CAP_PCT,
        false
      )
    : 0;
  const foodSaveMult = 1 + Math.max(0, mods.foodSavingPct) / 100;
  // Passive Cooking (up to 2 slots at 5x interval = +40% extra food output while actively Cooking, no doubling/perfect).
  const passiveCookSlots = Math.max(0, Math.min(2, cook?.cookingPassiveSlotsUnlocked ?? 0));
  const passiveCookYieldMult = 1 + passiveCookSlots * 0.2;
  const fishActByProduct = new Map<string, NonNullable<typeof fish>["masteryActions"][number]>();
  for (const fa of fish?.masteryActions ?? []) {
    if (fa.productId) fishActByProduct.set(fa.productId, fa);
  }
  let bestFoodHpPerHour = 0;
  if (cook) {
    const cookCap = Math.max(cook.level, 80);
    for (const act of cook.masteryActions) {
      if (act.levelReq > cookCap || !act.healsFor || act.healsFor <= 0) continue;
      const cookSec =
        act.currentIntervalMs !== undefined
          ? Math.max(0.25, (act.currentIntervalMs * (1 + (mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Cooking"] ?? 0)) / 100)) / 1000)
          : Math.max(0.25, (act.baseIntervalMs * Math.max(0.25, 1 + (cook.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Cooking"] ?? 0)) / 100)) / 1000);
      let rawFishSec = 0;
      const rawInp = act.inputs[0];
      const fAct = rawInp && fish ? fishActByProduct.get(rawInp.itemId) : undefined;
      if (rawInp && fAct && fish) {
        const fSec =
          fAct.currentIntervalMs !== undefined
            ? Math.max(0.25, (fAct.currentIntervalMs * (1 + (mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Fishing"] ?? 0)) / 100)) / 1000)
            : Math.max(0.25, (fAct.baseIntervalMs * Math.max(0.25, 1 + (fish.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Fishing"] ?? 0)) / 100)) / 1000);
        rawFishSec = (fSec * rawInp.quantity * (1 - cookPres)) / Math.max(1, (fAct.productQty || 1) * fishDbl);
      }
      const successFrac = cookingActionSuccessRatio(act, (mods.successfulCookChancePct ?? 0) -
        (snapshot.activeCookingGloveCharges ? COOKING_GLOVE_BONUS_PCT : 0),
        snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig");
      if (successFrac === undefined) continue;
      const perfFrac = perfectCookRatio(act, mods.perfectCookChancePct);
      const effHeal = act.healsFor * numberMultiplier * (1 + 0.1 * perfFrac);
      const hpPerHr =
        (effHeal * Math.max(1, act.productQty) * successFrac * cookDbl * passiveCookYieldMult * foodSaveMult * 3600) /
        Math.max(0.25, cookSec + rawFishSec);
      if (hpPerHr > bestFoodHpPerHour) bestFoodHpPerHour = hpPerHr;
    }
  }
  const foodHpPerPrepHour = bestFoodHpPerHour > 0 ? bestFoodHpPerHour : 1_200_000 * cookDbl * foodSaveMult;
  const foodPrepHours = totalFoodHp / foodHpPerPrepHour;

  const rc = snapshot.skills["melvorD:Runecrafting"];
  const mng = snapshot.skills["melvorD:Mining"];
  const rcDbl = 1 + Math.min(100, Math.max(0, (rc?.doublingPct ?? 0) + mods.globalDoublingPct + (mods.skillDoublingBonusPct["melvorD:Runecrafting"] ?? 0))) / 100;
  const rcFlatAdd = mods.skillFlatAdditionalPrimaryQty["melvorD:Runecrafting"] ?? 0;
  const rcPres = rc
    ? effectivePreservationRatio(
        rc.preservationPct + mods.globalPreservationPct + (mods.skillPreservationBonusPct["melvorD:Runecrafting"] ?? 0),
        rc.preservationCapPct - BASE_PRESERVATION_CAP_PCT,
        false
      )
    : 0;
  const essAct = mng?.masteryActions.find((a) => a.id === "melvorD:Rune_Essence" || a.productId === "melvorD:Rune_Essence");
  const mngDbl = mng && essAct ? actionDoublingMultiplier(mng, essAct, mods) : 1;
  const essIntervalSec = essAct && mng
    ? essAct.currentIntervalMs !== undefined
      ? Math.max(0.25, (essAct.currentIntervalMs * (1 + (mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Mining"] ?? 0)) / 100)) / 1000)
      : Math.max(0.25, (essAct.baseIntervalMs * Math.max(0.25, 1 + (mng.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Mining"] ?? 0)) / 100)) / 1000)
    : 0;
  const runeRates: number[] = [];
  if (rc) {
    const rcCap = Math.max(rc.level, 80);
    const rcQtyPctScale = 1 + ((rc.primaryQtyPct ?? 0) + (mods.skillAdditionalProductPct["melvorD:Runecrafting"] ?? 0)) / 100;
    for (const act of rc.masteryActions) {
      if (act.levelReq > rcCap || !act.productId) continue;
      const isRune = snapshot.items[act.productId]?.type === "Rune" || act.productId.endsWith("_Rune");
      if (!isRune) continue;
      const craftSec =
        act.currentIntervalMs !== undefined
          ? Math.max(0.25, (act.currentIntervalMs * (1 + (mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Runecrafting"] ?? 0)) / 100)) / 1000)
          : Math.max(0.25, (act.baseIntervalMs * Math.max(0.25, 1 + (rc.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Runecrafting"] ?? 0)) / 100)) / 1000);
      const essQty = act.inputs.find((i) => i.itemId === "melvorD:Rune_Essence")?.quantity ?? 0;
      const essSec = essQty > 0 && essAct ? (essIntervalSec * essQty * (1 - rcPres)) / Math.max(1, (essAct.productQty || 1) * mngDbl) : 0;
      // Melvor Runecrafting Mastery grants +1 base rune every 15 mastery levels (up to +6 at M90+, +7 at M99).
      const masteryBonusRunes = Math.floor(Math.max(1, act.masteryLevel) / 15);
      const runesOut =
        ((Math.max(1, act.productQty) + masteryBonusRunes + (rc.flatPrimaryQty ?? 0) + (mods.skillFlatBasePrimaryQty["melvorD:Runecrafting"] ?? 0)) *
          rcQtyPctScale +
          Math.max(0, rcFlatAdd)) *
        rcDbl;
      runeRates.push((runesOut * 3600) / Math.max(0.25, craftSec + essSec));
    }
  }
  runeRates.sort((a, b) => b - a);
  const topRuneRates = runeRates.slice(0, 3);
  const runesPerPrepHour =
    topRuneRates.length > 0
      ? topRuneRates.reduce((a, b) => a + b, 0) / topRuneRates.length
      : 14_000 * rcDbl * (1 + Math.max(0, rcFlatAdd) / 10);
  const runePrepHours = totalRunes / runesPerPrepHour;

  const slayerResupplyPrayPerHr = slayerRates.slayerCoinsPerHour * 0.5;
  const skelFishAct = fish?.masteryActions.find((a) => a.id === "melvorD:Raw_Skeleton_Fish" || a.productId === "melvorD:Raw_Skeleton_Fish");
  let skelFishPrayPerHr = 0;
  if (skelFishAct && fish && fish.level >= skelFishAct.levelReq && snapshot.fishingSecretAreaUnlocked) {
    const area = fishingAreaForAction(snapshot, skelFishAct);
    const chances = area && fishingAreaAccessible(snapshot, area)
      ? fishingActionChances(snapshot, fish, skelFishAct, area,
          snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct)
      : undefined;
    if (chances) {
      const skelSec = effectiveActionIntervalMs(fish, skelFishAct, mods,
        snapshot.globalModifiers.halveSkillInterval, { globalMods: snapshot.globalModifiers }) / 1000;
      skelFishPrayPerHr = 3 * actionOutputQuantity(fish, skelFishAct, mods) * chances.fish * 3600 / skelSec;
    }
  }
  // Alt Magic Blessed Offering (Magic 56+): 4 Holy Dust (24 prayer pts) per 2s cast, minus rune craft time (~32k pts/hr).
  const magLvl = snapshot.skills["melvorD:Magic"]?.level ?? 1;
  const blessedOfferingPrayPerHr = magLvl >= 56 ? (24 * 1800) / (1 + (5 * 1800) / Math.max(5_000, runesPerPrepHour)) : 0;
  const prayPtsPerPrepHour = Math.max(10_000, slayerResupplyPrayPerHr, skelFishPrayPerHr, blessedOfferingPrayPerHr);
  const prayPrepHours = totalPrayerPts / prayPtsPerPrepHour;

  if (grossFoodHp > 0 || grossRunes > 0 || grossPrayerPts > 0) {
    blockers.push("Combat food, rune and prayer resupply rates are not individually verified.");
  }
  return {
    blockers,
    combatSkillsHours: 0,
    bySkillHours,
    xpSegments,
    remainingXpBySkill,
    slayerCoinsPerHour: slayerRates.slayerCoinsPerHour,
    killsByMonster,
    trainingFights,
    onTaskKillsByMonster,
    upkeepHours: foodPrepHours + runePrepHours + prayPrepHours,
    ownedLoadouts,
    milestoneLoadouts,
  };
}

const COMBAT_SKILL_IDS: Record<string, true> = {
  "melvorD:Attack": true, "melvorD:Strength": true, "melvorD:Defence": true,
  "melvorD:Ranged": true, "melvorD:Magic": true, "melvorD:Hitpoints": true,
  "melvorD:Prayer": true, "melvorD:Slayer": true,
};

export interface CombatSkillArrival {
  /** Hours until the skill's XP crosses `targetLevel` along the deterministic remaining combat sequence. */
  hours: number;
  /** True when the target is crossed by XP earned concurrently during remaining combat (no solo training first). */
  duringCombat: boolean;
}

/** Return zero for an attained combat level; future hit and grind timing remains unavailable. */
export function combatSkillArrival(
  sim: CombatCompletionSimulation,
  snapshot: CompletionSnapshot,
  skillId: string,
  targetLevel: number = BASE_GAME_SKILL_CAP,
  creditedGrindHours: number = 0
): CombatSkillArrival | undefined {
  const sk = snapshot.skills[skillId];
  if (!sk || !Object.hasOwn(COMBAT_SKILL_IDS, skillId)) return undefined;
  if (sk.level >= targetLevel) return { hours: 0, duringCombat: true };
  // Segment totals and expected grind credit do not locate an actual hit.
  return undefined;
}
