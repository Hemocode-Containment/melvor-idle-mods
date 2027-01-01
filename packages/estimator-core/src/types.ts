import type { CaveFishDiscovery } from "./cave-fish-discovery.ts";
import type { CombatXpSegment } from "./combat-sim.ts";

export type HintMetric = "netTimeSaved" | "roi";
export type SimulationFidelity = "auto" | "full" | "fast";

export interface EstimatorConfig {
  enabled: boolean;
  allowManualBossClears: boolean;
  dailyUptimeHours: number;
  defaultHintMetric: HintMetric;
  roadmapOrder?: HintMetric;
  simulationFidelity?: SimulationFidelity;
  /**
   * Working-time limit in ms for each advice phase and each press of a skill's deep search;
   * omitted or non-finite means no limit.
   */
  searchBudgetMs?: number;
  /**
   * Provisional effort switch: false loads no unlock detours (Max Skillcape included).
   * Remove it with its checkbox once the timing report measures detours under one minute.
   */
  routeDetours?: boolean;
}

export const DEFAULT_ESTIMATOR_CONFIG: EstimatorConfig = {
  enabled: true,
  allowManualBossClears: true,
  dailyUptimeHours: 24,
  defaultHintMetric: "netTimeSaved",
  roadmapOrder: "roi",
  simulationFidelity: "auto",
};

export interface NavTarget {
  kind: "skill" | "shop" | "combat" | "dungeon" | "slayer" | "township";
  skillId?: string;
  pageId?: string;
  label: string;
}

export interface ExpectedHours {
  expectedHours: number;
}

export interface ModEffectSpec {
  modifierId: string;
  value: number;
  skillId?: string;
  currencyId?: string;
  categoryId?: string;
  actionId?: string;
  itemId?: string;
  damageTypeId?: string;
  realmId?: string;
  subcategoryId?: string;
  effectGroupId?: string;
}

export interface SpecialAttackSpec {
  id?: string;
  chance: number;
  attackCount: number;
  attackIntervalMs: number;
  cantMiss: boolean;
  lifestealPct: number;
  isDragonbreath: boolean;
  stunChance: number;
  stunTurns: number;
  healPct: number;
  damageEntries: Array<{
    kind: string;
    minPct: number;
    maxPct: number;
    fixedValue: number;
    roll: boolean;
    character: string;
  }>;
}

/** One selectable recipe cost/yield pair, e.g. Fletching Arrow Shaft log choices. */
export interface MasteryActionAlternativeCost {
  itemCosts: Array<{ itemId: string; quantity: number }>;
  quantityMultiplier: number;
}

export interface MasteryActionSnapshot {
  id: string;
  name: string;
  levelReq: number;
  masteryLevel: number;
  masteryXp: number;
  baseIntervalMs: number;
  baseXp: number;
  productId?: string;
  productQty: number;
  inputs: Array<{ itemId: string; quantity: number }>;
  /** Original modifiers stay anchored to these values when projected mastery or pool XP changes. */
  capturedMasteryLevel?: number;
  capturedPoolPct?: number;
  /** Base Summoning ingredients: choose one per batch. Empty means no item alternative; absent means unknown. */
  nonShardOptions?: Array<{ itemId: string; quantity: number }>;
  /** Selectable recipe input/yield alternatives for actions such as Fletching. */
  alternativeCosts?: MasteryActionAlternativeCost[];
  /** Fixed, undiscounted Summoning currency costs, separate from shards and alternatives. */
  currencyCosts?: Array<{ currencyId: string; quantity: number }>;
  /** Active changes to this Smithing recipe. Unverified costs are not usable. */
  smithingModifiers?: {
    /** The captured inputs already include the verified equipped cape discount. */
    pricedCape?: boolean;
    coalCostPct: number;
    flatCoalCost: number;
    removeCoalCosts: boolean;
    skillCostReductionPct: number;
    itemCostModified: boolean;
    additionalProductChancePct: number;
  };
  /** Current Summoning reductions before caps, including applicable mastery levels and pool bonuses. */
  summoningCostModifiers?: {
    shardCostReductionPct: number;
    nonShardCostReductionPct: number;
    /** Signed change to the rounded shard cost: negative values reduce it. */
    flatShardCost: number;
    disableNonShardItemReduction?: boolean;
  };
  category?: string;
  /** Thieving NPC perception & GP. */
  perception?: number;
  /** Mining rock respawn interval. */
  respawnMs?: number;
  /** Farming growth duration in ms. */
  growthMs?: number;
  /** Live modified interval (ms) at the action's current mastery level. */
  currentIntervalMs?: number;
  /** Unmodified Fishing timer bounds and the action-scoped modifiers before rounding. */
  fishingInterval?: { minMs: number; maxMs: number; modifierPct: number; flatMs: number };
  /** Herblore potion tier item ids (I..IV). */
  potionIds?: string[];
  /** Live Thieving max currency GP & expected loot GP per pickpocket. */
  maxCurrencyGp?: number;
  expectedLootGp?: number;
  /** Thieving-only GP% for this NPC, on top of global GP%. */
  thievingGpGainPct?: number;
  /** Flat Thieving GP added to the roll before percentage bonuses. */
  thievingFlatGp?: number;
  /** Flat currency reward added after percentage bonuses and rounding. */
  thievingFlatRewardGp?: number;
  thievingMinGpPct?: number;
  /** Agility obstacle GP bonuses from live modifiers, excluding the global GP% share. */
  agilityGpGainPct?: number;
  agilityFlatGp?: number;
  /** Mining rock gives gems. */
  giveGems?: boolean;
  /** Cooking food base healing (unscaled). */
  healsFor?: number;
  perfectProductId?: string;
  perfectChancePct?: number;
  /** Farming seed cost. */
  seedCostQty?: number;
  seedItemId?: string;
  /** Summoning tier (1..3). */
  tier?: number;
  /** Firemaking bonfire XP bonus (%). */
  bonfireXpBonusPct?: number;
  /** Uncapped active Cooking success before the recipe's own mastery contribution. */
  cookingBaseSuccessPct?: number;
  perfectCookingEnabled?: boolean;
  /** Cooking recipe live success chance (%) after the cap. */
  successChancePct?: number;
  hasMastery?: boolean;
}

export interface SkillSnapshot {
  id: string;
  name: string;
  level: number;
  virtualLevel: number;
  xp: number;
  unlocked: boolean;
  isCombat: boolean;
  hasMastery: boolean;
  masteryPoolXp: number;
  baseMasteryPoolCap: number;
  effectiveMasteryPoolCap: number;
  masteryActions: MasteryActionSnapshot[];
  /** Skill-specific modifiers resolved from current game state. */
  xpModPct: number;
  masteryXpModPct: number;
  intervalModPct: number;
  flatIntervalModMs: number;
  preservationPct: number;
  preservationCapPct: number;
  doublingPct: number;
  flatPrimaryQty: number;
  primaryQtyPct: number;
  /** Captured Fishing primary-catch effects, distinct from random item doubling. */
  fishingDoubleItems?: boolean;
  fishingAdditionalPrimaryPct?: number;
  petLocationChancePct: number;
  /** Realm-wide mastery counts used by the game's mastery XP formula (include loaded expansion actions). */
  realmTotalMasteryActions: number;
  realmUnlockedMasteryActions: number;
  realmCurrentMasteryLevels: number;
  /** One skill-level requirement per mastery action in the active realm, when the full set is known. */
  realmMasteryUnlockLevels?: readonly number[];
  /** Chance (%) per action of rolling a Mastery Token. */
  masteryTokenChancePct: number;
  /**
   * Live `SkillWithMastery.masteryModifiedInterval` (ms) when the skill defines it as a constant
   * (v1.3.1: Smithing 1700, Fletching 1300, Crafting 1650, Runecrafting 1700, Herblore 1700,
   * Summoning 4850). Firemaking and Cooking derive it from the selected recipe, so it is absent
   * for them and their per-action formulas apply.
   */
  masteryModifiedIntervalMs?: number;
  /** Live mastery pool bonuses for this skill. */
  poolBonuses?: Array<{ percent: number; modifiers: ModEffectSpec[] }>;
  /** Live Thieving base stun interval (ms). */
  baseStunIntervalMs?: number;
  /** Live Cooking unlocked passive cooking slots (0..2). */
  cookingPassiveSlotsUnlocked?: number;
}

export interface DropSourceSnapshot {
  kind: "skill" | "monster" | "dungeon" | "stronghold" | "chest" | "shop" | "upgrade" | "townshipTask" | "special";
  sourceId: string;
  sourceName: string;
  probability: number;
  quantity: number;
  /** For shop purchases. */
  gpCost?: number;
  slayerCoinCost?: number;
  /** For upgrades / crafting. */
  inputs?: Array<{ itemId: string; quantity: number }>;
  /** Skill / dungeon / slayer level or clear requirements. */
  requiresSkillId?: string;
  requiresLevel?: number;
  requiresDungeonId?: string;
  requiresDungeonCount?: number;
  requiresSlayerTasks?: number;
  requiresTownshipTasks?: number;
  requiresTownshipBuildings?: number;
}

export interface BaseItemSnapshot {
  id: string;
  name: string;
  discovered: boolean;
  bankQty: number;
  equipped: boolean;
  /** Owned through an equipment set, but not worn in the selected set. */
  inactiveSetOnly?: boolean;
  sellsForGp: number;
  type: string;
  category: string;
  sources: DropSourceSnapshot[];
  /** Live parsed modifiers on this item (populated once in StaticBaseCatalog). */
  modifiers?: ModEffectSpec[];
}

export interface MonsterSpecialSummary {
  /** Expected damage multiplier per enemy turn relative to average base hit (0.5 * (min + max)). */
  expectedDamageMultiplier: number;
  /** Peak raw enemy hit in a single turn before player DR (accounting for fixed % / multi-hit / stun danger). */
  peakRawHit: number;
  /** Whether any attack in the monster's pool deals Dragonbreath damage. */
  hasDragonbreath: boolean;
  /** Average fraction of enemy Max HP healed per enemy attack turn. */
  healPerTurnPct: number;
  /** Average turns lost by player per enemy attack turn due to stun/sleep/freeze effects. */
  playerSkipRatio: number;
}

export interface SlayerAreaEffectSnapshot {
  accuracyPct: number;
  evasionPct: number;
  magicEvasionIfNotMagicPct: number;
  attackIntervalPct: number;
  prayerCostPct: number;
  autoEatEfficiencyPct: number;
  hpRegenPct: number;
  enemyHealEveryNTurns?: { turns: number; pct: number };
}

/** Combat GP modifiers beyond the global GP% share. Absent values are zero. */
export interface CombatGpBonuses {
  /** GP% on every combat payout. */
  combatGainPct?: number;
  /** Extra GP% on monster drops, always and on a Slayer task. */
  dropGainPct?: number;
  slayerDropGainPct?: number;
  flatPerDrop?: number;
  /** Added to every payout, including each per-hit one. */
  flatPerReward?: number;
  perHit?: number;
  perHitPerCombatLevel?: number;
  /** On a Slayer task, per 1% of the monster's damage reduction. */
  perTaskHitPerResistance?: number;
  /** When hit, per 1% of the player's damage reduction. */
  whenHitPerResistance?: number;
  /** Percentages of damage dealt that are paid as GP. */
  damagePct?: number;
  meleeDamagePct?: number;
  rangedDamagePct?: number;
  magicDamagePct?: number;
  magicTaskDamagePct?: number;
  summonDamagePct?: number;
  /** Damage% per 1M GP held, clamped to the min/max below. */
  damagePctPerMillionGp?: number;
  minDamagePct?: number;
  maxDamagePct?: number;
  lifestealPct?: number;
  regenPct?: number;
  killEvasionPct?: number;
  killPerCombatLevel?: number;
}

export interface MonsterSnapshot {
  id: string;
  name: string;
  combatLevel: number;
  killCount: number;
  isBoss: boolean;
  canSlayer?: boolean;
  maxHitpoints: number;
  attackType: "melee" | "ranged" | "magic" | "random";
  maxHit: number;
  attackIntervalMs: number;
  evasionMelee: number;
  evasionRanged: number;
  evasionMagic: number;
  accuracy: number;
  damageReductionPct: number;
  slayerLevelReq: number;
  inSlayerArea: boolean;
  slayerAreaId?: string;
  slayerAreaItemReq?: string;
  slayerAreaRequiresDungeonId?: string;
  slayerAreaRequiresShopId?: string;
  slayerAreaEffect?: SlayerAreaEffectSnapshot;
  dungeonId?: string;
  strongholdId?: string;
  specialSummary?: MonsterSpecialSummary;
  magicLevel?: number;
  minHit?: number;
  passives?: ModEffectSpec[];
  specialAttacks?: SpecialAttackSpec[];
  /** Coin range per kill; absent when the monster is only fought where no coins drop. */
  gpDrop?: { min: number; max: number };
  dropItems: Array<{ itemId: string; probability: number; quantity: number }>;
}

export interface StrongholdSnapshot {
  id: string;
  name: string;
  monsterIds: string[];
  petId?: string;
  superiorDamageBonusPct?: number;
  tierRequiredItems?: {
    standard: string[];
    augmented: string[];
    superior: string[];
  };
  superiorPassives?: ModEffectSpec[];
}

export interface SummoningMarkDetail {
  id: string;
  tier: number;
  count: number;
  skillIds: string[];
  levelReq: number;
  tabletDiscovered: boolean;
}

export interface DungeonSnapshot {
  id: string;
  name: string;
  completions: number;
  monsterIds: string[];
  rewardChestId?: string;
  oneTimeRewardId?: string;
  petId?: string;
  fixedPetClears?: boolean;
  isGatekeeper: boolean;
}

export interface PetSnapshot {
  id: string;
  name: string;
  unlocked: boolean;
  acquiredBy: string;
  sourceKind:
    | "skill"
    | "mastery"
    | "monster"
    | "dungeon"
    | "slayerArea"
    | "stronghold"
    | "townshipTick"
    | "townshipShop"
    | "summoningMark4"
    | "mastery120";
  skillId?: string;
  sourceId?: string;
  /**
   * For dungeon/slayerArea/stronghold pets: probability denominator (1/weight per roll).
   * For monster-source pets it is the guaranteed kill threshold instead (`Monster.pet.kills`:
   * "Pet that is unlocked if the monster is killed kills times"); pets-sim special-cases that.
   */
  weight?: number;
  scaleWithMasteryPool?: boolean;
  requiresTownshipBuildings?: number;
}

export interface PassiveCombatModifiers {
  accuracyPct: number;
  meleeAccuracyPct: number;
  rangedAccuracyPct: number;
  magicAccuracyPct: number;
  damageDealtPct: number;
  meleeMaxHitPct: number;
  rangedMaxHitPct: number;
  magicMaxHitPct: number;
  attackIntervalPct: number;
  flatAttackIntervalMs: number;
  damageReductionPct: number;
  evasionPct: number;
  meleeEvasionPct: number;
  rangedEvasionPct: number;
  magicEvasionPct: number;
  minHitFromMaxPct: number;
  flatMinHit: number;
  lifestealPct: number;
  runePreservationPct: number;
  ammoPreservationPct: number;
  prayerPointPreservationPct: number;
  slayerAreaDamagePct: number;
  slayerTaskCurrencyPct: number;
  flatSlayerTaskCurrencyMelee: number;
  flatSlayerTaskCurrencyRanged: number;
  flatSlayerTaskCurrencyMagic: number;
  /** General Slayer Coin gain, separate from GP and task-only bonuses. */
  slayerCoinGainPct?: number;
  /** Lifesteal on bleed damage from modifiers other than gear (e.g. Wolf + Unicorn). */
  bleedLifestealPct?: number;
  /** Slayer Coins paid as a percentage of lifesteal healing. */
  slayerCoinLifestealPct?: number;
  /** Slayer Coins paid as a percentage of Magic damage on a task. */
  slayerCoinMagicTaskDamagePct?: number;
  /** Slayer Coins per task hit, per 1% of the monster's damage reduction. */
  slayerCoinPerTaskHitPerResistance?: number;
  slayerAreaNegation: number;
  hasSlayerBypass: boolean;
  damageDealtToBossesPct?: number;
  flatMaxHitpoints?: number;
  maxHitpointsPct?: number;
  foodHealingValuePct?: number;
  autoEatHPLimitPct?: number;
  flatReflectDamage?: number;
  reflectDamagePct?: number;
}

export interface CombatEquipmentItemSnapshot {
  id: string;
  name: string;
  validSlots: string[];
  occupiesSlots: string[];
  attackType?: "melee" | "ranged" | "magic";
  ammoTypeRequired?: number;
  ammoType?: number;
  is2H: boolean;
  attackSpeedMs: number;
  stabAttackBonus: number;
  slashAttackBonus: number;
  blockAttackBonus: number;
  meleeStrengthBonus: number;
  rangedAttackBonus: number;
  rangedStrengthBonus: number;
  magicAttackBonus: number;
  magicDamageBonus: number;
  meleeDefenceBonus: number;
  rangedDefenceBonus: number;
  magicDefenceBonus: number;
  damageReductionPct: number;
  /** The flatResistance modifier included in damageReductionPct, excluding armour stats. */
  flatResistancePct?: number;
  evasionPct?: number;
  meleeEvasionPct?: number;
  rangedEvasionPct?: number;
  magicEvasionPct?: number;
  damageDealtToBossesPct?: number;
  flatMaxHitpoints?: number;
  maxHitpointsPct?: number;
  cantEquipWith?: string[];
  accuracyRatingPct: number;
  meleeAccuracyPct: number;
  rangedAccuracyPct: number;
  magicAccuracyPct: number;
  maxHitPct: number;
  meleeMaxHitPct: number;
  rangedMaxHitPct: number;
  magicMaxHitPct: number;
  flatMagicMaxHit: number;
  flatMinHit: number;
  minHitFromMaxPct: number;
  attackIntervalPct: number;
  flatAttackIntervalMs: number;
  lifestealPct: number;
  runePreservationPct: number;
  ammoPreservationPct: number;
  prayerPointPreservationPct: number;
  doubleRuneProvision: boolean;
  dragonBreathReductionPct: number;
  bypassSlayerItems: boolean;
  slayerAreaNegation: number;
  damageToSlayerTasksPct: number;
  damageToMonstersInAreaPct: number;
  /** Expected relative DPS multiplier vs normal attacks from weapon special attacks (>= 1). */
  specialDamageMultiplier: number;
  specialAttacks?: SpecialAttackSpec[];
  providedRunes: string[];
  providedRuneQuantities?: Array<{ itemId: string; quantity: number }>;
  skillReqs: Array<{ skillId: string; level: number }>;
  dungeonReqId?: string;
  dungeonReqCount?: number;
}

export interface CombatSpellSnapshot {
  id: string;
  name: string;
  level: number;
  maxHit: number;
  allowDamageModifiers: boolean;
  requiredItemId?: string;
  requiresDungeonId?: string;
  requiresDungeonCount?: number;
  specialAttack?: SpecialAttackSpec;
  runesPerCast: Array<{ itemId: string; quantity: number }>;
}

export interface CombatCurseSpellSnapshot {
  id: string;
  name: string;
  level: number;
  damageTakenPct: number;
  evasionReductionPct: number;
  accuracyReductionPct: number;
  runesPerCast: Array<{ itemId: string; quantity: number }>;
}

export interface CombatAuroraSpellSnapshot {
  id: string;
  name: string;
  level: number;
  modifiers: ModEffectSpec[];
  runesPerCast: Array<{ itemId: string; quantity: number }>;
}

export interface CombatPrayerSnapshot {
  id: string;
  name: string;
  level: number;
  pointsPerPlayer: number;
  pointsPerEnemy: number;
  pointsPerRegen: number;
  accuracyPct: number;
  meleeAccuracyPct: number;
  rangedAccuracyPct: number;
  magicAccuracyPct: number;
  meleeMaxHitPct: number;
  rangedMaxHitPct: number;
  magicMaxHitPct: number;
  minHitFromMaxPct: number;
  damageReductionPct: number;
  evasionPct: number;
  meleeEvasionPct: number;
  rangedEvasionPct: number;
  magicEvasionPct: number;
  protectFromStyle?: "melee" | "ranged" | "magic";
  protectChancePct?: number;
  maxHitpointsPct?: number;
  damageDealtPct?: number;
}

export interface SlayerCategorySnapshot {
  id: string;
  name: string;
  levelReq: number;
  currencyPercent: number;
  monsterIds: string[];
  /** True when the live category's monster filter was missing or threw; monsterIds stays empty. */
  filterUnavailable?: boolean;
}

export interface CombatCatalogSnapshot {
  equipment: Record<string, CombatEquipmentItemSnapshot>;
  spells: CombatSpellSnapshot[];
  curses?: CombatCurseSpellSnapshot[];
  auroras?: CombatAuroraSpellSnapshot[];
  /**
   * Highest XP ratio per skill over the live attack styles (4 for Attack, Strength, Defence,
   * Ranged, and Magic in v1.3.1); split styles such as Defensive grant 2 to each of two skills.
   */
  attackStyleXpRatios?: Record<string, number>;
  itemSynergies?: Array<{ itemIds: string[]; modifiers: ModEffectSpec[] }>;
  prayers: CombatPrayerSnapshot[];
  slayerCategories: SlayerCategorySnapshot[];
  /** Item IDs owned in Bank or any Equipment Set. */
  ownedEquipmentIds: string[];
}

export interface PlayerCombatSnapshot {
  /** Effective maximum HP for the active equipment and modifiers. */
  maxHitpoints: number;
  /** Unmodified maximum HP in displayed units, before equipment and passive bonuses. */
  baseMaxHitpoints?: number;
  autoEatThresholdPct: number;
  autoEatEfficiencyPct: number;
  /** Effective Auto Eat heal-to target as a percentage of maximum HP. */
  autoEatHPLimitPct?: number;
  /** Equipped food stacks in slot order (excludes empty slots and zero counts). */
  equippedFood?: Array<{ itemId: string; quantity: number }>;
  /** The live Auto Eat values include Wasteful Ring when equipped on the active set. */
  activeWastefulRing?: boolean;
  damageReductionPct: number;
  attackIntervalMs: number;
  attackType: "melee" | "ranged" | "magic";
  accuracy: number;
  minHit: number;
  maxHit: number;
  evasionMelee: number;
  evasionRanged: number;
  evasionMagic: number;
  monsterRespawnMs: number;
  hasSlayerBypass: boolean;
  slayerAreaNegation: number;
  damageReductionCapPct?: number;
  passiveSlotUnlocked?: boolean;
  prayerPoints?: number;
  /** Dragon tablet's PostAttack Burn chance, before synergy bonuses. */
  dragonBurnChancePct?: number;
  combatTriangle?: {
    damageModifier: Record<string, Record<string, number>>;
    reductionModifier: Record<string, Record<string, number>>;
  };
  passiveModifiers?: PassiveCombatModifiers;
}

export interface AstrologyModSlotSnapshot {
  kind: "standard" | "unique";
  index: number;
  bought: number;
  maxCount: number;
  unlockMasteryLevel: number;
  /** Stardust (standard) or Golden Stardust (unique) cost for each rank 1..maxCount. */
  costs: number[];
  /** Live in-game bonus description from Melvor's `stats.describePlain()`. */
  description?: string;
  effects: Array<{
    modifierId: string;
    valuePerRank: number;
    skillId?: string;
    currencyId?: string;
    categoryId?: string;
    actionId?: string;
    itemId?: string;
  }>;
}

export interface AstrologyConstellationSnapshot {
  id: string;
  name: string;
  levelReq: number;
  masteryLevel: number;
  skillIds: string[];
  slots: AstrologyModSlotSnapshot[];
}

export interface CompletionSnapshot {
  gamemodeId: string;
  gamemodeName: string;
  isHardcore: boolean;
  isSupportedMode: boolean;
  unsupportedReason?: string;
  hasExpansionsActive: boolean;
  /** Bank locks prevent opening saved containers. */
  lockedItemIds?: string[];
  /** Permanent free slots at import, after reserving room to return worn gear. */
  bankFreeSlotsLowerBound?: number;
  /** Expansion state is separate from Base Game completion and optional for older snapshots. */
  expansion?: {
    entitledNamespaces: string[];
    acquiredItemIds: string[];
    activeEquipmentIds: string[];
    /** Selected expansion cape, whose replacement must not be treated as free. */
    activeCapeItemId?: string;
    discoveredPoiIds: string[];
    activePoiIds: string[];
    awardedMapBonusIds: string[];
    /** Active effects whose finite depletion cannot yet be projected. */
    unavailableActiveEffects: string[];
    /** Equipped expansion consumables modeled by event triggers rather than free permanent bonuses. */
    trackedConsumables?: Array<{
      itemId: string;
      consumesOn: string[];
      modifiers: ModEffectSpec[];
      preservationPct: number;
      runtimeVerified: false;
    }>;
    /** Missing mechanics needed to price the baseline, not merely an optional detour. */
    unavailableBaselineEvidence: string[];
    unavailableDetours: string[];
    ownedAlternatives?: Array<{ id: string; name: string; snapshot: CompletionSnapshot; setup: string[] }>;
    /** Current, fully funded purchases. Each snapshot has already paid upfrontGp. */
    paidAlternatives?: Array<{
      id: string;
      name: string;
      snapshot: CompletionSnapshot;
      setup: string[];
      eligibility: "purchase-now";
      upfrontGp: number;
    }>;
    /** Fishing cape comparisons use reconstructed equipment instead of routed modifiers. */
    reconstructFishingCape?: boolean;
  };
  gp: number;
  slayerCoins: number;
  combat: PlayerCombatSnapshot;
  /** Engine damage-to-XP scaling factor (`numberMultiplier`, 10 in v1.3.1). */
  numberMultiplier?: number;
  combatCatalog?: CombatCatalogSnapshot;
  skillCatalog?: {
    fishingAreas: Array<{
      id: string;
      name: string;
      isSecret: boolean;
      fishChance: number;
      junkChance: number;
      specialChance: number;
      fishIds: string[];
      requiredItemId?: string;
    }>;
    fishingSpecialWeights: Array<{ itemId: string; weight: number; totalWeight: number }>;
    miningGemWeights: Array<{ itemId: string; weight: number; totalWeight: number }>;
    herbloreTierMasteryLevels: number[];
    summoningMarkLevels: number[];
  };
  agilityCatalog?: {
    obstacles: Array<{
      id: string;
      name: string;
      category: number;
      /** Saved running slot, only when different from the normal construction category. */
      builtSlot?: number;
      level: number;
      baseIntervalMs: number;
      baseXp: number;
      gpReward: number;
      scReward?: number;
      liveGpCost: number;
      liveScCost?: number;
      liveItemCosts: Array<{ itemId: string; quantity: number }>;
      skillReqs?: Array<{ skillId: string; level: number }>;
      modifiers: ModEffectSpec[];
    }>;
    pillars: Array<{
      id: string;
      name: string;
      level: number;
      liveGpCost: number;
      liveItemCosts: Array<{ itemId: string; quantity: number }>;
      modifiers: ModEffectSpec[];
    }>;
  };
  potionCatalog?: Array<{
    actionId: string;
    name: string;
    targetSkillId?: string;
    levelReq: number;
    itemCosts: Array<{ itemId: string; quantity: number }>;
    tiers: Array<{
      itemId: string;
      tier: number;
      charges: number;
      modifiers: ModEffectSpec[];
    }>;
  }>;
  synergyCatalog?: Array<{
    key: string;
    familiarAId: string;
    familiarBId: string;
    tierA: number;
    tierB: number;
    levelA: number;
    levelB: number;
    skillIds: string[];
    modifiers: ModEffectSpec[];
  }>;
  shopCatalog?: Array<{
    id: string;
    name: string;
    gpCost: number;
    scCost: number;
    itemCosts: Array<{ itemId: string; quantity: number }>;
    containsItemIds: string[];
    containsPetId?: string;
    modifiers: ModEffectSpec[];
    buyLimit?: number;
    timesBought?: number;
    requiresSkillId?: string;
    requiresSkillLevel?: number;
    requiresDungeonId?: string;
    requiresDungeonCount?: number;
    requiresTownshipTasks?: number;
    requiresTownshipBuildings?: number;
    requiresSlayerTasks?: number;
  }>;
  farmingCatalog?: {
    plotUnlockLevels: { allotment: number[]; herb: number[]; tree: number[] };
    categories: Record<
      string,
      { masteryXPDivider: number; returnSeeds: boolean; scaleXPWithQuantity: boolean; harvestMultiplier: number }
    >;
    composts: Array<{ id: string; compostValue: number; harvestBonus: number; disableSeedRefund: boolean }>;
  };
  townshipCatalog?: {
    townHallMaxUpgrades: number;
    townHallGpCost: number;
    incompleteTasksCount: number;
    incompleteTasks?: Array<{
      id: string;
      itemGoals: Array<{ itemId: string; quantity: number }>;
      monsterGoals?: Array<{ monsterId: string; quantity: number }>;
      skillXpGoals?: Array<{ skillId: string; quantity: number }>;
    }>;
    housingBuildings?: Array<{ id: string; tier: number; maxUpgrades: number; popPerBuilding: number; biomeCount: number }>;
    educationPct?: number;
    happinessPct?: number;
    healthPct?: number;
    taxRate?: number;
    baseXpRate?: number;
  };
  skills: Record<string, SkillSnapshot>;
  items: Record<string, BaseItemSnapshot>;
  monsters: Record<string, MonsterSnapshot>;
  dungeons: Record<string, DungeonSnapshot>;
  strongholds?: Record<string, StrongholdSnapshot>;
  pets: Record<string, PetSnapshot>;
  shopPurchasedIds: string[];
  agilityBuiltObstacleIds: string[];
  agilityBuiltPillarId?: string;
  astrologyPurchasedLevels: Record<string, number>;
  astrologyConstellations?: AstrologyConstellationSnapshot[];
  astrologyRandomItems?: { stardustPerAction: number; goldenStardustPerAction: number };
  summoningMarkCounts: Record<string, number>;
  summoningMarks?: SummoningMarkDetail[];
  unlockedSummoningSynergies?: string[];
  /** Sorted `familiarA|familiarB` key of the synergy equipped right now (already baked into live modifiers). */
  activeSummoningSynergyKey?: string;
  /** Live combat GP effects from current gear, familiars and other modifiers. */
  combatGp?: CombatGpBonuses;
  /** The Leprechaun familiar is in the active equipment set. */
  leprechaunEquipped?: boolean;
  activePotions?: Record<string, { itemId: string; charges: number }>;
  fishingSecretAreaUnlocked?: boolean;
  townshipTasksCompleted: number;
  townshipBuildingCount: number;
  /** Exact count for the Township shop pet gates, not the total number of buildings. */
  townshipMalcsCats?: number;
  townshipPopulation?: number;
  townshipGpPerHour?: number;
  /** Import-time clock and conditions; this is not advanced by simulated work. */
  townshipSavedClock?: {
    ticksLeft: number; maxTicks: number; active: boolean;
    created?: boolean; season?: string; seasonTicksRemaining?: number; worship?: string;
    populationKnown?: boolean;
  };
  townHallCount?: number;
  /** Live Township `chanceForPet` per 3,600 s passive tick (1 / 120 in v1.3.1: one in five days). */
  townshipPetChancePerTick?: number;
  /** No active seed, compost, consumable or yield effects outside the plain Potato controls. */
  standardPlantingCost?: boolean;
  /** Potato growth time is unaffected by active interval modifiers. */
  standardPotatoGrowth?: boolean;
  farmingPlotCount: number;
  farmingPlotsByCategory?: {
    allotment: number;
    herb: number;
    tree: number;
  };
  /** Empty, unlocked plots; occupied plots cannot start another crop. */
  farmingEmptyPlotsByCategory?: { allotment: number; herb: number; tree: number };
  /** Occupied plots and the supported first planting site; timers are captured at import. */
  farmingSavedPlots?: Array<{
    id: string; state: number; plantedId?: string; compostId?: string; compostLevel?: number;
    growthSeconds?: number; timer?: { ticksLeft: number; maxTicks: number };
  }>;
  /** Owned Gem Gloves charges, including equipped or banked charges. */
  gemGloveCharges?: number;
  /** Owned Mining Gloves charges, including equipped or banked charges. */
  miningGloveCharges?: number;
  /** Charges supplying the +10 points already included in the active Cooking recipe chances. */
  activeCookingGloveCharges?: number;
  /** Equipped Pig + Mole stacks are not part of the bank. */
  activeCookingTablets?: Record<string, number>;
  globalModifiers: {
    halveSkillInterval: boolean;
    halveSkillXp: boolean;
    halveMasteryXp: boolean;
    globalDoublingPct: number;
    offItemChancePct: number;
    combatLootDoublingPct: number;
    currencyGainPct: number;
    allowSignetDrops: boolean;
    woodcuttingTreeLimit: number;
    cannotFishJunk: boolean;
    fishingSpecialShiftPct: number;
    fishingExtraSpecialPct: number;
    thievingStealth: number;
    thievingStunIntervalPct: number;
    thievingStunAvoidancePct?: number;
    thievingAreaUniquePct: number;
    flatMiningNodeHp: number;
    miningGemChanceBonusPct?: number;
    noMiningNodeDamagePct: number;
    noMiningNodeDamageOrePct?: number;
    noMiningNodeDamageEssencePct?: number;
    miningNodeRespawnIntervalPct?: number;
    potionPreservationPct?: number;
    flatPotionCharges?: number;
    summoningChargePreservationPct?: number;
    flatMasteryTokens?: number;
    skillPetLocationChancePct?: number;
    /** Live `randomHerblorePotionChance` (%): per-brew chance a random tier replaces the selected one. */
    randomHerblorePotionChancePct?: number;
    /** Live `farmingCropsCannotDie` modifier; any positive value forces 100% crop survival. */
    farmingCropsCannotDiePct?: number;
  };
  currentProgress: {
    skillLevelsCurrent: number;
    skillLevelsMax: number;
    masteryCurrent: number;
    masteryMax: number;
    itemsCurrent: number;
    itemsMax: number;
    monstersCurrent: number;
    monstersMax: number;
    petsCurrent: number;
    petsMax: number;
    totalPercent: number;
  };
}

export interface CategoryEstimate {
  key: "skills" | "mastery" | "items" | "monsters" | "pets";
  label: string;
  current: number;
  maximum: number;
  /** Absent when the category is still being priced or cannot be verified. */
  remainingActiveHours?: number;
  remainingWallHours?: number;
  notes?: string;
}

export interface MasteryActionStep {
  actionId: string;
  actionName: string;
  fromLevel: number;
  toLevel: number;
  activeHours: number;
  gatherHours: number;
  actionsCount: number;
  usesBankedInputs: boolean;
  bankNote?: string;
  reason: string;
}

export interface MasteryPoolTarget {
  actionId: string;
  actionName: string;
  fromLevel: number;
  toLevel: number;
  poolXpSpent: number;
  reason: string;
}

export interface SkillMasteryPlan {
  skillId: string;
  skillName: string;
  totalActiveHours: number;
  totalGatherHours: number;
  totalWallHours: number;
  remainingActionsCount: number;
  currentPoolPct: number;
  targetPoolPct: number;
  steps: MasteryActionStep[];
  poolTargets: MasteryPoolTarget[];
  nextActionSummary: string;
  poolSummary: string;
  supplyWarning?: string;
  herbloreWarning?: string;
  whyNote?: string;
}

export interface UnlockRecommendation {
  id: string;
  name: string;
  category: string;
  acquisitionHours: number;
  earlyPenaltyHours: number;
  grossTimeSavedHours: number;
  netTimeSavedHours: number;
  /** Undefined for a funded action requiring no acquisition time. */
  roiHoursPerHour?: number;
  prerequisites: string[];
  rationale: string;
  navTarget: NavTarget;
  actionPlan?: string[];
  /** Optional per-step hover tooltips parallel to `actionPlan`. */
  actionPlanTooltips?: Array<string | undefined>;
  whyOrderNote?: string;
  prepNote?: string;
  mechanicsNoteLabel?: string;
  mechanicsNote?: string;
}

export interface UnlockRoadmapStep {
  step: number;
  id: string;
  name: string;
  category: string;
  acquisitionHours: number;
  netTimeSavedHours: number;
  cumulativeSavedHours: number;
  projectedTotalHours: number;
  rationale: string;
  navTarget: NavTarget;
}

export interface CombatLoadoutSummaryEntry {
  style: "melee" | "ranged" | "magic";
  mode: "owned" | "milestone";
  weaponName: string;
  slotCount: number;
  attackSpeedMs: number;
  maxHit: number;
  accuracyRating: number;
  damageReductionPct: number;
  upkeepHours?: number;
}

export interface CombatEstimateSummary {
  ownedLoadouts: CombatLoadoutSummaryEntry[];
  milestoneLoadouts: CombatLoadoutSummaryEntry[];
  combatSkillsHours?: number;
  slayerCoinsPerHour: number;
  upkeepHours?: number;
}

/** Current construction status only. A tax rate is not evidence of future earnings. */
export type TownHallAdvice = { maxHalls: number } & (
  | { status: "complete"; builtHalls: number }
  | { status: "locked"; builtHalls?: number; reason: string }
  | { status: "unknown"; builtHalls?: number; reason: string }
);

export interface GpPick {
  name: string;
  gpPerHour: number;
  setup: string[];
  leadSkillIds: string[];
  skillIds: string[];
}

export interface GpComparisonRow {
  skillId: string;
  skillName: string;
  lane: "active" | "passive";
  best?: GpPick;
  direct?: GpPick;
  manual?: GpPick;
  reason?: string;
}

export interface GpComparison {
  active?: GpPick;
  passive?: GpPick;
  manual?: GpPick;
  rows: GpComparisonRow[];
  /** Set when the GP comparison's search budget ended before every method was evaluated. */
  searchStopped?: { evaluatedMethods: number; totalMethods: number };
}

/** Working time charged to a search phase and whether its budget ended it early. */
export interface PhaseTiming { ms: number; stopped: boolean }

export interface SearchTimings { gp: PhaseTiming; pets: PhaseTiming; routes: PhaseTiming; max: PhaseTiming }

export interface EconomyEstimateSummary {
  currentGpMethod?: { name: string; gpPerHour: number; setup: string[] };
  townHallAdvice?: TownHallAdvice;
  currentGp: number;
  totalGpNeeded: number;
  gpDeficit: number;
  bestGpMethodName: string;
  activeGpPerHour: number;
  /** Current Township reading, not projected income; absent if unavailable. */
  passiveGpPerHour?: number;
  gpGrindHours: number;
  currentSlayerCoins: number;
  slayerCoinsNeeded: number;
  slayerCoinsDeficit: number;
  slayerCoinsPerHour: number;
  scGrindHours: number;
}

export interface CapeStep {
  action: string;
  skillId?: string;
  fromLevel?: number;
  toLevel?: number;
  xpPerHour?: number;
  hours: number;
  startsAtHour: number;
  kind: "train" | "supply" | "unlock" | "passive" | "purchase";
  supplies: string[];
  reason: string;
  manual?: boolean;
}

export interface CapeRoute {
  steps: CapeStep[];
  trainingHours: number;
  prepHours: number;
  elapsedHours: number;
  blockedBy?: string;
}

export interface CapeTarget {
  level: 99 | 120;
  reached: boolean;
  currentStock?: CapeRoute;
  fastest?: CapeRoute;
  highestXp?: CapeRoute;
  manual?: CapeRoute;
}

export interface SkillcapeSkillAdvice {
  skillId: string;
  skillName: string;
  targets: CapeTarget[];
  /** Undefined: deep routes not requested. "paused": slice spent, same search resumable. "complete": every deep route concluded. */
  deepSearch?: "paused" | "complete";
  /** The current-supplies phase ended before every target for this skill was examined. */
  summaryStopped?: true;
  /** Every configured target level is already reached; set on `summaryStopped` rows. */
  reached?: true;
  locked?: true;
}

export interface OverviewResult {
  plan: CompletionEstimatePlan;
  skills: SkillcapeSkillAdvice[];
  phases: Record<"roadmap" | "methods" | "gp" | "pets" | "routes", "pending" | "running" | "complete" | "partial" | "notRun">;
}

export type AnalysisGoal =
  | { kind: "skill"; skillId: string }
  | { kind: "supplies"; skillId: string; level: 99 | 120; methodId: string };

export interface TrainingStretch {
  methodId: string;
  name: string;
  batches: number;
  trainingHours: number;
  xpPerHour: number;
  manual: boolean;
  missing: { itemId: string; quantity: number }[];
  missingGp: number;
}

export interface TargetAnalysis {
  level: 99 | 120;
  stock: CapeTarget;
  stretches: TrainingStretch[];
  reason?: string;
}

export type AnalysisResult =
  | { kind: "skill"; targets: TargetAnalysis[] }
  | { kind: "supplies"; options: CapeRoute[]; reason?: string };

export interface SkillcapeAdvice {
  skills: SkillcapeSkillAdvice[];
  /** Working time of the current-supplies and Max Skillcape phases. */
  timings?: { routes: PhaseTiming; max: PhaseTiming };
  max: {
    owned: boolean;
    purchaseGp: number;
    route: CapeRoute;
    manual?: CapeRoute;
    /**
     * `"safe"`: route is only the committed prefix and makes no finish claim.
     * `"manual"`: the safe route is complete; optional manual comparison stopped.
     */
    searchStopped?: "safe" | "manual";
  };
}

export interface PetFarmPick {
  petId: string;
  petName: string;
  method: string;
  expectedHours: number;
  setup: string[];
}

export interface PetFarmAdvice {
  active?: PetFarmPick;
  passive?: PetFarmPick;
  manual?: PetFarmPick;
  /** Set when the pet farm scan's search budget ended before it finished. */
  searchStopped?: true;
}

/** One funded action, not a sequence of hypothetical future unlocks. */
export interface CapeStretch {
  action: string;
  quantity: number;
  setup: string[];
  inputs: string[];
  stop: string;
  upfrontGp: number;
}

export interface CompletionEstimatePlan {
  computedAt: number;
  gamemodeName: string;
  isSupportedMode: boolean;
  unsupportedReason?: string;
  progressPercent: number;
  isComplete: boolean;
  unlocksPending?: boolean;
  advicePending?: boolean;
  /** Published together, only for a fully priced route. Zero is a real result. */
  totalExpectedHours?: number;
  totalActiveHours?: number;
  totalConcurrentWallHours?: number;
  blockers?: string[];
  capePending?: boolean;
  nextStretch?: CapeStretch;
  categories: CategoryEstimate[];
  bestLongTermUnlock: UnlockRecommendation | null;
  bestRoiUnlock: UnlockRecommendation | null;
  runnerUpUnlocks: UnlockRecommendation[];
  unlockRoadmap?: UnlockRoadmapStep[];
  roadmapOrder?: HintMetric;
  combatSummary?: CombatEstimateSummary;
  economySummary?: EconomyEstimateSummary;
  gpComparison?: GpComparison;
  skillcapes?: SkillcapeAdvice;
  petFarms?: PetFarmAdvice;
  /** Working time and budget outcome of each advice phase. */
  searchTimings?: SearchTimings;
  skillMasteryPlans: SkillMasteryPlan[];
  assumptionsNote: string;
  fidelityTier?: "full" | "balanced" | "fast";
  timings?: {
    snapshotMs: number;
    planMs: number;
    catalogCacheHit: boolean;
  };
  /** XP to the level 99 threshold is still known when combat timing is unavailable. */
  combatXpDetail?: {
    blockers?: string[];
    bySkillHours: Record<string, number>;
    remainingXpBySkill: Record<string, number>;
    xpSegments: CombatXpSegment[];
  };
  /** Grind credit breakdown projected as plain records (no Map leakage). */
  grindCreditDetail?: {
    dungeonClearsCredited: Record<string, number>;
    slayerAreaKillsCredited: Record<string, number>;
    grindCredit: {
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
    };
  };
  /** Remaining pets, distinguishing verified zero-hour requirements from unavailable estimates. */
  petRows?: Array<{
    petId: string;
    petName: string;
    sourceKind: string;
  } & ({
    expectedHours: number;
    /** Wall-clock hours for concurrent pets whose active contribution is 0. */
    wallHours?: number;
    blocker?: undefined;
  } | {
    blocker: string;
    expectedHours?: undefined;
    wallHours?: undefined;
  })>;
  /** Conditional first accepted catch from the imported setup; not included in Cape totals. */
  caveFishDiscovery?: CaveFishDiscovery;
  /** One row per completion-relevant missing item still demanded. */
  itemDemandRows?: Array<{
    itemId: string;
    itemName: string;
    source: string;
    hours?: number;
    notes?: string;
  }>;
  /** One row per monster still to kill / credited kill target. */
  monsterRows?: Array<{
    monsterId: string;
    monsterName: string;
    killsNeeded: number;
    bestStyle: "melee" | "ranged" | "magic";
    reason?: string;
  }>;
}
