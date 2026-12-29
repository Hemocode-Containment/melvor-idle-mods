import { emptySimModifiers } from "./mastery-sim.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import {
  BASE_PRESERVATION_CAP_PCT,
  NUMBER_MULTIPLIER,
  modifyXp,
  summoningTabletUseXp,
} from "./rates.ts";
import {
  buildVirtualCombatLoadout,
  emptyPassive,
  evaluateDetailedMonsterFight,
  monsterCoinGp,
} from "./combat-sim.ts";
import type {
  CombatStyle,
  DetailedMonsterFightResult,
  MeleeSubStyle,
  OwnedCombatSupplies,
  VirtualCombatLoadout,
} from "./combat-sim.ts";
import { evaluateStrongholdClearWithLoadout } from "./pets-sim.ts";
import { currentSkillMethods } from "./current-skill-methods.ts";
import { SUPPLY_EPSILON, type CurrentMethod } from "./current-method-model.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  CompletionSnapshot,
  DropSourceSnapshot,
  EstimatorConfig,
  MonsterSnapshot,
  SlayerCategorySnapshot,
  StrongholdSnapshot,
} from "./types.ts";

type CombatSourceKind = Extract<DropSourceSnapshot["kind"], "monster" | "dungeon" | "stronghold">;
type StyleKey = "attack" | "strength" | "defence" | "ranged" | "magic";
type CombatXpField =
  | "attack"
  | "strength"
  | "defence"
  | "hitpoints"
  | "ranged"
  | "magic"
  | "prayer"
  | "slayer";

interface StyleVariant {
  key: StyleKey;
  style: CombatStyle;
  meleeSubStyle?: MeleeSubStyle;
  leadSkillId: string;
  label: string;
}

const STYLE_VARIANTS: readonly StyleVariant[] = [
  { key: "attack", style: "melee", meleeSubStyle: "Attack", leadSkillId: "melvorD:Attack", label: "Attack" },
  { key: "strength", style: "melee", meleeSubStyle: "Strength", leadSkillId: "melvorD:Strength", label: "Strength" },
  { key: "defence", style: "melee", meleeSubStyle: "Defence", leadSkillId: "melvorD:Defence", label: "Defence" },
  { key: "ranged", style: "ranged", leadSkillId: "melvorD:Ranged", label: "Ranged" },
  { key: "magic", style: "magic", leadSkillId: "melvorD:Magic", label: "Magic" },
];

const FIGHT_XP_SKILLS: ReadonlyArray<[CombatXpField, string]> = [
  ["attack", "melvorD:Attack"],
  ["strength", "melvorD:Strength"],
  ["defence", "melvorD:Defence"],
  ["hitpoints", "melvorD:Hitpoints"],
  ["ranged", "melvorD:Ranged"],
  ["magic", "melvorD:Magic"],
  ["prayer", "melvorD:Prayer"],
  ["slayer", "melvorD:Slayer"],
];

interface DropEntry {
  itemId: string;
  probability: number;
  quantity: number;
  sourceName: string;
}

export interface FoodPlan {
  itemId: string;
  heal: number;
  /** True when a verified current-skill production path exists. */
  renewable?: boolean;
  /** Total current-skill hours per produced food item, including raw ingredients. */
  hoursPerFood?: number;
  /** Current-skill GP cost per produced food item. */
  gpCostPerFood?: number;
  /** Direct recipe inputs per produced food item. */
  rawInputs?: Record<string, number>;
  /** Skills participating in the verified production path. */
  sourceSkillIds?: string[];
}

export interface CurrentFoodPlans {
  /** Plan preferred for recurring methods (renewable, else current bank stock). */
  primary?: FoodPlan;
  renewable?: FoodPlan;
  bank?: FoodPlan;
}

interface RenewableUnitCost {
  hoursPerUnit: number;
  gpCostPerUnit: number;
  skillIds: string[];
  rawInputs: Record<string, number>;
}

const FOOD_SKILL_FILTER: ReadonlySet<string> = new Set([
  "melvorD:Fishing",
  "melvorD:Cooking",
  "melvorD:Farming",
]);

interface PrayerPlan {
  itemId: string;
  points: number;
  renewable?: boolean;
}

type SupplyProfile = "optimized" | "baseline" | "basic-prayer";

interface PotionPlan {
  itemId: string;
  charges: number;
  resistancePct?: number;
  diamondLuck?: boolean;
}

interface FamiliarPlan {
  itemId: string;
  familiarId: string;
  level: number;
  maxHit: number;
  resistancePct?: number;
  accuracyPct?: number;
  maxHitPct?: number;
}

interface SelectedCombatSupplies {
  ownedSupplies: OwnedCombatSupplies;
  prayerPlan?: PrayerPlan;
  potionPlan?: PotionPlan;
  familiarPlan?: FamiliarPlan;
}

interface PreparedPreset {
  supplies: SelectedCombatSupplies;
  loadout: VirtualCombatLoadout;
}

interface CombatContext {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  config: EstimatorConfig;
  ownedEquipment: Set<string>;
  drops: Map<string, DropEntry[]>;
  foodPlan?: FoodPlan;
  bankFoodPlan?: FoodPlan;
  prayerPlan?: PrayerPlan;
  basicPrayerPlan?: PrayerPlan;
  drPotionPlan?: PotionPlan;
  dlPotionPlan?: PotionPlan;
  presets?: Map<string, PreparedPreset>;
}

interface EvaluatedFight {
  monsterId: string;
  monster: MonsterSnapshot;
  count: number;
  fight: DetailedMonsterFightResult;
  seconds: number;
}

interface EvaluatedEngagement {
  loadout: VirtualCombatLoadout;
  foodPlan?: FoodPlan;
  prayerPlan?: PrayerPlan;
  potionPlan?: PotionPlan;
  familiarPlan?: FamiliarPlan;
  fights: EvaluatedFight[];
  seconds: number;
  allIdleSafe: boolean;
  allViable: boolean;
  worstEnemyHitAfterDr: number;
  minAutoEatThresholdHp: number;
  counts: Record<string, number>;
  coinDropKills: Record<string, number>;
}

interface EngagementSource {
  kind: CombatSourceKind;
  id: string;
  name: string;
}

interface SkillPetRollEntry {
  skillId: string;
  actionId?: string;
  intervalMs: number;
  rolls: number;
}

interface CombatMetrics {
  hours: number;
  rawXp: Record<string, number>;
  inputs: Record<string, number>;
  outputs: Record<string, number>;
  gp: number;
  skillPetRolls: SkillPetRollEntry[];
}

interface SlayerTaskTierInfo {
  tier: number;
  rollCost?: number;
  extensionCost?: number;
}

const SLAYER_TASK_TIER_INFO: Readonly<Record<string, SlayerTaskTierInfo>> = {
  "melvorF:Easy": { tier: 1, rollCost: 0, extensionCost: 100 },
  "melvorF:Normal": { tier: 2, rollCost: 2000, extensionCost: 800 },
  "melvorF:Hard": { tier: 3, rollCost: 5000, extensionCost: 2700 },
  "melvorF:Elite": { tier: 4, rollCost: 15000, extensionCost: 6400 },
  "melvorF:Master": { tier: 5, rollCost: 25000, extensionCost: 12500 },
  "melvorF:Legendary": { tier: 6, rollCost: 50000, extensionCost: 21600 },
  "melvorF:Mythical": { tier: 7, rollCost: 100000, extensionCost: 34300 },
};

const SLAYER_TASK_TIER_BY_NAME: Readonly<Record<string, string>> = {
  easy: "melvorF:Easy",
  normal: "melvorF:Normal",
  hard: "melvorF:Hard",
  elite: "melvorF:Elite",
  master: "melvorF:Master",
  legendary: "melvorF:Legendary",
  mythical: "melvorF:Mythical",
};

const SLAYER_COINS_ID = "melvorD:SlayerCoins";

const PRAYER_POINTS_BY_ITEM: Readonly<Record<string, number>> = {
  "melvorD:Bones": 1,
  "melvorD:Big_Bones": 3,
  "melvorD:Dragon_Bones": 5,
  "melvorD:Magic_Bones": 10,
  "melvorF:Holy_Dust": 3,
};

interface StaticPotionTier {
  itemId: string;
  tier: number;
  charges: number;
  resistancePct?: number;
  diamondLuck?: boolean;
}

const STATIC_DR_POTIONS: readonly StaticPotionTier[] = [
  { itemId: "melvorF:Damage_Reduction_Potion_I", tier: 1, charges: 10, resistancePct: 2 },
  { itemId: "melvorF:Damage_Reduction_Potion_II", tier: 2, charges: 15, resistancePct: 4 },
  { itemId: "melvorF:Damage_Reduction_Potion_III", tier: 3, charges: 20, resistancePct: 6 },
  { itemId: "melvorF:Damage_Reduction_Potion_IV", tier: 4, charges: 30, resistancePct: 10 },
];

const STATIC_DL_POTIONS: readonly StaticPotionTier[] = [
  { itemId: "melvorF:Diamond_Luck_Potion_I", tier: 1, charges: 5, diamondLuck: true },
  { itemId: "melvorF:Diamond_Luck_Potion_II", tier: 2, charges: 10, diamondLuck: true },
  { itemId: "melvorF:Diamond_Luck_Potion_III", tier: 3, charges: 15, diamondLuck: true },
  { itemId: "melvorF:Diamond_Luck_Potion_IV", tier: 4, charges: 25, diamondLuck: true },
];

interface StaticFamiliar {
  familiarId: string;
  itemId: string;
  level: number;
  maxHit: number;
  style: CombatStyle;
  resistancePct?: number;
  accuracyPct?: number;
  maxHitPct?: number;
}

const STATIC_FAMILIARS: readonly StaticFamiliar[] = [
  { familiarId: "melvorF:Minotaur", itemId: "melvorF:Summoning_Familiar_Minotaur", level: 25, maxHit: 7.8, style: "melee", accuracyPct: 3, maxHitPct: 3 },
  { familiarId: "melvorF:Centaur", itemId: "melvorF:Summoning_Familiar_Centaur", level: 35, maxHit: 9.7, style: "ranged", accuracyPct: 3, maxHitPct: 3 },
  { familiarId: "melvorF:Witch", itemId: "melvorF:Summoning_Familiar_Witch", level: 45, maxHit: 11.6, style: "magic", accuracyPct: 3, maxHitPct: 3 },
  { familiarId: "melvorF:Yak", itemId: "melvorF:Summoning_Familiar_Yak", level: 65, maxHit: 15.4, style: "melee", resistancePct: 1 },
];

const DUNGEON_GATES: Readonly<
  Record<
    string,
    {
      minimumLevels?: Readonly<Record<string, number>>;
      dungeonClears?: readonly (readonly [string, number])[];
    }
  >
> = {
  "melvorF:Miolite_Caves": { minimumLevels: { "melvorD:Slayer": 40 } },
  "melvorF:Air_God_Dungeon": { dungeonClears: [["melvorD:Volcanic_Cave", 1]] },
  "melvorF:Water_God_Dungeon": {
    dungeonClears: [
      ["melvorF:Air_God_Dungeon", 1],
      ["melvorD:Volcanic_Cave", 1],
    ],
  },
  "melvorF:Earth_God_Dungeon": {
    dungeonClears: [
      ["melvorF:Water_God_Dungeon", 1],
      ["melvorD:Volcanic_Cave", 1],
    ],
  },
  "melvorF:Fire_God_Dungeon": {
    dungeonClears: [
      ["melvorF:Earth_God_Dungeon", 1],
      ["melvorD:Volcanic_Cave", 1],
    ],
  },
  "melvorF:Infernal_Stronghold": {
    minimumLevels: { "melvorD:Slayer": 75 },
    dungeonClears: [["melvorD:Volcanic_Cave", 100]],
  },
  "melvorF:Into_the_Mist": {
    minimumLevels: { "melvorD:Slayer": 90 },
    dungeonClears: [["melvorF:Fire_God_Dungeon", 1]],
  },
  "melvorF:Impending_Darkness": { dungeonClears: [["melvorF:Into_the_Mist", 1]] },
};

function isBaseId(id: string): boolean {
  return id.startsWith("melvorD:") || id.startsWith("melvorF:");
}

/** Visit saved-state requirements that can change the owned combat method set during a route. */
export function registerCurrentCombatGates(
  snapshot: CompletionSnapshot,
  gates: {
    level(id: string, level: number, equipmentId?: string): void;
    dungeon(id: string, count?: number): void;
    owned(id: string): void;
  }
): void {
  const addSource = (source: DropSourceSnapshot, rejectCoinCost = false) => {
    if (!(source.probability > 0) || !(source.quantity > 0) || source.requiresSlayerTasks) return;
    if (rejectCoinCost && source.slayerCoinCost) return;
    if (source.requiresSkillId) gates.level(source.requiresSkillId, source.requiresLevel ?? 1);
    if (source.requiresDungeonId) gates.dungeon(source.requiresDungeonId, source.requiresDungeonCount);
    if (source.kind === "monster" && source.sourceId) {
      const monster = snapshot.monsters[source.sourceId];
      if (!monster) return;
      gates.level("melvorD:Slayer", monster.slayerLevelReq);
      if (monster.slayerAreaRequiresDungeonId) gates.dungeon(monster.slayerAreaRequiresDungeonId);
      if (monster.slayerAreaItemReq) gates.owned(monster.slayerAreaItemReq);
    }
  };
  const runeIds = new Set<string>();
  for (const spell of snapshot.combatCatalog?.spells ?? []) {
    if (!isBaseId(spell.id)) continue;
    if (spell.requiresDungeonId) gates.dungeon(spell.requiresDungeonId, spell.requiresDungeonCount);
    for (const rune of spell.runesPerCast) if (rune.quantity > 0) runeIds.add(rune.itemId);
  }
  for (const id of runeIds) {
    for (const source of snapshot.items[id]?.sources ?? []) addSource(source);
  }
  for (const item of Object.values(snapshot.combatCatalog?.equipment ?? {})) {
    if (!isBaseId(item.id)) continue;
    gates.owned(item.id);
    for (const req of item.skillReqs) gates.level(req.skillId, req.level, item.id);
    if (item.dungeonReqId) gates.dungeon(item.dungeonReqId, item.dungeonReqCount);
  }
  for (const dungeon of Object.values(snapshot.dungeons)) {
    if (!isBaseId(dungeon.id) || dungeon.monsterIds.length === 0) continue;
    const gate = DUNGEON_GATES[dungeon.id];
    for (const [id, level] of Object.entries(gate?.minimumLevels ?? {})) gates.level(id, level);
    for (const [id, count] of gate?.dungeonClears ?? []) gates.dungeon(id, count);
  }
  for (const monster of Object.values(snapshot.monsters)) {
    if (monster.slayerAreaRequiresDungeonId) gates.dungeon(monster.slayerAreaRequiresDungeonId);
    if (monster.slayerAreaItemReq) gates.owned(monster.slayerAreaItemReq);
  }
  for (const stronghold of Object.values(snapshot.strongholds ?? {})) {
    for (const id of stronghold.tierRequiredItems?.superior ?? []) gates.owned(id);
  }
  // Consumable supplies are not durable ownership unlocks; only their source requirements change accessibility.
  const addConsumable = (id: string) => {
    const item = snapshot.items[id];
    if (!item || item.bankQty > 0 || item.equipped || item.discovered) return;
    for (const source of item.sources) addSource(source, true);
  };
  for (const id of Object.keys(PRAYER_POINTS_BY_ITEM)) addConsumable(id);
  for (const id of BASIC_PRAYER_BONE_IDS) {
    for (const source of snapshot.items[id]?.sources ?? []) {
      if (source.kind === "monster") addSource(source, true);
    }
  }
  for (const [actionId, staticTiers] of [
    ["melvorF:Damage_Reduction_Potion", STATIC_DR_POTIONS],
    ["melvorF:Diamond_Luck_Potion", STATIC_DL_POTIONS],
  ] as const) {
    const catalog = snapshot.potionCatalog?.find((entry) => entry.actionId === actionId);
    for (const tier of catalog?.tiers ?? []) if (tier.charges > 0) addConsumable(tier.itemId);
    if (!catalog || catalog.tiers.every((tier) => !(tier.charges > 0))) {
      for (const tier of staticTiers) if (tier.charges > 0) addConsumable(tier.itemId);
    }
  }
  for (const familiar of STATIC_FAMILIARS) {
    addConsumable(familiar.itemId);
    const level = snapshot.items[familiar.itemId]?.sources.find(
      (source) => source.kind === "skill" && source.sourceId === "melvorD:Summoning" &&
        typeof source.requiresLevel === "number"
    )?.requiresLevel ?? familiar.level;
    gates.level("melvorD:Summoning", level);
  }
  for (const id of FOOD_SKILL_FILTER) {
    if (!snapshot.skills[id]?.unlocked) continue;
    for (const action of snapshot.skills[id]?.masteryActions ?? []) {
      if (action.productId) gates.level(id, action.levelReq);
    }
  }
}

function addQuantity(target: Record<string, number>, id: string, quantity: number): void {
  if (!(quantity > SUPPLY_EPSILON) || !Number.isFinite(quantity)) return;
  const next = (target[id] ?? 0) + quantity;
  if (next > SUPPLY_EPSILON) target[id] = next;
  else delete target[id];
}

function addUnresolved(target: Record<string, number>, resource: string, quantity: number): void {
  addQuantity(target, `unresolved:${resource}`, quantity);
}

function ownedEquipmentSet(snapshot: CompletionSnapshot): Set<string> {
  const set = new Set(snapshot.combatCatalog?.ownedEquipmentIds ?? []);
  for (const item of Object.values(snapshot.items)) {
    if (item.equipped || item.bankQty > 0) set.add(item.id);
  }
  return set;
}

function ownsItem(ctx: CombatContext, itemId: string): boolean {
  if (ctx.ownedEquipment.has(itemId)) return true;
  const item = ctx.snapshot.items[itemId];
  return Boolean(item && (item.bankQty > 0 || item.equipped || item.discovered));
}

function hasSlayerBypass(ctx: CombatContext): boolean {
  if (
    ctx.snapshot.combat.hasSlayerBypass ||
    ctx.snapshot.combat.passiveModifiers?.hasSlayerBypass ||
    ctx.mods.hasSlayerBypass
  ) {
    return true;
  }
  for (const id of ctx.ownedEquipment) {
    if (id === "melvorF:Slayer_Skillcape" || id === "melvorF:Max_Skillcape") return true;
    if (ctx.snapshot.combatCatalog?.equipment[id]?.bypassSlayerItems) return true;
  }
  return false;
}

function monsterAccessible(ctx: CombatContext, monster: MonsterSnapshot): boolean {
  const snapshot = ctx.snapshot;
  const slayerLevel = snapshot.skills["melvorD:Slayer"]?.level ?? 1;
  if (monster.slayerLevelReq > slayerLevel) return false;
  if (monster.slayerAreaRequiresDungeonId) {
    if ((snapshot.dungeons[monster.slayerAreaRequiresDungeonId]?.completions ?? 0) < 1) return false;
  }
  if (
    monster.slayerAreaRequiresShopId &&
    !(snapshot.shopPurchasedIds ?? []).includes(monster.slayerAreaRequiresShopId)
  ) {
    return false;
  }
  if (
    monster.slayerAreaItemReq &&
    !ownsItem(ctx, monster.slayerAreaItemReq) &&
    !hasSlayerBypass(ctx)
  ) {
    return false;
  }
  return true;
}

function dungeonAccessible(ctx: CombatContext, dungeonId: string): boolean {
  const dungeon = ctx.snapshot.dungeons[dungeonId];
  if (!dungeon || !isBaseId(dungeonId) || dungeon.monsterIds.length === 0) return false;
  const gate = DUNGEON_GATES[dungeonId];
  if (!gate) return true;
  for (const [skillId, level] of Object.entries(gate.minimumLevels ?? {})) {
    if ((ctx.snapshot.skills[skillId]?.level ?? 1) < level) return false;
  }
  for (const [reqDungeonId, count] of gate.dungeonClears ?? []) {
    if ((ctx.snapshot.dungeons[reqDungeonId]?.completions ?? 0) < count) return false;
  }
  return true;
}

function strongholdAccessible(ctx: CombatContext, sh: StrongholdSnapshot): boolean {
  if (!isBaseId(sh.id) || sh.monsterIds.length === 0) return false;
  for (const mid of sh.monsterIds) {
    if (!ctx.snapshot.monsters[mid]) return false;
  }
  for (const reqId of sh.tierRequiredItems?.superior ?? []) {
    if (!ownsItem(ctx, reqId)) return false;
  }
  return true;
}

function sourceAccessible(ctx: CombatContext, source: DropSourceSnapshot): boolean {
  if (source.slayerCoinCost || source.requiresSlayerTasks) return false;
  if (source.requiresSkillId) {
    const skill = ctx.snapshot.skills[source.requiresSkillId];
    if (!skill?.unlocked || skill.level < (source.requiresLevel ?? 1)) return false;
  }
  if (source.requiresDungeonId) {
    if (
      (ctx.snapshot.dungeons[source.requiresDungeonId]?.completions ?? 0) <
      (source.requiresDungeonCount ?? 1)
    ) {
      return false;
    }
  }
  if ((ctx.snapshot.townshipTasksCompleted ?? 0) < (source.requiresTownshipTasks ?? 0)) return false;
  if ((ctx.snapshot.townshipBuildingCount ?? 0) < (source.requiresTownshipBuildings ?? 0)) return false;
  if (source.kind === "monster") {
    const monster = ctx.snapshot.monsters[source.sourceId];
    if (!monster || !monsterAccessible(ctx, monster)) return false;
  } else if (source.kind === "dungeon") {
    if (!dungeonAccessible(ctx, source.sourceId)) return false;
  } else if (source.kind === "stronghold") {
    const sh = ctx.snapshot.strongholds?.[source.sourceId];
    if (!sh || !strongholdAccessible(ctx, sh)) return false;
  }
  return true;
}

function itemAvailable(ctx: CombatContext, itemId: string): boolean {
  const item = ctx.snapshot.items[itemId];
  if (!item) return false;
  if (item.bankQty > 0 || item.equipped || item.discovered) return true;
  return item.sources.some((source) => sourceAccessible(ctx, source));
}

function indexDrops(snapshot: CompletionSnapshot): Map<string, DropEntry[]> {
  const bySource = new Map<string, DropEntry[]>();
  for (const item of Object.values(snapshot.items)) {
    if (!isBaseId(item.id)) continue;
    for (const source of item.sources) {
      if (source.kind !== "monster" && source.kind !== "dungeon" && source.kind !== "stronghold") continue;
      if (!(source.probability > 0) || !(source.quantity > 0)) continue;
      const key = `${source.kind}|${source.sourceId}`;
      const list = bySource.get(key);
      const entry: DropEntry = {
        itemId: item.id,
        probability: source.probability,
        quantity: source.quantity,
        sourceName: source.sourceName,
      };
      if (list) list.push(entry);
      else bySource.set(key, [entry]);
    }
  }
  return bySource;
}

function createContext(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  mods: SimModifiers
): CombatContext {
  return {
    snapshot,
    mods,
    config,
    ownedEquipment: ownedEquipmentSet(snapshot),
    drops: indexDrops(snapshot),
  };
}

function prepareContext(snapshot: CompletionSnapshot, config: EstimatorConfig, mods: SimModifiers): CombatContext {
  const ctx = createContext(snapshot, config, mods);
  const foodPlans = selectFoodPlans(ctx);
  ctx.foodPlan = foodPlans.primary;
  ctx.bankFoodPlan =
    foodPlans.bank &&
    foodPlans.primary &&
    (foodPlans.bank.itemId !== foodPlans.primary.itemId ||
      foodPlans.bank.heal !== foodPlans.primary.heal)
      ? foodPlans.bank
      : undefined;
  ctx.prayerPlan = selectPrayerPlan(ctx);
  ctx.basicPrayerPlan = selectBasicPrayerPlan(ctx);
  ctx.drPotionPlan = selectPotionPlan(ctx, "dr");
  ctx.dlPotionPlan = selectPotionPlan(ctx, "dl");
  return ctx;
}

/** Selects the preferred current-save food plan (renewable path before bank-only stock). */
export function selectCurrentFoodPlans(
  snapshot: CompletionSnapshot,
  mods: SimModifiers = emptySimModifiers(),
  config: EstimatorConfig = DEFAULT_ESTIMATOR_CONFIG
): CurrentFoodPlans {
  return selectFoodPlans(createContext(snapshot, config, mods));
}

/** Selects the current-save food used to convert combat HP demand into exact item quantities. */
export function selectCurrentFoodPlan(
  snapshot: CompletionSnapshot,
  mods: SimModifiers = emptySimModifiers(),
  config: EstimatorConfig = DEFAULT_ESTIMATOR_CONFIG
): FoodPlan | undefined {
  return selectCurrentFoodPlans(snapshot, mods, config).primary;
}

/**
 * Converts expected food HP demand into item-keyed inputs. Positive demand is never dropped:
 * when no food healing is known it becomes an `unresolved:foodHp` requirement instead.
 */
export function resolveCurrentFoodInput(
  snapshot: CompletionSnapshot,
  mods: SimModifiers = emptySimModifiers(),
  foodHp = 0,
  planOverride?: FoodPlan
): Record<string, number> {
  const inputs: Record<string, number> = {};
  if (!(foodHp > SUPPLY_EPSILON) || !Number.isFinite(foodHp)) return inputs;
  const plan = planOverride ?? selectCurrentFoodPlan(snapshot, mods);
  if (plan && plan.heal > 0) {
    addQuantity(inputs, plan.itemId, foodHp / plan.heal);
  } else {
    addUnresolved(inputs, "foodHp", foodHp);
  }
  return inputs;
}

function foodHealingById(snapshot: CompletionSnapshot): Map<string, number> {
  const cook = snapshot.skills["melvorD:Cooking"];
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;
  const heals = new Map<string, number>();
  for (const action of cook?.masteryActions ?? []) {
    if (!action.healsFor || !(action.healsFor > 0)) continue;
    const base = action.healsFor * numberMultiplier;
    if (action.productId) heals.set(action.productId, Math.max(heals.get(action.productId) ?? 0, base));
    if (action.perfectProductId) {
      heals.set(action.perfectProductId, Math.max(heals.get(action.perfectProductId) ?? 0, base * 1.1));
    }
  }
  return heals;
}

function renewableFoodCosts(ctx: CombatContext): Map<string, RenewableUnitCost> {
  const methods = [
    ...currentSkillMethods(ctx.snapshot, ctx.config, FOOD_SKILL_FILTER, ctx.mods),
  ];
  const producers = new Map<string, Array<{ method: CurrentMethod; outputQty: number }>>();
  for (const method of methods) {
    if (!(method.hours > SUPPLY_EPSILON) || !Number.isFinite(method.hours)) continue;
    for (const [itemId, outputQty] of Object.entries(method.outputs)) {
      if (!(outputQty > SUPPLY_EPSILON) || !Number.isFinite(outputQty)) continue;
      const list = producers.get(itemId);
      const entry = { method, outputQty };
      if (list) list.push(entry);
      else producers.set(itemId, [entry]);
    }
  }

  const resolved = new Map<string, RenewableUnitCost | null>();
  const visiting = new Set<string>();
  const resolve = (itemId: string): RenewableUnitCost | undefined => {
    const cached = resolved.get(itemId);
    if (cached !== undefined) return cached ?? undefined;
    if (visiting.has(itemId)) return undefined;
    visiting.add(itemId);
    let best: RenewableUnitCost | undefined;
    for (const producer of producers.get(itemId) ?? []) {
      const method = producer.method;
      let totalHours = method.hours;
      let totalGpCost = method.gpCost;
      let valid = true;
      const skillIds = new Set<string>(method.leadSkillIds);
      const rawInputs: Record<string, number> = {};
      for (const [inputId, inputQty] of Object.entries(method.inputs)) {
        if (!(inputQty > SUPPLY_EPSILON)) continue;
        const inputCost = resolve(inputId);
        if (!inputCost) {
          valid = false;
          break;
        }
        totalHours += inputQty * inputCost.hoursPerUnit;
        totalGpCost += inputQty * inputCost.gpCostPerUnit;
        for (const skillId of inputCost.skillIds) skillIds.add(skillId);
        rawInputs[inputId] = (rawInputs[inputId] ?? 0) + inputQty / producer.outputQty;
      }
      if (!valid) continue;
      const cost: RenewableUnitCost = {
        hoursPerUnit: totalHours / producer.outputQty,
        gpCostPerUnit: totalGpCost / producer.outputQty,
        skillIds: [...skillIds].sort(),
        rawInputs,
      };
      if (
        !best ||
        cost.hoursPerUnit < best.hoursPerUnit - SUPPLY_EPSILON ||
        (Math.abs(cost.hoursPerUnit - best.hoursPerUnit) <= SUPPLY_EPSILON &&
          cost.gpCostPerUnit < best.gpCostPerUnit - SUPPLY_EPSILON)
      ) {
        best = cost;
      }
    }
    visiting.delete(itemId);
    resolved.set(itemId, best ?? null);
    return best;
  };

  for (const itemId of producers.keys()) resolve(itemId);
  const out = new Map<string, RenewableUnitCost>();
  for (const [itemId, cost] of resolved) {
    if (cost) out.set(itemId, cost);
  }
  return out;
}

function selectFoodPlans(ctx: CombatContext): CurrentFoodPlans {
  const heals = foodHealingById(ctx.snapshot);
  if (heals.size === 0) return {};
  const renewableCosts = renewableFoodCosts(ctx);

  const renewable: FoodPlan[] = [];
  for (const [itemId, heal] of heals) {
    if (!(heal > 0)) continue;
    const cost = renewableCosts.get(itemId);
    if (cost && cost.hoursPerUnit > 0 && Number.isFinite(cost.hoursPerUnit)) {
      renewable.push({
        itemId,
        heal,
        renewable: true,
        hoursPerFood: cost.hoursPerUnit,
        gpCostPerFood: cost.gpCostPerUnit,
        rawInputs: cost.rawInputs,
        sourceSkillIds: cost.skillIds,
      });
    }
  }
  renewable.sort(
    (a, b) =>
      a.hoursPerFood! / a.heal - b.hoursPerFood! / b.heal ||
      (a.gpCostPerFood ?? 0) - (b.gpCostPerFood ?? 0) ||
      b.heal - a.heal ||
      a.itemId.localeCompare(b.itemId)
  );

  const bank: FoodPlan[] = [];
  for (const [itemId, heal] of heals) {
    const item = ctx.snapshot.items[itemId];
    if (!item || !(heal > 0) || !(item.bankQty > 0 || item.equipped)) continue;
    bank.push({ itemId, heal, renewable: false });
  }
  bank.sort((a, b) => b.heal - a.heal || a.itemId.localeCompare(b.itemId));

  return {
    primary: renewable[0] ?? bank[0],
    renewable: renewable[0],
    bank: bank[0],
  };
}

function selectPrayerPlan(ctx: CombatContext): PrayerPlan | undefined {
  const candidates: Array<PrayerPlan & { owned: boolean }> = [];
  for (const [itemId, points] of Object.entries(PRAYER_POINTS_BY_ITEM)) {
    if (!itemAvailable(ctx, itemId)) continue;
    const item = ctx.snapshot.items[itemId];
    candidates.push({
      itemId,
      points,
      owned: Boolean(item && (item.bankQty > 0 || item.equipped || item.discovered)),
    });
  }
  if (candidates.length === 0) return undefined;
  candidates.sort(
    (a, b) =>
      Number(b.owned) - Number(a.owned) ||
      b.points - a.points ||
      a.itemId.localeCompare(b.itemId)
  );
  const chosen = candidates[0]!;
  return { itemId: chosen.itemId, points: chosen.points };
}

const BASIC_PRAYER_BONE_IDS = ["melvorD:Bones", "melvorD:Big_Bones"] as const;

function hasRenewableSafeOrdinaryBoneSource(ctx: CombatContext, itemId: string): boolean {
  const item = ctx.snapshot.items[itemId];
  if (!item) return false;
  for (const source of item.sources) {
    if (source.kind !== "monster" || !(source.probability > 0) || !(source.quantity > 0)) continue;
    const monster = ctx.snapshot.monsters[source.sourceId];
    if (!monster || monster.isBoss || monster.dungeonId || monster.strongholdId) continue;
    if (sourceAccessible(ctx, source) && monsterAccessible(ctx, monster)) return true;
  }
  // Lightweight snapshots may keep drops on the monster but omit item sources.
  for (const monster of Object.values(ctx.snapshot.monsters)) {
    if (monster.isBoss || monster.dungeonId || monster.strongholdId) continue;
    if (!monsterAccessible(ctx, monster)) continue;
    if (
      monster.dropItems.some(
        (drop) => drop.itemId === itemId && drop.probability > 0 && drop.quantity > 0
      )
    ) {
      return true;
    }
  }
  return false;
}

function selectBasicPrayerPlan(ctx: CombatContext): PrayerPlan | undefined {
  const prayerLevel = ctx.snapshot.skills["melvorD:Prayer"]?.level ?? 1;
  const hasAllowedPrayer = (ctx.snapshot.combatCatalog?.prayers ?? []).some(
    (prayer) => /^(melvorD|melvorF):/.test(prayer.id) && prayer.level <= prayerLevel
  );
  if (!hasAllowedPrayer) return undefined;

  const candidates: PrayerPlan[] = [];
  for (const itemId of BASIC_PRAYER_BONE_IDS) {
    const points = PRAYER_POINTS_BY_ITEM[itemId];
    if (typeof points !== "number" || !(points > 0)) continue;
    if (!hasRenewableSafeOrdinaryBoneSource(ctx, itemId)) continue;
    candidates.push({ itemId, points, renewable: true });
  }
  candidates.sort((a, b) => b.points - a.points || a.itemId.localeCompare(b.itemId));
  return candidates[0];
}

function selectPotionPlan(ctx: CombatContext, kind: "dr" | "dl"): PotionPlan | undefined {
  const actionId =
    kind === "dr" ? "melvorF:Damage_Reduction_Potion" : "melvorF:Diamond_Luck_Potion";
  const catalogEntry = ctx.snapshot.potionCatalog?.find((entry) => entry.actionId === actionId);
  const candidates: Array<PotionPlan & { tier: number }> = [];

  if (catalogEntry) {
    for (const tier of catalogEntry.tiers) {
      if (!(tier.charges > 0) || !itemAvailable(ctx, tier.itemId)) continue;
      let resistancePct = 0;
      let diamondLuck = false;
      for (const modifier of tier.modifiers) {
        if (modifier.modifierId === "melvorD:flatResistance" || modifier.modifierId === "melvorD:resistance") {
          resistancePct += modifier.value;
        } else if (modifier.modifierId === "melvorD:attackRolls" && modifier.value >= 1) {
          diamondLuck = true;
        }
      }
      if (kind === "dr" && !(resistancePct > 0)) continue;
      if (kind === "dl" && !diamondLuck) continue;
      candidates.push({
        itemId: tier.itemId,
        charges: tier.charges,
        tier: tier.tier,
        ...(kind === "dr" ? { resistancePct } : { diamondLuck: true }),
      });
    }
  }

  if (candidates.length === 0) {
    for (const tier of kind === "dr" ? STATIC_DR_POTIONS : STATIC_DL_POTIONS) {
      if (!(tier.charges > 0) || !itemAvailable(ctx, tier.itemId)) continue;
      candidates.push({
        itemId: tier.itemId,
        charges: tier.charges,
        tier: tier.tier,
        ...(kind === "dr" ? { resistancePct: tier.resistancePct ?? 0 } : { diamondLuck: true }),
      });
    }
  }

  candidates.sort((a, b) => b.tier - a.tier || a.itemId.localeCompare(b.itemId));
  const chosen = candidates[0];
  if (!chosen) return undefined;
  return {
    itemId: chosen.itemId,
    charges: chosen.charges,
    ...(kind === "dr" ? { resistancePct: chosen.resistancePct ?? 0 } : { diamondLuck: true }),
  };
}

function familiarRequiredLevel(ctx: CombatContext, familiar: StaticFamiliar): number {
  const item = ctx.snapshot.items[familiar.itemId];
  const sourceLevel = item?.sources.find(
    (source) =>
      source.kind === "skill" &&
      source.sourceId === "melvorD:Summoning" &&
      typeof source.requiresLevel === "number"
  )?.requiresLevel;
  return sourceLevel ?? familiar.level;
}

function selectFamiliarPlan(
  ctx: CombatContext,
  style: CombatStyle,
  preferDefense: boolean
): FamiliarPlan | undefined {
  const summLvl = ctx.snapshot.skills["melvorD:Summoning"]?.level ?? 1;
  const matching = STATIC_FAMILIARS.filter((familiar) => familiar.style === style);
  const yak = STATIC_FAMILIARS.find((familiar) => familiar.familiarId === "melvorF:Yak");
  const ordered: StaticFamiliar[] = [];
  const append = (f: StaticFamiliar | undefined): void => {
    if (f && !ordered.includes(f)) ordered.push(f);
  };
  if (preferDefense) {
    append(yak);
    for (const familiar of matching) append(familiar);
  } else {
    for (const familiar of matching) append(familiar);
    append(yak);
  }

  for (const familiar of ordered) {
    const level = familiarRequiredLevel(ctx, familiar);
    if (summLvl < level) continue;
    const item = ctx.snapshot.items[familiar.itemId];
    if (!item || !itemAvailable(ctx, familiar.itemId)) continue;
    const markCount = (ctx.snapshot.summoningMarkCounts ?? {})[familiar.familiarId] ?? 0;
    const markDetail = ctx.snapshot.summoningMarks?.find((mark) => mark.id === familiar.familiarId);
    if (
      !(
        markCount >= 1 ||
        markDetail?.tabletDiscovered ||
        item.discovered ||
        item.bankQty > 0 ||
        item.equipped
      )
    ) {
      continue;
    }
    return {
      itemId: familiar.itemId,
      familiarId: familiar.familiarId,
      level,
      maxHit: familiar.maxHit,
      ...(familiar.resistancePct !== undefined ? { resistancePct: familiar.resistancePct } : {}),
      ...(familiar.accuracyPct !== undefined ? { accuracyPct: familiar.accuracyPct } : {}),
      ...(familiar.maxHitPct !== undefined ? { maxHitPct: familiar.maxHitPct } : {}),
    };
  }
  return undefined;
}

function buildSupplies(
  ctx: CombatContext,
  style: CombatStyle,
  preferDefense: boolean,
  profile: SupplyProfile = "optimized"
): SelectedCombatSupplies {
  const optionalEnabled = profile === "optimized";
  const prayerPlan =
    profile === "optimized"
      ? ctx.prayerPlan
      : profile === "basic-prayer"
        ? ctx.basicPrayerPlan
        : undefined;
  const potionPlan = optionalEnabled
    ? preferDefense
      ? ctx.drPotionPlan
      : ctx.dlPotionPlan
    : undefined;
  const familiarPlan = optionalEnabled
    ? selectFamiliarPlan(ctx, style, preferDefense)
    : undefined;
  const ownedSupplies: OwnedCombatSupplies = {
    usePrayer: Boolean(prayerPlan),
    ...(profile === "optimized" ? {} : { spellPolicy: "basic" as const }),
    ...(potionPlan
      ? {
          potion: {
            itemId: potionPlan.itemId,
            ...(potionPlan.resistancePct !== undefined ? { resistancePct: potionPlan.resistancePct } : {}),
            ...(potionPlan.diamondLuck ? { diamondLuck: true } : {}),
          },
        }
      : {}),
    ...(familiarPlan
      ? {
          familiar: {
            itemId: familiarPlan.itemId,
            level: familiarPlan.level,
            maxHit: familiarPlan.maxHit,
            ...(familiarPlan.resistancePct !== undefined ? { resistancePct: familiarPlan.resistancePct } : {}),
            ...(familiarPlan.accuracyPct !== undefined ? { accuracyPct: familiarPlan.accuracyPct } : {}),
            ...(familiarPlan.maxHitPct !== undefined ? { maxHitPct: familiarPlan.maxHitPct } : {}),
          },
        }
      : {}),
  };
  return { ownedSupplies, prayerPlan, potionPlan, familiarPlan };
}

function preparedPreset(
  ctx: CombatContext,
  style: StyleVariant,
  preferDefense: boolean,
  profile: SupplyProfile,
  requiredSlayerItemId: string | undefined,
  dragonbreath: boolean,
  onSlayerTask: boolean
): PreparedPreset {
  const key = JSON.stringify([style.key, preferDefense, profile, requiredSlayerItemId, dragonbreath, onSlayerTask]);
  const presets = (ctx.presets ??= new Map<string, PreparedPreset>());
  const cached = presets.get(key);
  if (cached) return cached;

  const supplies = buildSupplies(ctx, style.style, preferDefense, profile);
  const loadout = buildVirtualCombatLoadout({
    snapshot: ctx.snapshot,
    style: style.style,
    mods: ctx.mods,
    progressionMode: "owned",
    meleeSubStyle: style.meleeSubStyle,
    requiredSlayerItemId,
    preferDragonbreathShield: dragonbreath,
    preferDefense,
    isSlayerTask: onSlayerTask,
    ownedSupplies: supplies.ownedSupplies,
  });
  const preset = { supplies, loadout };
  presets.set(key, preset);
  return preset;
}

function loadoutSupportsStyle(snapshot: CompletionSnapshot, loadout: VirtualCombatLoadout): boolean {
  if (!snapshot.combatCatalog) return true;
  const weapon = loadout.slots["melvorD:Weapon"];
  const quiver = loadout.slots["melvorD:Quiver"];
  if (loadout.style === "melee") return weapon?.attackType === "melee";
  if (loadout.style === "ranged") return weapon?.attackType === "ranged" || quiver?.attackType === "ranged";
  return Boolean(loadout.spell) && weapon?.attackType === "magic";
}

function loadoutMeetsSlayerRequirement(
  ctx: CombatContext,
  loadout: VirtualCombatLoadout,
  requiredItemId: string | undefined
): boolean {
  if (!requiredItemId || loadout.hasSlayerBypass || hasSlayerBypass(ctx)) return true;
  return Object.values(loadout.slots).some((item) => item.id === requiredItemId);
}

function evaluateMonsterPreset(
  ctx: CombatContext,
  monster: MonsterSnapshot,
  style: StyleVariant,
  preferDefense: boolean,
  onSlayerTask = false,
  profile: SupplyProfile = "optimized"
): EvaluatedEngagement | undefined {
  const { supplies, loadout } = preparedPreset(
    ctx,
    style,
    preferDefense,
    profile,
    monster.slayerAreaItemReq,
    Boolean(monster.specialSummary?.hasDragonbreath),
    onSlayerTask
  );
  if (!loadoutSupportsStyle(ctx.snapshot, loadout)) return undefined;
  if (!loadoutMeetsSlayerRequirement(ctx, loadout, monster.slayerAreaItemReq)) return undefined;
  const fight = evaluateDetailedMonsterFight({
    snapshot: ctx.snapshot,
    monster,
    loadout,
    mods: ctx.mods,
    allowManualClears: true,
    onSlayerTask,
  });
  return {
    loadout,
    foodPlan: ctx.foodPlan,
    prayerPlan: supplies.prayerPlan,
    potionPlan: supplies.potionPlan,
    familiarPlan: supplies.familiarPlan,
    fights: [{ monsterId: monster.id, monster, count: 1, fight, seconds: fight.secondsPerKill }],
    seconds: fight.secondsPerKill,
    allIdleSafe: fight.isIdleSafe,
    allViable: fight.isViable,
    worstEnemyHitAfterDr: fight.enemyMaxHitAfterDr,
    minAutoEatThresholdHp: fight.autoEatThresholdHp,
    counts: { [monster.id]: 1 },
    coinDropKills: { [monster.id]: 1 },
  };
}

function dungeonWaves(
  snapshot: CompletionSnapshot,
  dungeonId: string
): MonsterSnapshot[] | undefined {
  const dungeon = snapshot.dungeons[dungeonId];
  if (!dungeon) return undefined;
  const waves: MonsterSnapshot[] = [];
  if (dungeonId === "melvorF:Impending_Darkness") {
    const areaIds: Record<string, true> = {
      "melvorF:UnhallowedWasteland": true,
      "melvorF:Dark_Waters": true,
      "melvorF:Perilous_Peaks": true,
      "melvorF:Shrouded_Badlands": true,
    };
    const areaMonsters = Object.values(snapshot.monsters).filter(
      (m) => m.slayerAreaId !== undefined && areaIds[m.slayerAreaId] === true
    );
    const baneId = dungeon.monsterIds[dungeon.monsterIds.length - 1];
    const bane = (baneId ? snapshot.monsters[baneId] : undefined) ?? snapshot.monsters["melvorF:Bane"];
    if (areaMonsters.length > 0 || bane) {
      for (let cycle = 0; cycle < 5; cycle += 1) {
        for (const monster of areaMonsters) waves.push(monster);
        if (bane) waves.push(bane);
      }
      return waves;
    }
  }
  for (const mid of dungeon.monsterIds) {
    const monster = snapshot.monsters[mid];
    if (!monster) return undefined;
    waves.push(monster);
  }
  return waves;
}

function firstSlayerRequirement(waves: readonly MonsterSnapshot[]): string | undefined {
  for (const wave of waves) {
    if (wave.slayerAreaItemReq) return wave.slayerAreaItemReq;
  }
  return undefined;
}

function wavesMeetSlayerRequirements(
  ctx: CombatContext,
  loadout: VirtualCombatLoadout,
  waves: readonly MonsterSnapshot[]
): boolean {
  for (const wave of waves) {
    if (
      wave.slayerAreaItemReq &&
      !loadoutMeetsSlayerRequirement(ctx, loadout, wave.slayerAreaItemReq)
    ) {
      return false;
    }
  }
  return true;
}

function evaluateDungeonPreset(
  ctx: CombatContext,
  dungeonId: string,
  waves: readonly MonsterSnapshot[],
  style: StyleVariant,
  preferDefense: boolean,
  profile: SupplyProfile = "optimized"
): EvaluatedEngagement | undefined {
  const requiredSlayerItemId = firstSlayerRequirement(waves);
  const anyDragonbreath = waves.some((wave) => wave.specialSummary?.hasDragonbreath);
  const { supplies, loadout } = preparedPreset(ctx, style, preferDefense, profile, requiredSlayerItemId, anyDragonbreath, false);
  if (!loadoutSupportsStyle(ctx.snapshot, loadout)) return undefined;
  if (!wavesMeetSlayerRequirements(ctx, loadout, waves)) return undefined;

  const fights: EvaluatedFight[] = [];
  const counts: Record<string, number> = {};
  let seconds = 0;
  let allIdleSafe = true;
  let allViable = true;
  let worstEnemyHitAfterDr = 0;
  let minAutoEatThresholdHp = Infinity;
  for (const monster of waves) {
    const fight = evaluateDetailedMonsterFight({
      snapshot: ctx.snapshot,
      monster,
      loadout,
      mods: ctx.mods,
      allowManualClears: true,
    });
    fights.push({ monsterId: monster.id, monster, count: 1, fight, seconds: fight.secondsPerKill });
    counts[monster.id] = (counts[monster.id] ?? 0) + 1;
    seconds += fight.secondsPerKill;
    if (!fight.isIdleSafe) allIdleSafe = false;
    if (!fight.isViable) allViable = false;
    worstEnemyHitAfterDr = Math.max(worstEnemyHitAfterDr, fight.enemyMaxHitAfterDr);
    minAutoEatThresholdHp = Math.min(minAutoEatThresholdHp, fight.autoEatThresholdHp);
  }
  if (fights.length === 0 || !(seconds > 0)) return undefined;

  const listedLast = ctx.snapshot.dungeons[dungeonId]?.monsterIds.at(-1);
  const finalId = listedLast && (counts[listedLast] ?? 0) > 0 ? listedLast : fights.at(-1)!.monsterId;
  const coinDropKills: Record<string, number> = { [finalId]: 1 };

  return {
    loadout,
    foodPlan: ctx.foodPlan,
    prayerPlan: supplies.prayerPlan,
    potionPlan: supplies.potionPlan,
    familiarPlan: supplies.familiarPlan,
    fights,
    seconds,
    allIdleSafe,
    allViable,
    worstEnemyHitAfterDr,
    minAutoEatThresholdHp: Number.isFinite(minAutoEatThresholdHp) ? minAutoEatThresholdHp : 0,
    counts,
    coinDropKills,
  };
}

function evaluateStrongholdPreset(
  ctx: CombatContext,
  stronghold: StrongholdSnapshot,
  style: StyleVariant,
  preferDefense: boolean,
  profile: SupplyProfile = "optimized"
): EvaluatedEngagement | undefined {
  const waves = stronghold.monsterIds.map((mid) => ctx.snapshot.monsters[mid]).filter(
    (monster): monster is MonsterSnapshot => monster !== undefined
  );
  if (waves.length === 0) return undefined;
  const requiredSlayerItemId = firstSlayerRequirement(waves);
  const anyDragonbreath = waves.some((wave) => wave.specialSummary?.hasDragonbreath);
  const { supplies, loadout } = preparedPreset(ctx, style, preferDefense, profile, requiredSlayerItemId, anyDragonbreath, false);
  if (!loadoutSupportsStyle(ctx.snapshot, loadout)) return undefined;
  if (!wavesMeetSlayerRequirements(ctx, loadout, waves)) return undefined;

  const clear = evaluateStrongholdClearWithLoadout({
    snapshot: ctx.snapshot,
    strongholdId: stronghold.id,
    mods: ctx.mods,
    loadout,
    allowManualClears: true,
  });
  if (clear.fights.length === 0 || !(clear.seconds > 0)) return undefined;
  const counts: Record<string, number> = {};
  for (const entry of clear.fights) {
    counts[entry.monsterId] = (counts[entry.monsterId] ?? 0) + entry.count;
  }
  return {
    loadout,
    foodPlan: ctx.foodPlan,
    prayerPlan: supplies.prayerPlan,
    potionPlan: supplies.potionPlan,
    familiarPlan: supplies.familiarPlan,
    fights: clear.fights,
    seconds: clear.seconds,
    allIdleSafe: clear.allIdleSafe,
    allViable: clear.allViable,
    worstEnemyHitAfterDr: clear.worstEnemyHitAfterDr,
    minAutoEatThresholdHp: clear.minAutoEatThresholdHp,
    counts,
    coinDropKills: { ...counts },
  };
}

function evaluatePreset(
  ctx: CombatContext,
  source: EngagementSource,
  style: StyleVariant,
  preferDefense: boolean,
  providedDungeonWaves?: readonly MonsterSnapshot[],
  profile: SupplyProfile = "optimized"
): EvaluatedEngagement | undefined {
  if (source.kind === "monster") {
    const monster = ctx.snapshot.monsters[source.id];
    return monster
      ? evaluateMonsterPreset(ctx, monster, style, preferDefense, false, profile)
      : undefined;
  }
  if (source.kind === "dungeon") {
    const waves = providedDungeonWaves ?? dungeonWaves(ctx.snapshot, source.id);
    return waves
      ? evaluateDungeonPreset(ctx, source.id, waves, style, preferDefense, profile)
      : undefined;
  }
  const stronghold = ctx.snapshot.strongholds?.[source.id];
  return stronghold
    ? evaluateStrongholdPreset(ctx, stronghold, style, preferDefense, profile)
    : undefined;
}

function addSourceOutputs(
  ctx: CombatContext,
  source: EngagementSource,
  outputs: Record<string, number>
): void {
  const lootDoubleFactor =
    1 +
    Math.max(
      0,
      Math.min(
        100,
        ctx.snapshot.globalModifiers.combatLootDoublingPct + (ctx.mods.combatLootDoublingPct ?? 0)
      )
    ) /
      100;

  const dungeon = source.kind === "dungeon" ? ctx.snapshot.dungeons[source.id] : undefined;
  const stronghold = source.kind === "stronghold" ? ctx.snapshot.strongholds?.[source.id] : undefined;
  const entries = (ctx.drops.get(`${source.kind}|${source.id}`) ?? []).filter((entry) => {
    if (source.kind === "dungeon") {
      if (entry.sourceName.startsWith("Dungeon First Clear")) return false;
      if (dungeon?.oneTimeRewardId && entry.itemId === dungeon.oneTimeRewardId) return false;
    }
    if (source.kind === "stronghold") {
      if (entry.sourceName.includes("(Standard)") || entry.sourceName.includes("(Augmented)")) {
        return false;
      }
    }
    return true;
  });

  if (entries.length > 0) {
    for (const entry of entries) {
      addQuantity(outputs, entry.itemId, entry.probability * entry.quantity * lootDoubleFactor);
    }
    return;
  }
  if (source.kind === "monster") {
    const monster = ctx.snapshot.monsters[source.id];
    for (const drop of monster?.dropItems ?? []) {
      if (!isBaseId(drop.itemId)) continue;
      addQuantity(outputs, drop.itemId, drop.probability * drop.quantity * lootDoubleFactor);
    }
  } else if (source.kind === "dungeon" && dungeon?.rewardChestId) {
    addQuantity(outputs, dungeon.rewardChestId, lootDoubleFactor);
  } else if (source.kind === "stronghold" && stronghold) {
    // Strongholds with no captured tier reward sources still expose their boss drops through
    // the matching monster sources only when explicitly represented; no synthetic output.
  }
}

function computeGp(
  ctx: CombatContext,
  engagement: EvaluatedEngagement,
  onSlayerTask = false
): number {
  return monsterCoinGp({
    snapshot: ctx.snapshot,
    extraPct: ctx.mods.currencyGainPct + ctx.mods.combatGpGainPct,
    kills: engagement.coinDropKills,
    onTask: onSlayerTask ? engagement.coinDropKills : {},
    fights: engagement.fights.map(({ monster, count, fight }) => ({
      monster, count, fight, onTask: onSlayerTask,
    })),
    useActiveSummoningSynergy: false,
  });
}

function xpModifier(ctx: CombatContext, skillId: string): { pct: number; halve: boolean } {
  const skill = ctx.snapshot.skills[skillId];
  const nonCombat = skillId === "melvorD:Summoning" || Boolean(skill && !skill.isCombat);
  const pct =
    (skill?.xpModPct ?? 0) +
    ctx.mods.globalSkillXpPct +
    (nonCombat ? ctx.mods.nonCombatSkillXpPct : 0) +
    (ctx.mods.skillXpBonusPct[skillId] ?? 0);
  return { pct, halve: ctx.snapshot.globalModifiers.halveSkillXp };
}

function buildSetupLines(ctx: CombatContext, style: StyleVariant, engagement: EvaluatedEngagement): string[] {
  const loadout = engagement.loadout;
  const lines: string[] = [`${style.label} combat style`];
  for (const slot of Object.keys(loadout.slots).sort()) {
    const item = loadout.slots[slot];
    if (item) lines.push(`${slot.split(":").pop() ?? slot}: ${item.name}`);
  }
  if (loadout.spell) lines.push(`Spell: ${loadout.spell.name}`);
  if (loadout.prayers.length > 0) {
    lines.push(`Prayers: ${loadout.prayers.map((prayer) => prayer.name).join(", ")}`);
  }
  if (engagement.potionPlan) {
    lines.push(
      `Potion: ${ctx.snapshot.items[engagement.potionPlan.itemId]?.name ?? engagement.potionPlan.itemId}`
    );
  }
  if (engagement.familiarPlan) {
    lines.push(
      `Familiar: ${ctx.snapshot.items[engagement.familiarPlan.itemId]?.name ?? engagement.familiarPlan.itemId}`
    );
  }
  if (engagement.foodPlan) {
    lines.push(`Food: ${ctx.snapshot.items[engagement.foodPlan.itemId]?.name ?? engagement.foodPlan.itemId}`);
  }
  return lines;
}

function damageXpField(style: StyleVariant): CombatXpField {
  if (style.style === "melee") {
    if (style.meleeSubStyle === "Attack") return "attack";
    if (style.meleeSubStyle === "Defence") return "defence";
    return "strength";
  }
  return style.style;
}

function addSkillPetRoll(
  rolls: Map<string, SkillPetRollEntry>,
  skillId: string,
  intervalMs: number,
  count: number
): void {
  if (!(count > SUPPLY_EPSILON) || !Number.isFinite(count) || !(intervalMs > 0)) return;
  const key = `${skillId}|${intervalMs}`;
  const existing = rolls.get(key);
  if (existing) existing.rolls += count;
  else rolls.set(key, { skillId, intervalMs, rolls: count });
}

function sortedSkillPetRolls(rolls: Map<string, SkillPetRollEntry>): SkillPetRollEntry[] {
  return [...rolls.values()].sort(
    (a, b) => a.skillId.localeCompare(b.skillId) || a.intervalMs - b.intervalMs
  );
}

function applyXpModifiers(ctx: CombatContext, rawXp: Record<string, number>): Record<string, number> {
  const xp: Record<string, number> = {};
  for (const [skillId, raw] of Object.entries(rawXp)) {
    if (!(raw > SUPPLY_EPSILON)) continue;
    const modifier = xpModifier(ctx, skillId);
    const amount = modifyXp(raw, modifier.pct, modifier.halve);
    if (amount > SUPPLY_EPSILON) xp[skillId] = amount;
  }
  return xp;
}

function addSlayerCoinOutputs(
  ctx: CombatContext,
  engagement: EvaluatedEngagement,
  category: SlayerCategorySnapshot,
  outputs: Record<string, number>
): void {
  const snapshot = ctx.snapshot;
  const passive = snapshot.combat.passiveModifiers ?? emptyPassive();
  const numberMultiplier = snapshot.numberMultiplier ?? NUMBER_MULTIPLIER;
  const scMult =
    1 +
    (passive.slayerTaskCurrencyPct +
      ctx.mods.slayerCoinGainPct +
      snapshot.globalModifiers.currencyGainPct +
      ctx.mods.currencyGainPct) /
      100;
  const effectMult =
    1 + (snapshot.globalModifiers.currencyGainPct + ctx.mods.currencyGainPct) / 100;

  for (const entry of engagement.fights) {
    const monster = snapshot.monsters[entry.monsterId];
    if (!monster) continue;
    const fight = entry.fight;
    const normHp = monster.maxHitpoints / numberMultiplier;
    const flatStyleSc =
      fight.style === "melee"
        ? passive.flatSlayerTaskCurrencyMelee
        : fight.style === "ranged"
          ? passive.flatSlayerTaskCurrencyRanged
          : passive.flatSlayerTaskCurrencyMagic;
    const baseSc =
      (normHp * category.currencyPercent) / 10 + flatStyleSc * monster.combatLevel;
    const effectSc =
      (fight.coinEvents.lifestealHealing * (passive.slayerCoinLifestealPct ?? 0)) / 100 +
      (fight.style === "magic"
        ? (normHp * (passive.slayerCoinMagicTaskDamagePct ?? 0)) / 100
        : 0) +
      fight.coinEvents.hits *
        (passive.slayerCoinPerTaskHitPerResistance ?? 0) *
        monster.damageReductionPct;
    addQuantity(outputs, SLAYER_COINS_ID, (baseSc * scMult + effectSc * effectMult) * entry.count);
  }
}

function computeMetrics(
  ctx: CombatContext,
  source: EngagementSource,
  style: StyleVariant,
  engagement: EvaluatedEngagement,
  options: { onSlayerTask?: boolean; slayerCategory?: SlayerCategorySnapshot } = {}
): CombatMetrics {
  const hours = engagement.seconds / 3600;
  const rawXp: Record<string, number> = {};
  const inputs: Record<string, number> = {};
  const outputs: Record<string, number> = {};
  const rollMap = new Map<string, SkillPetRollEntry>();
  let foodHp = 0;
  let prayerPoints = 0;
  let totalRunes = 0;
  let attackCycles = 0;
  let summonAttacks = 0;
  const loadout = engagement.loadout;
  const intervalMs = Math.max(50, loadout.attackSpeedMs || ctx.snapshot.combat.attackIntervalMs);
  const damageField = damageXpField(style);
  const prayerConsumesPoints =
    loadout.prayers.length > 0 &&
    loadout.prayerPointsPerPlayer +
      loadout.prayerPointsPerEnemy +
      loadout.prayerPointsPerRegen >
      SUPPLY_EPSILON;

  for (const entry of engagement.fights) {
    const fight = entry.fight;
    const resourceSeconds = entry.seconds;
    foodHp += fight.foodHpPerHour * (resourceSeconds / 3600);
    prayerPoints += fight.prayerPointsPerHour * (resourceSeconds / 3600);
    totalRunes += fight.runesPerHour * (resourceSeconds / 3600);
    attackCycles += fight.attackCyclesPerKill * entry.count;
    summonAttacks += fight.coinEvents.summonAttacks * entry.count;
    for (const [field, skillId] of FIGHT_XP_SKILLS) {
      rawXp[skillId] = (rawXp[skillId] ?? 0) + fight.xpPerKill[field] * entry.count;
    }

    const damagingHits = fight.damagingHitsPerKill * entry.count;
    if (damagingHits > SUPPLY_EPSILON) {
      if (fight.xpPerKill[damageField] > 0) {
        addSkillPetRoll(rollMap, style.leadSkillId, intervalMs, damagingHits);
      }
      if (fight.xpPerKill.hitpoints > 0) {
        addSkillPetRoll(rollMap, "melvorD:Hitpoints", intervalMs, damagingHits);
      }
      if (options.onSlayerTask && fight.xpPerKill.slayer > 0) {
        addSkillPetRoll(rollMap, "melvorD:Slayer", intervalMs, damagingHits);
      }
    }
    if (prayerConsumesPoints && fight.prayerPointsPerHour > 0) {
      addSkillPetRoll(rollMap, "melvorD:Prayer", intervalMs, fight.prayerRollsPerKill * entry.count);
    }
  }

  if (engagement.familiarPlan && summonAttacks > SUPPLY_EPSILON) {
    rawXp["melvorD:Summoning"] =
      (rawXp["melvorD:Summoning"] ?? 0) +
      summonAttacks * summoningTabletUseXp(engagement.familiarPlan.level, 3000);
  }

  if (foodHp > SUPPLY_EPSILON) {
    if (engagement.foodPlan && engagement.foodPlan.heal > 0) {
      addQuantity(inputs, engagement.foodPlan.itemId, foodHp / engagement.foodPlan.heal);
    } else {
      addUnresolved(inputs, "foodHp", foodHp);
    }
  }

  if (prayerPoints > SUPPLY_EPSILON) {
    if (engagement.prayerPlan && engagement.prayerPlan.points > 0) {
      addQuantity(inputs, engagement.prayerPlan.itemId, prayerPoints / engagement.prayerPlan.points);
    } else {
      addUnresolved(inputs, "prayerPoints", prayerPoints);
    }
  }

  const runePreservation =
    Math.max(0, Math.min(BASE_PRESERVATION_CAP_PCT, loadout.runePreservationPct)) / 100;
  let accountedRunes = 0;
  for (const rune of loadout.runesPerCast) {
    const quantity = attackCycles * rune.quantity * (1 - runePreservation);
    if (quantity > SUPPLY_EPSILON) {
      addQuantity(inputs, rune.itemId, quantity);
      accountedRunes += quantity;
    }
  }
  if (totalRunes > accountedRunes + SUPPLY_EPSILON) {
    addUnresolved(inputs, "runes", totalRunes - accountedRunes);
  }

  if (loadout.usesAmmo) {
    const preservation =
      Math.max(0, Math.min(BASE_PRESERVATION_CAP_PCT, loadout.ammoPreservationPct ?? 0)) / 100;
    const ammo = attackCycles * (1 - preservation);
    if (ammo > SUPPLY_EPSILON) {
      const quiver = loadout.slots["melvorD:Quiver"];
      if (quiver?.id) addQuantity(inputs, quiver.id, ammo);
      else addUnresolved(inputs, "ammo", ammo);
    }
  }

  if (engagement.potionPlan) {
    if (attackCycles > SUPPLY_EPSILON) {
      const flatCharges =
        (ctx.snapshot.globalModifiers.flatPotionCharges ?? 0) + (ctx.mods.flatPotionCharges ?? 0);
      const preservation =
        Math.max(
          0,
          Math.min(
            BASE_PRESERVATION_CAP_PCT,
            (ctx.snapshot.globalModifiers.potionPreservationPct ?? 0) +
              (ctx.mods.potionPreservationPct ?? 0)
          )
        ) / 100;
      const chargesPerPotion = Math.max(1, engagement.potionPlan.charges + flatCharges);
      const effectiveChargesPerPotion = chargesPerPotion / Math.max(0.2, 1 - preservation);
      addQuantity(inputs, engagement.potionPlan.itemId, attackCycles / effectiveChargesPerPotion);
    }
  } else if ((loadout.potionChargesPerHour ?? 0) > 0) {
    addUnresolved(inputs, "potion", (loadout.potionChargesPerHour ?? 0) * hours);
  }

  if (engagement.familiarPlan && summonAttacks > SUPPLY_EPSILON) {
    const preservation =
      Math.max(
        0,
        Math.min(
          BASE_PRESERVATION_CAP_PCT,
          (ctx.snapshot.globalModifiers.summoningChargePreservationPct ?? 0) +
            (ctx.mods.summoningChargePreservationPct ?? 0)
        )
      ) / 100;
    addQuantity(inputs, engagement.familiarPlan.itemId, summonAttacks * (1 - preservation));
  } else if ((loadout.summonDps ?? 0) > 0 && summonAttacks > SUPPLY_EPSILON) {
    addUnresolved(inputs, "summoningTablet", summonAttacks);
  }

  addSourceOutputs(ctx, source, outputs);
  if (options.onSlayerTask && options.slayerCategory) {
    addSlayerCoinOutputs(ctx, engagement, options.slayerCategory, outputs);
  }
  const gp = computeGp(ctx, engagement, Boolean(options.onSlayerTask));

  return {
    hours,
    rawXp,
    inputs,
    outputs,
    gp,
    skillPetRolls: sortedSkillPetRolls(rollMap),
  };
}

function engagementFoodHp(engagement: EvaluatedEngagement): number {
  let foodHp = 0;
  for (const entry of engagement.fights) {
    foodHp += entry.fight.foodHpPerHour * (entry.seconds / 3600);
  }
  return foodHp;
}

interface MethodNamingOptions {
  idSuffix?: string;
  nameSuffix?: string;
}

function buildMethod(
  ctx: CombatContext,
  source: EngagementSource,
  style: StyleVariant,
  engagement: EvaluatedEngagement,
  variant: "safe" | "manual",
  options: MethodNamingOptions = {}
): CurrentMethod | undefined {
  const metrics = computeMetrics(ctx, source, style, engagement);
  const hours = metrics.hours;
  if (!(hours > 0) || !Number.isFinite(hours)) return undefined;

  const rawXp = metrics.rawXp;
  const xp = applyXpModifiers(ctx, rawXp);
  const inputs = metrics.inputs;
  const outputs = metrics.outputs;
  const gp = metrics.gp;

  const minimumLevels: Record<string, number> = {};
  if (source.kind === "monster") {
    const monster = ctx.snapshot.monsters[source.id];
    if (monster && monster.slayerLevelReq > 0) {
      minimumLevels["melvorD:Slayer"] = monster.slayerLevelReq;
    }
  } else if (source.kind === "dungeon") {
    const levels = DUNGEON_GATES[source.id]?.minimumLevels;
    for (const [skillId, level] of Object.entries(levels ?? {})) minimumLevels[skillId] = level;
  }

  const manualReason =
    variant === "manual"
      ? `Manual eating required: incoming max hit ${Math.ceil(engagement.worstEnemyHitAfterDr)} exceeds auto-eat threshold ${Math.floor(engagement.minAutoEatThresholdHp)}`
      : undefined;

  return {
    id: `combat:${source.kind}:${source.id}:${style.key}:${variant}${options.idSuffix ?? ""}`,
    name: `${source.name} (${style.label}${variant === "manual" ? ", manual" : ""}${options.nameSuffix ?? ""})`,
    setup: buildSetupLines(ctx, style, engagement),
    leadSkillIds: [style.leadSkillId],
    hours,
    lane: "active",
    xp,
    outputs,
    inputs,
    gp,
    gpCost: 0,
    idleSafe: variant === "safe",
    ...(manualReason ? { manualReason } : {}),
    ...(metrics.skillPetRolls.length > 0 ? { skillPetRolls: metrics.skillPetRolls } : {}),
    sourceKind: source.kind,
    sourceId: source.id,
    ...(Object.keys(minimumLevels).length > 0 ? { minimumLevels } : {}),
  };
}

function evaluationRank(engagement: EvaluatedEngagement): [number, number, number] {
  // Faster kills win; lower incoming peak breaks ties for manual variants.
  return [engagement.seconds, engagement.worstEnemyHitAfterDr, Object.keys(engagement.counts).length];
}

function compareEvaluations(a: EvaluatedEngagement, b: EvaluatedEngagement): number {
  const rankA = evaluationRank(a);
  const rankB = evaluationRank(b);
  for (let i = 0; i < rankA.length; i += 1) {
    if (rankA[i]! !== rankB[i]!) return rankA[i]! - rankB[i]!;
  }
  return 0;
}

function profileNaming(profile: SupplyProfile): MethodNamingOptions {
  if (profile === "baseline") return { idSuffix: ":baseline", nameSuffix: ", baseline" };
  if (profile === "basic-prayer") {
    return { idSuffix: ":basic-prayer", nameSuffix: ", basic prayer" };
  }
  return {};
}

function* buildMethodVariants(
  ctx: CombatContext,
  source: EngagementSource,
  style: StyleVariant,
  engagement: EvaluatedEngagement,
  variant: "safe" | "manual",
  profile: SupplyProfile = "optimized"
): Generator<CurrentMethod> {
  const naming = profileNaming(profile);
  const primary = buildMethod(ctx, source, style, engagement, variant, naming);
  if (primary) yield primary;
  if (!primary || !ctx.bankFoodPlan || !engagement.foodPlan) return;
  if (
    ctx.bankFoodPlan.itemId === engagement.foodPlan.itemId &&
    ctx.bankFoodPlan.heal === engagement.foodPlan.heal
  ) {
    return;
  }
  if (!(engagementFoodHp(engagement) > SUPPLY_EPSILON)) return;
  const bankEngagement: EvaluatedEngagement = {
    ...engagement,
    foodPlan: ctx.bankFoodPlan,
  };
  const bankMethod = buildMethod(ctx, source, style, bankEngagement, variant, {
    idSuffix: `${naming.idSuffix ?? ""}:bank-food`,
    nameSuffix: `${naming.nameSuffix ?? ""}, bank food`,
  });
  if (bankMethod) yield bankMethod;
}

function engagementModeledSupplySignature(
  ctx: CombatContext,
  style: StyleVariant,
  engagement: EvaluatedEngagement
): string {
  return JSON.stringify({
    spell: engagement.loadout.spell?.id ?? null,
    setup: buildSetupLines(ctx, style, engagement),
    prayerBone:
      engagement.loadout.prayers.length > 0 ? engagement.prayerPlan?.itemId ?? null : null,
    potion: engagement.potionPlan?.itemId ?? null,
    familiar: engagement.familiarPlan?.itemId ?? null,
  });
}

function* emitProfileVariants(
  ctx: CombatContext,
  source: EngagementSource,
  style: StyleVariant,
  profile: SupplyProfile,
  evaluations: readonly (EvaluatedEngagement | undefined)[],
  seenSignatures: { safe: Set<string>; manual: Set<string> }
): Generator<CurrentMethod> {
  const safeCandidates = evaluations.filter(
    (evaluation): evaluation is EvaluatedEngagement =>
      evaluation !== undefined && evaluation.allIdleSafe && evaluation.allViable
  );
  safeCandidates.sort(compareEvaluations);
  const bestSafe = safeCandidates[0];
  if (bestSafe) {
    const signature = engagementModeledSupplySignature(ctx, style, bestSafe);
    if (profile === "optimized" || !seenSignatures.safe.has(signature)) {
      seenSignatures.safe.add(signature);
      yield* buildMethodVariants(ctx, source, style, bestSafe, "safe", profile);
    }
  }

  if (!ctx.config.allowManualBossClears) return;
  const manualCandidates = evaluations.filter(
    (evaluation): evaluation is EvaluatedEngagement =>
      evaluation !== undefined && !evaluation.allIdleSafe && evaluation.allViable
  );
  manualCandidates.sort(compareEvaluations);
  const bestManual = manualCandidates[0];
  if (!bestManual) return;
  const signature = engagementModeledSupplySignature(ctx, style, bestManual);
  if (profile === "optimized" || !seenSignatures.manual.has(signature)) {
    seenSignatures.manual.add(signature);
    yield* buildMethodVariants(ctx, source, style, bestManual, "manual", profile);
  }
}

function* buildSourceStyleMethods(
  ctx: CombatContext,
  source: EngagementSource,
  style: StyleVariant,
  providedDungeonWaves?: readonly MonsterSnapshot[]
): Generator<CurrentMethod> {
  const optimizedOffensive = evaluatePreset(
    ctx,
    source,
    style,
    false,
    providedDungeonWaves,
    "optimized"
  );
  const optimizedDefensive = evaluatePreset(
    ctx,
    source,
    style,
    true,
    providedDungeonWaves,
    "optimized"
  );
  const seenSignatures = { safe: new Set<string>(), manual: new Set<string>() };
  yield* emitProfileVariants(
    ctx,
    source,
    style,
    "optimized",
    [optimizedOffensive, optimizedDefensive],
    seenSignatures
  );

  const optimizedEvaluations = [optimizedOffensive, optimizedDefensive].filter(
    (evaluation): evaluation is EvaluatedEngagement => evaluation !== undefined
  );
  const needsBaseline =
    style.style === "magic" ||
    optimizedEvaluations.some(
      (evaluation) =>
        evaluation.loadout.prayers.length > 0 ||
        Boolean(evaluation.potionPlan) ||
        Boolean(evaluation.familiarPlan)
    );
  if (needsBaseline) {
    const baselineEvaluations = [
      evaluatePreset(ctx, source, style, false, providedDungeonWaves, "baseline"),
      evaluatePreset(ctx, source, style, true, providedDungeonWaves, "baseline"),
    ];
    yield* emitProfileVariants(
      ctx,
      source,
      style,
      "baseline",
      baselineEvaluations,
      seenSignatures
    );
  }

  if (ctx.basicPrayerPlan) {
    const basicPrayerEvaluations = [
      evaluatePreset(ctx, source, style, false, providedDungeonWaves, "basic-prayer"),
      evaluatePreset(ctx, source, style, true, providedDungeonWaves, "basic-prayer"),
    ];
    yield* emitProfileVariants(
      ctx,
      source,
      style,
      "basic-prayer",
      basicPrayerEvaluations,
      seenSignatures
    );
  }
}

function slayerTaskTierInfo(category: SlayerCategorySnapshot): SlayerTaskTierInfo | undefined {
  const byId = SLAYER_TASK_TIER_INFO[category.id];
  if (byId) return byId;
  const mappedId = SLAYER_TASK_TIER_BY_NAME[category.name.trim().toLowerCase()];
  if (mappedId) return SLAYER_TASK_TIER_INFO[mappedId];
  if (!Number.isFinite(category.levelReq)) return undefined;
  const level = Math.max(1, category.levelReq);
  if (level >= 110) return { tier: 7 };
  if (level >= 100) return { tier: 6 };
  if (level >= 85) return { tier: 5 };
  if (level >= 75) return { tier: 4 };
  if (level >= 50) return { tier: 3 };
  if (level >= 25) return { tier: 2 };
  return { tier: 1 };
}

/** Expected value of the Melvor task-length roll `Tier * 10 + 4 * floor(r * Level + 1)`. */
function expectedSlayerTaskKills(tier: number, slayerLevel: number): number {
  const level = Math.max(1, Math.floor(slayerLevel));
  return tier * 10 + 2 * (level + 1);
}

/** One task extension adds `Tier * (10 + floor(SlayerLevel / 5))` kills. */
function slayerTaskExtensionKills(tier: number, slayerLevel: number): number {
  const level = Math.max(1, Math.floor(slayerLevel));
  return tier * (10 + Math.floor(level / 5));
}

function eligibleSlayerTaskTargets(
  ctx: CombatContext,
  category: SlayerCategorySnapshot
): MonsterSnapshot[] {
  const seen = new Set<string>();
  const targets: MonsterSnapshot[] = [];
  for (const monsterId of category.monsterIds) {
    if (seen.has(monsterId)) continue;
    seen.add(monsterId);
    const monster = ctx.snapshot.monsters[monsterId];
    if (!monster || !isBaseId(monster.id) || !monsterAccessible(ctx, monster)) continue;
    targets.push(monster);
  }
  return targets.sort((a, b) => a.id.localeCompare(b.id));
}

function selectBestEvaluation(
  evaluations: Array<EvaluatedEngagement | undefined>,
  predicate: (evaluation: EvaluatedEngagement) => boolean
): EvaluatedEngagement | undefined {
  const candidates = evaluations.filter(
    (evaluation): evaluation is EvaluatedEngagement =>
      evaluation !== undefined && predicate(evaluation)
  );
  candidates.sort(compareEvaluations);
  return candidates[0];
}

function buildSlayerTaskSetup(
  ctx: CombatContext,
  category: SlayerCategorySnapshot,
  targets: readonly MonsterSnapshot[],
  style: StyleVariant,
  baseKills: number,
  extensionKills: number,
  extended: boolean,
  tierInfo: SlayerTaskTierInfo,
  foodPlan?: FoodPlan,
  profile: SupplyProfile = "optimized"
): string[] {
  const lines: string[] = [
    `${style.label} combat style`,
    `Slayer task tier: ${category.name} (random target from ${targets.length} eligible monsters)`,
    `Expected base task length: ${Math.round(baseKills * 100) / 100} kills`,
  ];
  if (extended) {
    lines.push(
      `Task extension: +${Math.round(extensionKills * 100) / 100} kills${
        tierInfo.extensionCost !== undefined ? ` for ${tierInfo.extensionCost} Slayer Coins` : ""
      }`
    );
  }
  if (tierInfo.rollCost !== undefined) {
    lines.push(`New task cost: ${tierInfo.rollCost} Slayer Coins`);
  } else {
    lines.push("New task cost not captured");
  }
  const names = targets.map((target) => target.name);
  lines.push(
    names.length <= 10
      ? `Possible targets (uniform random): ${names.join(", ")}`
      : `Possible targets (uniform random): ${names.slice(0, 8).join(", ")}, ... (${names.length} total)`
  );
  if ((ctx.snapshot.shopPurchasedIds ?? []).includes("melvorF:Auto_Slayer")) {
    lines.push("Auto Slayer unlocked: same-tier renewal is free");
  }
  if (foodPlan) {
    lines.push(`Food: ${ctx.snapshot.items[foodPlan.itemId]?.name ?? foodPlan.itemId}`);
  }
  if (profile === "baseline") {
    lines.push("Baseline owned preset: optional combat supplies disabled");
  } else if (profile === "basic-prayer") {
    lines.push("Basic prayer preset: renewable bones, optional combat supplies disabled");
  }
  lines.push("Gear and consumables: selected for each assigned random target");
  return lines;
}

function buildSlayerTaskMethod(
  ctx: CombatContext,
  category: SlayerCategorySnapshot,
  targets: readonly MonsterSnapshot[],
  style: StyleVariant,
  perKillMetrics: readonly CombatMetrics[],
  variant: "safe" | "manual",
  extended: boolean,
  tierInfo: SlayerTaskTierInfo,
  manualReason?: string,
  options: MethodNamingOptions & { foodPlan?: FoodPlan; profile?: SupplyProfile } = {}
): CurrentMethod | undefined {
  if (targets.length === 0 || perKillMetrics.length !== targets.length) return undefined;
  const slayerSkill = ctx.snapshot.skills["melvorD:Slayer"];
  const slayerLevel = slayerSkill?.level ?? 1;
  const baseKills = expectedSlayerTaskKills(tierInfo.tier, slayerLevel);
  const extensionKills = extended ? slayerTaskExtensionKills(tierInfo.tier, slayerLevel) : 0;
  const expectedKills = baseKills + extensionKills;
  if (!(expectedKills > 0) || !Number.isFinite(expectedKills)) return undefined;

  const scale = expectedKills / targets.length;
  let hours = 0;
  let gp = 0;
  const rawXp: Record<string, number> = {};
  const inputs: Record<string, number> = {};
  const outputs: Record<string, number> = {};
  const rollMap = new Map<string, SkillPetRollEntry>();
  for (const metrics of perKillMetrics) {
    hours += metrics.hours * scale;
    gp += metrics.gp * scale;
    for (const [skillId, value] of Object.entries(metrics.rawXp)) {
      addQuantity(rawXp, skillId, value * scale);
    }
    for (const [itemId, value] of Object.entries(metrics.inputs)) {
      addQuantity(inputs, itemId, value * scale);
    }
    for (const [itemId, value] of Object.entries(metrics.outputs)) {
      addQuantity(outputs, itemId, value * scale);
    }
    for (const roll of metrics.skillPetRolls) {
      addSkillPetRoll(rollMap, roll.skillId, roll.intervalMs, roll.rolls * scale);
    }
  }

  if (extended && tierInfo.extensionCost !== undefined && tierInfo.extensionCost > 0) {
    addQuantity(inputs, SLAYER_COINS_ID, tierInfo.extensionCost);
  }
  const upfrontCost =
    (tierInfo.rollCost ?? 0) +
    (extended && tierInfo.extensionCost !== undefined ? tierInfo.extensionCost : 0);
  if (!(hours > 0) || !Number.isFinite(hours)) return undefined;

  const xp = applyXpModifiers(ctx, rawXp);
  const skillPetRolls = sortedSkillPetRolls(rollMap);
  const firstBatchInputs: Record<string, number> = {};
  if (upfrontCost > SUPPLY_EPSILON) firstBatchInputs[SLAYER_COINS_ID] = upfrontCost;

  return {
    id: `combat:slayer-task:${category.id}:${style.key}:${extended ? "extended:" : ""}${variant}${options.idSuffix ?? ""}`,
    name: `${category.name} Slayer Task (${style.label}${extended ? ", extended" : ""}${variant === "manual" ? ", manual" : ""}${options.nameSuffix ?? ""}; random target)`,
    setup: buildSlayerTaskSetup(
      ctx,
      category,
      targets,
      style,
      baseKills,
      extensionKills,
      extended,
      tierInfo,
      options.foodPlan,
      options.profile
    ),
    leadSkillIds: [style.leadSkillId, "melvorD:Slayer"],
    hours,
    lane: "active",
    xp,
    outputs,
    inputs,
    ...(Object.keys(firstBatchInputs).length > 0 ? { firstBatchInputs } : {}),
    gp,
    gpCost: 0,
    idleSafe: variant === "safe",
    ...(variant === "manual" && manualReason ? { manualReason } : {}),
    ...(skillPetRolls.length > 0 ? { skillPetRolls } : {}),
    sourceKind: "special",
    sourceId: category.id,
    minimumLevels: { "melvorD:Slayer": Math.max(1, category.levelReq) },
  };
}

function* emitSlayerTaskVariants(
  ctx: CombatContext,
  category: SlayerCategorySnapshot,
  targets: readonly MonsterSnapshot[],
  style: StyleVariant,
  selectedEvals: readonly EvaluatedEngagement[],
  variant: "safe" | "manual",
  tierInfo: SlayerTaskTierInfo,
  manualReason?: string,
  profile: SupplyProfile = "optimized"
): Generator<CurrentMethod> {
  const naming = profileNaming(profile);
  const metricsFor = (foodPlan?: FoodPlan): CombatMetrics[] =>
    targets.map((target, index) => {
      const selected = selectedEvals[index]!;
      const engagement = foodPlan ? { ...selected, foodPlan } : selected;
      return computeMetrics(
        ctx,
        { kind: "monster", id: target.id, name: target.name },
        style,
        engagement,
        { onSlayerTask: true, slayerCategory: category }
      );
    });
  const primaryMetrics = metricsFor();
  const hasPositiveFood = selectedEvals.some((evaluation) => engagementFoodHp(evaluation) > SUPPLY_EPSILON);
  const bankPlan = ctx.bankFoodPlan;
  const useBankFood = Boolean(
    bankPlan &&
      hasPositiveFood &&
      selectedEvals.some(
        (evaluation) =>
          evaluation.foodPlan &&
          (evaluation.foodPlan.itemId !== bankPlan.itemId ||
            evaluation.foodPlan.heal !== bankPlan.heal)
      )
  );
  const bankMetrics = useBankFood && bankPlan ? metricsFor(bankPlan) : undefined;

  for (const extended of [false, true]) {
    if (extended && tierInfo.extensionCost === undefined) continue;
    const primary = buildSlayerTaskMethod(
      ctx,
      category,
      targets,
      style,
      primaryMetrics,
      variant,
      extended,
      tierInfo,
      manualReason,
      { ...naming, profile }
    );
    if (primary) yield primary;
    if (!bankMetrics || !bankPlan) continue;
    const bank = buildSlayerTaskMethod(
      ctx,
      category,
      targets,
      style,
      bankMetrics,
      variant,
      extended,
      tierInfo,
      manualReason,
      {
        idSuffix: `${naming.idSuffix ?? ""}:bank-food`,
        nameSuffix: `${naming.nameSuffix ?? ""}, bank food`,
        foodPlan: bankPlan,
        profile,
      }
    );
    if (bank) yield bank;
  }
}

interface SlayerTargetEvaluation {
  target: MonsterSnapshot;
  offensive?: EvaluatedEngagement;
  defensive?: EvaluatedEngagement;
}

function slayerEvaluationVectorSignature(
  ctx: CombatContext,
  style: StyleVariant,
  evaluations: readonly EvaluatedEngagement[]
): string {
  return evaluations
    .map((evaluation) => engagementModeledSupplySignature(ctx, style, evaluation))
    .join("||");
}

function* emitSlayerTaskProfile(
  ctx: CombatContext,
  category: SlayerCategorySnapshot,
  targets: readonly MonsterSnapshot[],
  style: StyleVariant,
  perTarget: readonly SlayerTargetEvaluation[],
  profile: SupplyProfile,
  tierInfo: SlayerTaskTierInfo,
  seenSignatures: { safe: Set<string>; manual: Set<string> }
): Generator<CurrentMethod> {
  const safeSelected: EvaluatedEngagement[] = [];
  const viableSelected: EvaluatedEngagement[] = [];
  let allSafe = true;
  let allViable = true;
  for (const entry of perTarget) {
    const choices = [entry.offensive, entry.defensive];
    const safe = selectBestEvaluation(
      choices,
      (evaluation) => evaluation.allIdleSafe && evaluation.allViable
    );
    if (safe) safeSelected.push(safe);
    else allSafe = false;
    const viable = selectBestEvaluation(choices, (evaluation) => evaluation.allViable);
    if (viable) viableSelected.push(viable);
    else allViable = false;
  }

  if (allSafe) {
    const signature = slayerEvaluationVectorSignature(ctx, style, safeSelected);
    if (profile === "optimized" || !seenSignatures.safe.has(signature)) {
      seenSignatures.safe.add(signature);
      yield* emitSlayerTaskVariants(
        ctx,
        category,
        targets,
        style,
        safeSelected,
        "safe",
        tierInfo,
        undefined,
        profile
      );
    }
  }

  const unsafeSelected = viableSelected.filter((evaluation) => !evaluation.allIdleSafe);
  if (!allViable || unsafeSelected.length === 0 || !ctx.config.allowManualBossClears) return;
  const manualReason = `Manual eating required for random Slayer targets: incoming max hit ${Math.ceil(
    Math.max(...unsafeSelected.map((evaluation) => evaluation.worstEnemyHitAfterDr))
  )} exceeds auto-eat threshold ${Math.floor(
    Math.min(...unsafeSelected.map((evaluation) => evaluation.minAutoEatThresholdHp))
  )}`;
  const signature = slayerEvaluationVectorSignature(ctx, style, viableSelected);
  if (profile !== "optimized" && seenSignatures.manual.has(signature)) return;
  seenSignatures.manual.add(signature);
  yield* emitSlayerTaskVariants(
    ctx,
    category,
    targets,
    style,
    viableSelected,
    "manual",
    tierInfo,
    manualReason,
    profile
  );
}

function* buildSlayerTaskTierMethods(
  ctx: CombatContext,
  category: SlayerCategorySnapshot,
  targets: readonly MonsterSnapshot[]
): Generator<CurrentMethod> {
  const tierInfo = slayerTaskTierInfo(category);
  if (!tierInfo) return;

  for (const style of STYLE_VARIANTS) {
    const optimizedPerTarget: SlayerTargetEvaluation[] = targets.map((target) => ({
      target,
      offensive: evaluateMonsterPreset(ctx, target, style, false, true, "optimized"),
      defensive: evaluateMonsterPreset(ctx, target, style, true, true, "optimized"),
    }));
    if (optimizedPerTarget.some((entry) => !entry.offensive && !entry.defensive)) continue;
    const seenSignatures = { safe: new Set<string>(), manual: new Set<string>() };
    yield* emitSlayerTaskProfile(
      ctx,
      category,
      targets,
      style,
      optimizedPerTarget,
      "optimized",
      tierInfo,
      seenSignatures
    );

    const optimizedEvaluations = optimizedPerTarget.flatMap((entry) =>
      [entry.offensive, entry.defensive].filter(
        (evaluation): evaluation is EvaluatedEngagement => evaluation !== undefined
      )
    );
    const needsBaseline =
      style.style === "magic" ||
      optimizedEvaluations.some(
        (evaluation) =>
          evaluation.loadout.prayers.length > 0 ||
          Boolean(evaluation.potionPlan) ||
          Boolean(evaluation.familiarPlan)
      );
    if (needsBaseline) {
      const baselinePerTarget: SlayerTargetEvaluation[] = targets.map((target) => ({
        target,
        offensive: evaluateMonsterPreset(ctx, target, style, false, true, "baseline"),
        defensive: evaluateMonsterPreset(ctx, target, style, true, true, "baseline"),
      }));
      if (!baselinePerTarget.some((entry) => !entry.offensive && !entry.defensive)) {
        yield* emitSlayerTaskProfile(
          ctx,
          category,
          targets,
          style,
          baselinePerTarget,
          "baseline",
          tierInfo,
          seenSignatures
        );
      }
    }

    if (ctx.basicPrayerPlan) {
      const basicPrayerPerTarget: SlayerTargetEvaluation[] = targets.map((target) => ({
        target,
        offensive: evaluateMonsterPreset(ctx, target, style, false, true, "basic-prayer"),
        defensive: evaluateMonsterPreset(ctx, target, style, true, true, "basic-prayer"),
      }));
      if (!basicPrayerPerTarget.some((entry) => !entry.offensive && !entry.defensive)) {
        yield* emitSlayerTaskProfile(
          ctx,
          category,
          targets,
          style,
          basicPrayerPerTarget,
          "basic-prayer",
          tierInfo,
          seenSignatures
        );
      }
    }
  }
}

function* buildSlayerTaskMethods(ctx: CombatContext): Generator<CurrentMethod> {
  const slayerSkill = ctx.snapshot.skills["melvorD:Slayer"];
  if (!slayerSkill?.unlocked) return;
  const slayerLevel = slayerSkill.level ?? 1;
  const categories = [...(ctx.snapshot.combatCatalog?.slayerCategories ?? [])]
    .filter(
      (category) =>
        !category.filterUnavailable &&
        category.levelReq <= slayerLevel &&
        category.monsterIds.length > 0
    )
    .sort((a, b) => a.levelReq - b.levelReq || a.id.localeCompare(b.id));

  for (const category of categories) {
    const targets = eligibleSlayerTaskTargets(ctx, category);
    if (targets.length === 0) continue;
    yield* buildSlayerTaskTierMethods(ctx, category, targets);
  }
}

/**
 * Enumerates current-save combat activities for owned equipment and consumable supplies.
 *
 * Each candidate's `sourceKind` and `sourceId` correspond directly to entries in `pets` and
 * item `sources`, so callers can attribute pet rolls, drops and replacements to the same fight.
 * Safe and viable manual (not idle-safe) setups are emitted as separate variants.
 */
export function* currentCombatMethods(
  snapshot: CompletionSnapshot,
  config: EstimatorConfig,
  mods: SimModifiers = emptySimModifiers()
): Generator<CurrentMethod> {
  const ctx = prepareContext(snapshot, config, mods);

  const monsters = Object.values(snapshot.monsters)
    .filter(
      (monster) =>
        isBaseId(monster.id) &&
        !monster.dungeonId &&
        !monster.strongholdId &&
        monsterAccessible(ctx, monster)
    )
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const monster of monsters) {
    const source: EngagementSource = { kind: "monster", id: monster.id, name: monster.name };
    for (const style of STYLE_VARIANTS) {
      yield* buildSourceStyleMethods(ctx, source, style);
    }
  }

  const dungeons = Object.keys(snapshot.dungeons)
    .filter((dungeonId) => isBaseId(dungeonId) && dungeonAccessible(ctx, dungeonId))
    .sort((a, b) => a.localeCompare(b));

  for (const dungeonId of dungeons) {
    const dungeon = snapshot.dungeons[dungeonId]!;
    const waves = dungeonWaves(snapshot, dungeonId);
    if (!waves || waves.length === 0) continue;
    if (waves.some((wave) => wave.slayerLevelReq > (snapshot.skills["melvorD:Slayer"]?.level ?? 1))) {
      continue;
    }
    const source: EngagementSource = { kind: "dungeon", id: dungeonId, name: dungeon.name };
    for (const style of STYLE_VARIANTS) {
      yield* buildSourceStyleMethods(ctx, source, style, waves);
    }
  }

  const strongholds = Object.values(snapshot.strongholds ?? {})
    .filter((stronghold) => strongholdAccessible(ctx, stronghold))
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const stronghold of strongholds) {
    const source: EngagementSource = {
      kind: "stronghold",
      id: stronghold.id,
      name: stronghold.name,
    };
    for (const style of STYLE_VARIANTS) {
      yield* buildSourceStyleMethods(ctx, source, style);
    }
  }

  yield* buildSlayerTaskMethods(ctx);
}
