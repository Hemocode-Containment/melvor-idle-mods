/**
 * One-time static catalog capture for the Cape of Completion web app.
 *
 * The frozen Melvor Idle v1.3.1 catalog keeps Base Game completion registries
 * (`melvorD` / `melvorF`) separate from expansion evidence. It contains no mod
 * data or character state.
 * Live game-object references (`*Ref`) are stripped: they are only identity
 * handles for capture calls, and `buildSnapshotFromSave` re-binds them to the
 * catalog entries when it reconstructs the Game-like adapter.
 *
 * Regenerate it by building the browser-runnable IIFE and pasting it into the
 * console on a logged-in Melvor Idle page:
 *   1. `npm run -w @melvor-idle-mods/web build:catalog-capture`
 *   2. Paste `packages/web/dist-catalog-capture/catalog-capture.js` into DevTools.
 *   3. Run `CapeCatalogCapture.captureCapeCatalog()` to download `catalog.json`.
 *   4. Gzip and base64-encode it as `packages/web/static/catalog.json.gz.b64`.
 *
 * The `data` payload is `buildStaticBaseCatalog(game)` — the exact read surface
 * `captureCompletionSnapshot` uses, so the catalog cannot drift from capture logic.
 * `skillTemplates` and `petModifiers` are the extra static descriptors needed to
 * rebuild a Game-like object from a decoded save (skill action definitions, mastery
 * pool bonuses, pet stat modifiers). If a field the snapshot needs is missing,
 * extend the capture payload and bump `format` (`cape-catalog-v2` -> v3) rather than
 * guessing values.
 */
import {
  buildStaticBaseCatalog,
  captureCompletionSnapshot,
  type CompletionSnapshot,
  type ModEffectSpec,
  type StaticBaseCatalog,
} from "@melvor-idle-mods/estimator-core";

// Melvor declares `let game` at classic-script top level: it is a global lexical
// binding reachable as bare `game`, NOT a `globalThis.game` / `window.game` property.
// Bare lookup also resolves a `globalThis.game` property when one exists.
declare const game: unknown;
declare const inCharacterSelection: boolean;
declare const characterSelected: boolean;

type LiveRecord = Record<string, unknown>;

function asRecord(value: unknown): LiveRecord | undefined {
  return value && typeof value === "object" ? (value as LiveRecord) : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function getPathId(value: unknown): string | undefined {
  const rec = asRecord(value);
  return rec && typeof rec.id === "string" ? rec.id : undefined;
}

function readNum(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function mapModEffects(rawMods: unknown): ModEffectSpec[] {
  const out: ModEffectSpec[] = [];
  for (const raw of asArray(rawMods)) {
    const e = asRecord(raw);
    if (!e) continue;
    const modifier = asRecord(e.modifier);
    const modifierId = (modifier && typeof modifier.id === "string" ? modifier.id : undefined) ??
      (typeof e.id === "string" ? e.id : undefined);
    const value = readNum(e.value);
    if (!modifierId || value === undefined) continue;
    const skill = asRecord(e.skill);
    const currency = asRecord(e.currency);
    const category = asRecord(e.category);
    const action = asRecord(e.action);
    const item = asRecord(e.item);
    const damageType = asRecord(e.damageType);
    const realm = asRecord(e.realm);
    const subcategory = asRecord(e.subcategory);
    const effectGroup = asRecord(e.effectGroup);
    out.push({
      modifierId,
      value,
      ...(skill && typeof skill.id === "string" ? { skillId: skill.id } : {}),
      ...(currency && typeof currency.id === "string" ? { currencyId: currency.id } : {}),
      ...(category && typeof category.id === "string" ? { categoryId: category.id } : {}),
      ...(action && typeof action.id === "string" ? { actionId: action.id } : {}),
      ...(item && typeof item.id === "string" ? { itemId: item.id } : {}),
      ...(damageType && typeof damageType.id === "string" ? { damageTypeId: damageType.id } : {}),
      ...(realm && typeof realm.id === "string" ? { realmId: realm.id } : {}),
      ...(subcategory && typeof subcategory.id === "string" ? { subcategoryId: subcategory.id } : {}),
      ...(effectGroup && typeof effectGroup.id === "string" ? { effectGroupId: effectGroup.id } : {}),
    });
  }
  return out;
}

export interface SkillActionAlternativeCostStatic {
  itemCosts: Array<{ itemId: string; quantity: number }>;
  quantityMultiplier: number;
}

export interface SkillActionStaticTemplate {
  id: string;
  name: string;
  level: number;
  baseIntervalMs?: number;
  baseQuantity: number;
  baseXp: number;
  productId?: string;
  healsFor?: number;
  perfectProductId?: string;
  primaryItemId?: string;
  logItemId?: string;
  seedItemId?: string;
  seedCostQty?: number;
  itemCosts: Array<{ itemId: string; quantity: number }>;
  alternativeCosts?: SkillActionAlternativeCostStatic[];
  nonShardOptions?: Array<{ itemId: string; quantity: number }>;
  currencyCosts?: Array<{ currencyId: string; quantity: number }>;
  potionIds: string[];
  currencyDrops: Array<{ currencyId: string; quantity: number }>;
  categoryId?: string;
  perception?: number;
  baseRespawnIntervalMs?: number;
  givesGems?: boolean;
  hasMastery?: boolean;
  tier?: number;
  bonfireXpBonusPct?: number;
  thievingLootTable?: {
    totalWeight: number;
    drops: Array<{
      itemSellsForGp: number;
      weight: number;
      minQuantity: number;
      maxQuantity: number;
    }>;
  };
}

export interface RareDropStatic {
  itemId: string;
  chanceType?: string;
  chance?: number;
  baseChance?: number;
  scalingFactor?: number;
  maxChance?: number;
}

export interface MasteryLevelBonusStatic {
  level: number;
  levelScalingSlope?: number;
  levelScalingMax?: number;
  autoScopeToAction: boolean;
  modifiers: ModEffectSpec[];
}

export interface SkillStaticTemplate {
  id: string;
  name: string;
  isCombat: boolean;
  hasMastery: boolean;
  baseIntervalMs?: number;
  baseStunIntervalMs?: number;
  itemChance?: number;
  masteryModifiedIntervalMs?: number;
  baseMasteryPoolCap?: number;
  realmTotalMasteryActions?: number;
  totalMasteryActionsByNamespace: Record<string, number>;
  rareDrops: RareDropStatic[];
  realmActionLevels: number[];
  poolBonuses: Array<{ percent: number; modifiers: ModEffectSpec[] }>;
  masteryLevelBonuses: MasteryLevelBonusStatic[];
  categories?: Array<{ id: string; upgradeRequired: boolean; shopUpgradeIds: string[] }>;
  actions: SkillActionStaticTemplate[];
}

export interface AstrologyModSlotStatic {
  maxCount: number;
  costs: number[];
  unlockMasteryLevel: number;
  description?: string;
  modifiers: ModEffectSpec[];
}

export interface AstrologyConstellationStatic {
  id: string;
  name: string;
  level: number;
  skillIds: string[];
  standardModifiers: AstrologyModSlotStatic[];
  uniqueModifiers: AstrologyModSlotStatic[];
}

export interface SummoningMarkStatic {
  id: string;
  tier: number;
  level: number;
  skillIds: string[];
  productItemId?: string;
}

export interface GamemodeStatic {
  id: string;
  name: string;
  isPermaDeath: boolean;
  combatTriangleType?: string;
}

export interface CombatTriangleStatic {
  damageModifier?: Record<string, Record<string, number>>;
  reductionModifier?: Record<string, Record<string, number>>;
}

export interface CartographyPoiStatic {
  id: string;
  name: string;
  mapId?: string;
  q?: number;
  r?: number;
  modifiers: ModEffectSpec[];
}

export interface AttackStyleStatic {
  id: string;
  name: string;
  attackType?: string;
  modifiers: ModEffectSpec[];
}

export interface ItemConditionStatic {
  conditionType?: string;
  operator?: string;
  value?: number;
  itemId?: string;
  /** Damage type a `DamageType` condition requires. */
  damageTypeId?: string;
  /** Attack style an `AttackType` condition requires; absent when it also depends on the target's. */
  attackType?: string;
  /** Sub-conditions of an `Every` condition. */
  all?: ItemConditionStatic[];
}

export interface ItemConditionalStatic extends ItemConditionStatic {
  modifiers: ModEffectSpec[];
}

export interface ItemModifierStatic {
  name?: string;
  modifiers: ModEffectSpec[];
  statModifiers: ModEffectSpec[];
  conditionalModifiers?: ItemConditionalStatic[];
}

export interface FishingAreaStatic {
  id: string;
  fishChance: number;
  specialChance: number;
  junkChance: number;
  fishIds?: string[];
  isSecret?: boolean;
  requiredItemId?: string;
}

export interface WoodcuttingRandomProductStatic {
  itemId: string;
  chance: number;
  quantity: number;
  minChance: number;
}

export interface TownshipBuildingProvidesStatic {
  population: number;
  education: number;
  happiness: number;
  storage: number;
  worship: number;
  fortification: number;
  soulStorage: number;
}

export interface TownshipBuildingStatic {
  id: string;
  name?: string;
  maxUpgrades: number;
  upgradeChainIds: string[];
  provides: Record<string, TownshipBuildingProvidesStatic>;
}

export interface ItemEquipmentStatic {
  attackType?: string;
  is2H?: boolean;
  occupiesSlots?: string[];
  stats: Array<{ key: string; value: number; damageTypeId?: string }>;
}

export interface SerializableStaticCatalog {
  items: StaticBaseCatalog["items"];
  monsters: StaticBaseCatalog["monsters"];
  dungeons: StaticBaseCatalog["dungeons"];
  strongholds: StaticBaseCatalog["strongholds"];
  pets: StaticBaseCatalog["pets"];
  combatCatalog: StaticBaseCatalog["combatCatalog"];
  skillCatalog: StaticBaseCatalog["skillCatalog"];
  agilityObstacles: StaticBaseCatalog["agilityObstacles"];
  agilityPillars: StaticBaseCatalog["agilityPillars"];
  potionCatalog: StaticBaseCatalog["potionCatalog"];
  synergyCatalog: StaticBaseCatalog["synergyCatalog"];
  shopCatalog: StaticBaseCatalog["shopCatalog"];
  farmingCatalog: StaticBaseCatalog["farmingCatalog"];
  townshipStatic: StaticBaseCatalog["townshipStatic"];
}

type LiveRefKey = "itemRef" | "monsterRef" | "dungeonRef" | "petRef" | "obsRef" | "pillarRef" | "taskRef";
const LIVE_REF_KEYS: Record<LiveRefKey, true> = {
  itemRef: true,
  monsterRef: true,
  dungeonRef: true,
  petRef: true,
  obsRef: true,
  pillarRef: true,
  taskRef: true,
};
function isLiveRefKey(key: string): key is LiveRefKey {
  return Object.hasOwn(LIVE_REF_KEYS, key);
}

/** Static expansion evidence is kept out of the completion registries.
 * None of these descriptors alone establishes an acquisition rate or eligibility. */
export interface ExpansionCatalogV1 {
  format: "cape-expansion-v1";
  actions: Array<{
    skillId: string;
    action: SkillActionStaticTemplate;
    pricingComplete: false;
  }>;
  digsites: Array<{
    id: string;
    name?: string;
    level?: number;
    poiId?: string;
    baseXp?: number;
    artefacts: Record<string, { totalWeight?: number; drops: Array<{ itemId: string; weight: number; minQty?: number; maxQty?: number }> }>;
    mapCreationCost?: { gp?: number; currencies?: Array<{ id: string; quantity: number }>; items: Array<{ itemId: string; quantity: number }> };
    mapUpgradeCost?: Array<{ gp?: number; currencies?: Array<{ id: string; quantity: number }>; items: Array<{ itemId: string; quantity: number }> }>;
    pricingComplete: false;
  }>;
  archaeologyTools?: Array<{
    id: string;
    name?: string;
    artefactType?: string;
    level?: number;
    upgradeChainId?: string;
  }>;
  museumRewards?: Array<{
    id: string;
    museumCount: number;
    pets?: string[];
    currencies?: Array<{ id: string; quantity: number }>;
    items?: Array<{ itemId: string; quantity: number }>;
    modifiers: ModEffectSpec[];
  }>;
  cartography?: {
    paperRecipes: Array<{
      id: string;
      productId?: string;
      baseQuantity?: number;
      baseExperience?: number;
      level?: number;
      costs: { gp?: number; currencies?: Array<{ id: string; quantity: number }>; items: Array<{ itemId: string; quantity: number }> };
    }>;
    refinementSlotCosts: Array<{ gp?: number; currencies?: Array<{ id: string; quantity: number }>; items: Array<{ itemId: string; quantity: number }> }>;
  };
  consumables?: Array<{
    id: string;
    name?: string;
    itemType?: string;
    sellsForGp?: number;
    uses?: number;
    charges?: number;
    consumesOn?: string[];
    modifiers: ModEffectSpec[];
  }>;
  itemUpgrades?: Array<{
    fromItemId: string;
    toItemId: string;
    upgradedQuantity: number;
    itemCosts: Array<{ itemId: string; quantity: number }>;
    currencyCosts: Array<{ id: string; quantity: number }>;
  }>;
  shopPurchases?: Array<{
    id: string;
    name?: string;
    categoryId?: string;
    defaultBuyLimit?: number;
    items: Array<{ itemId: string; quantity: number }>;
    itemCharges?: { itemId: string; quantity: number };
    currencies: Array<{ currencyId: string; type: string; cost?: number; initial?: number; scaling?: number }>;
    itemCosts: Array<{ itemId: string; quantity: number }>;
    purchaseRequirements: string[];
  }>;
  encounters: Array<{
    id: string;
    name?: string;
    barrierPercent?: number;
    damageType?: string;
    levels?: Record<string, number>;
    equipmentStats?: Array<{ key: string; value: number; damageTypeId?: string }>;
    passives?: Array<{ id: string; description?: string }>;
    specialAttacks?: Array<{ id: string; chance: number }>;
    lootChance?: number;
    lootTable?: Array<{ itemId: string; weight: number; minQty?: number; maxQty?: number }>;
    pricingComplete: false;
  }>;
}

export interface CapeCatalogV2 {
  format: "cape-catalog-v2";
  /** Older artifacts omit this. The shipped subset does not establish acquisition costs. */
  expansion?: ExpansionCatalogV1;
  gameVersion: "v1.3.1";
  generatedAt: string;
  namespaces: ["melvorD", "melvorF"];
  data: SerializableStaticCatalog;
  skillTemplates: SkillStaticTemplate[];
  petModifiers: Record<string, ModEffectSpec[]>;
  itemStatModifiers: Record<string, ModEffectSpec[]>;
  prayerModifiers: Record<string, ModEffectSpec[]>;
  astrologyTemplates: AstrologyConstellationStatic[];
  summoningTemplates: SummoningMarkStatic[];
  // Expansion familiars can affect a base-game fight without counting toward completion.
  activeOnlySummoning?: {
    marks: Array<Pick<SummoningMarkStatic, "id" | "tier" | "productItemId">>;
    modifiers: Record<string, ModEffectSpec[]>;
  };
  gamemodes: GamemodeStatic[];
  normalCombatTriangleSet: Record<string, CombatTriangleStatic>;
  normalResistanceCapPct: number;
  cartographyPois: Record<string, CartographyPoiStatic>;
  allItemModifiers: Record<string, ItemModifierStatic>;
  allItemEquipment: Record<string, ItemEquipmentStatic>;
  allAgilityObstacleModifiers: Record<string, ModEffectSpec[]>;
  allAgilityPillarModifiers: Record<string, ModEffectSpec[]>;
  astrologyBaseRandomItemChances: Record<string, number>;
  cookingBaseSuccessChance: number;
  attackStyles: AttackStyleStatic[];
  allAgilityObstacleOrder: string[];
  synergyOrder: string[];
  fishingAreas: FishingAreaStatic[];
  woodcuttingRandomProducts: WoodcuttingRandomProductStatic[];
  townshipBuildings: TownshipBuildingStatic[];
  townshipGpPerCitizen: number;
  townshipBaseTaxRate: number;
  townshipChanceForPet: number;
  townshipSeasons: Record<string, ModEffectSpec[]>;
}

function readMasteryModifiedIntervalMs(skill: unknown): number | undefined {
  let desc: PropertyDescriptor | undefined;
  for (let owner: unknown = skill; owner && !desc; owner = Object.getPrototypeOf(owner)) {
    desc = Object.getOwnPropertyDescriptor(owner, "masteryModifiedInterval");
  }
  if (!desc) return undefined;
  if (typeof desc.get !== "function") {
    return readNum(desc.value);
  }
  let touchedActiveRecipe = false;
  const probe = Object.create(Object.getPrototypeOf(skill)) as LiveRecord;
  for (const key of ["activeRecipe", "activeAction"]) {
    Object.defineProperty(probe, key, {
      configurable: true,
      get() {
        touchedActiveRecipe = true;
        return undefined;
      },
    });
  }
  try {
    const value = desc.get.call(probe) as unknown;
    return touchedActiveRecipe ? undefined : readNum(value);
  } catch {
    return undefined;
  }
}

/** Reads each undiscounted alternative from neutral game state, never from an active character. */
function captureNonShardOptions(
  action: LiveRecord,
  neutralSummoning: LiveRecord | undefined
): SkillActionStaticTemplate["nonShardOptions"] {
  const items = action.nonShardItemCosts;
  if (!Array.isArray(items)) return undefined;
  if (items.length === 0) return [];
  const getCosts = neutralSummoning?.getAltRecipeCosts;
  if (typeof getCosts !== "function") return undefined;

  const options: NonNullable<SkillActionStaticTemplate["nonShardOptions"]> = [];
  try {
    for (const item of items) {
      const itemId = getPathId(item);
      if (itemId === undefined) return undefined;
      const costs = asRecord(getCosts.call(neutralSummoning, action, item));
      if (typeof costs?.getItemQuantityArray !== "function") return undefined;
      const matched = asArray(costs.getItemQuantityArray()).map(asRecord).find((cost) => getPathId(cost?.item) === itemId);
      const quantity = readNum(matched?.quantity);
      if (quantity === undefined || quantity <= 0) return undefined;
      options.push({ itemId, quantity });
    }
  } catch {
    return undefined;
  }
  return options;
}

/** Maps base-game selectable recipe alternatives, preserving costs and output multipliers together. */
function captureAlternativeCosts(
  raw: unknown
): SkillActionStaticTemplate["alternativeCosts"] {
  if (!Array.isArray(raw)) return undefined;
  const options: NonNullable<SkillActionStaticTemplate["alternativeCosts"]> = [];
  for (const rawAlt of raw) {
    const alt = asRecord(rawAlt);
    if (!alt || !Array.isArray(alt.itemCosts)) return undefined;
    const itemCosts: Array<{ itemId: string; quantity: number }> = [];
    let baseOnly = true;
    for (const rawCost of alt.itemCosts) {
      const cost = asRecord(rawCost);
      const itemId = getPathId(cost?.item) ??
        (typeof cost?.itemId === "string" ? cost.itemId : undefined);
      const quantity = readNum(cost?.quantity);
      if (!itemId || quantity === undefined || quantity <= 0) return undefined;
      if (!itemId.startsWith("melvorD:") && !itemId.startsWith("melvorF:")) baseOnly = false;
      itemCosts.push({ itemId, quantity });
    }
    const quantityMultiplier = readNum(alt.quantityMultiplier);
    if (!(quantityMultiplier && quantityMultiplier > 0)) return undefined;
    if (baseOnly && itemCosts.length > 0) {
      options.push({ itemCosts, quantityMultiplier });
    }
  }
  return options.length > 0 ? options : undefined;
}

/** Maps one static action while preserving neutral recipe and Summoning input alternatives. */
export function mapSkillAction(
  rawAction: unknown,
  skillId: string,
  neutralSummoning: LiveRecord | undefined,
  scope: "base" | "expansion" = "base"
): SkillActionStaticTemplate | undefined {
  const a = asRecord(rawAction);
  if (!a || typeof a.id !== "string") return undefined;
  if (scope === "expansion") {
    if (!isExpansionId(a.id)) return undefined;
  } else if (isExpansionId(a.id) || (a.namespace !== undefined && a.namespace !== "melvorD" && a.namespace !== "melvorF")) {
    return undefined;
  }

  const product = asRecord(a.product);
  const perfectItem = asRecord(a.perfectItem);
  const primaryItem = asRecord(a.primaryItem);
  const seedCost = asRecord(a.seedCost);
  const log = asRecord(a.log);
  const category = asRecord(a.category);
  const itemCosts = asArray(a.itemCosts).flatMap((raw) => {
    const cost = asRecord(raw);
    const itemId = getPathId(cost?.item);
    const quantity = readNum(cost?.quantity);
    return itemId ? [{ itemId, quantity: Math.max(1, quantity ?? 1) }] : [];
  });
  const isSummoning = skillId === "melvorD:Summoning";
  const nonShardOptions = isSummoning ? captureNonShardOptions(a, neutralSummoning) : undefined;
  const alternativeCosts = captureAlternativeCosts(a.alternativeCosts);
  const currencyCosts = isSummoning && Array.isArray(a.currencyCosts)
    ? a.currencyCosts.flatMap((raw) => {
      const cost = asRecord(raw);
      const currencyId = getPathId(cost?.currency);
      const quantity = readNum(cost?.quantity);
      return currencyId && quantity !== undefined && quantity > 0 ? [{ currencyId, quantity }] : [];
    })
    : undefined;
  const potionIds = asArray(a.potions).flatMap((p) => {
    const id = getPathId(p);
    return id ? [id] : [];
  });
  const currencyDrops = asArray(a.currencyDrops).flatMap((raw) => {
    const drop = asRecord(raw);
    const currencyId = getPathId(drop?.currency);
    const quantity = readNum(drop?.quantity);
    return currencyId ? [{ currencyId, quantity: quantity ?? 0 }] : [];
  });

  let thievingLootTable: SkillActionStaticTemplate["thievingLootTable"];
  if (skillId === "melvorD:Thieving") {
    const loot = asRecord(a.lootTable);
    if (loot) {
      thievingLootTable = {
        totalWeight: readNum(loot.totalWeight) ?? 0,
        drops: asArray(loot.drops).flatMap((raw) => {
          const d = asRecord(raw);
          if (!d) return [];
          const item = asRecord(d.item);
          const sellsFor = asRecord(item?.sellsFor);
          return [{
            itemSellsForGp: readNum(sellsFor?.quantity) ?? 0,
            weight: readNum(d.weight) ?? 0,
            minQuantity: readNum(d.minQuantity) ?? 1,
            maxQuantity: readNum(d.maxQuantity) ?? 1,
          }];
        }),
      };
    }
  }

  const baseMin = readNum(a.baseMinInterval);
  const baseMax = readNum(a.baseMaxInterval);
  const baseIntervalMs =
    baseMin && baseMax ? (baseMin + baseMax) / 2 : readNum(a.baseInterval);

  return {
    id: a.id,
    name: typeof a.name === "string" ? a.name : a.id,
    level: Math.max(1, readNum(a.level) ?? 1),
    ...(baseIntervalMs !== undefined ? { baseIntervalMs } : {}),
    baseQuantity: Math.max(1, readNum(a.baseQuantity) ?? 1),
    baseXp: Math.max(0, readNum(a.baseExperience) ?? 0),
    ...(product && typeof product.id === "string" ? { productId: product.id } : {}),
    ...(product && readNum(product.healsFor) !== undefined ? { healsFor: readNum(product.healsFor) } : {}),
    ...(perfectItem && typeof perfectItem.id === "string" ? { perfectProductId: perfectItem.id } : {}),
    ...(primaryItem && typeof primaryItem.id === "string" ? { primaryItemId: primaryItem.id } : {}),
    ...(log && typeof log.id === "string" ? { logItemId: log.id } : {}),
    ...(seedCost && getPathId(seedCost.item) ? { seedItemId: getPathId(seedCost.item), seedCostQty: Math.max(1, readNum(seedCost.quantity) ?? 1) } : {}),
    itemCosts,
    ...(alternativeCosts !== undefined ? { alternativeCosts } : {}),
    ...(nonShardOptions !== undefined ? { nonShardOptions } : {}),
    ...(currencyCosts !== undefined ? { currencyCosts } : {}),
    potionIds,
    currencyDrops,
    ...(category && typeof category.id === "string" ? { categoryId: category.id } : {}),
    ...(readNum(a.perception) !== undefined ? { perception: readNum(a.perception) } : {}),
    ...(readNum(a.baseRespawnInterval) !== undefined ? { baseRespawnIntervalMs: readNum(a.baseRespawnInterval) } : {}),
    ...(typeof a.giveGems === "boolean" ? { givesGems: a.giveGems } : {}),
    ...(typeof a.hasMastery === "boolean" ? { hasMastery: a.hasMastery } : {}),
    ...(readNum(a.tier) !== undefined ? { tier: readNum(a.tier) } : {}),
    ...(readNum(a.bonfireXPBonus) !== undefined ? { bonfireXpBonusPct: readNum(a.bonfireXPBonus) } : {}),
    ...(thievingLootTable ? { thievingLootTable } : {}),
  };
}

/** Builds static skill templates, keeping neutral recipe alternatives out of character-state paths. */
function buildSkillTemplates(liveGame: LiveRecord, neutralSummoning: LiveRecord | undefined): SkillStaticTemplate[] {
  const skills = asRecord(liveGame.skills)?.allObjects;
  const defaultRealm = liveGame.defaultRealm;
  const cookingCategories = asArray(asRecord(asRecord(liveGame.cooking)?.categories)?.allObjects).flatMap((raw) => {
    const c = asRecord(raw);
    if (!c || typeof c.id !== "string") return [];
    if (c.namespace !== undefined && c.namespace !== "melvorD" && c.namespace !== "melvorF") return [];
    return [{
      id: c.id,
      upgradeRequired: Boolean(c.upgradeRequired),
      shopUpgradeIds: asArray(c.shopUpgrades).flatMap((u) => (typeof getPathId(u) === "string" ? [getPathId(u)!] : [])),
    }];
  });

  return asArray(skills).flatMap((rawSkill) => {
    const s = asRecord(rawSkill);
    if (!s || typeof s.id !== "string") return [];
    if (s.namespace !== undefined && s.namespace !== "melvorD" && s.namespace !== "melvorF") return [];
    if (typeof s.namespace !== "string") return [];

    const rawActions = asArray(asRecord(s.actions)?.allObjects);
    const actions = rawActions.flatMap((a) => {
      const mapped = mapSkillAction(a, s.id as string, neutralSummoning);
      return mapped ? [mapped] : [];
    });
    const poolBonusesRaw = (() => {
      const fn = s.getMasteryPoolBonusesInRealm;
      if (typeof fn !== "function") return [];
      try {
        return asArray(fn.call(s, defaultRealm));
      } catch {
        return [];
      }
    })();
    const poolBonuses = poolBonusesRaw.flatMap((raw) => {
      const b = asRecord(raw);
      if (!b) return [];
      return [{
        percent: readNum(b.percent) ?? 0,
        modifiers: mapModEffects(b.modifiers),
      }];
    });
    const masteryModifiedIntervalMs = readMasteryModifiedIntervalMs(rawSkill);
    const baseIntervalMs = readNum(s.baseInterval);
    const baseStunIntervalMs = readNum(s.baseStunInterval);
    const itemChance = readNum(s.itemChance);
    const hasCategories = s.id === "melvorD:Cooking" && cookingCategories.length > 0;
    const defaultRealmId = getPathId(defaultRealm);
    const realmActionLevels = rawActions
      .filter((a) => {
        const actionRealmId = getPathId(asRecord(a)?.realm);
        return actionRealmId === undefined || defaultRealmId === undefined || actionRealmId === defaultRealmId;
      })
      .map((a) => readNum(asRecord(a)?.level) ?? 1)
      .filter((lvl) => lvl >= 1);
    const baseMasteryPoolCap =
      typeof s.getBaseMasteryPoolCap === "function"
        ? readNum(s.getBaseMasteryPoolCap.call(s, defaultRealm))
        : undefined;
    const realmTotalMasteryActions =
      typeof s.getTrueTotalMasteryActionsInRealm === "function"
        ? readNum(s.getTrueTotalMasteryActionsInRealm.call(s, defaultRealm))
        : undefined;
    const rareDrops: RareDropStatic[] = asArray(s.rareDrops).flatMap((rawDrop) => {
      const drop = asRecord(rawDrop);
      if (!drop) return [];
      const targetId = getPathId(drop.altItem) ?? getPathId(drop.item);
      if (!targetId) return [];
      const chance = asRecord(drop.chance);
      const chanceType = typeof chance?.type === "string" ? chance.type : undefined;
      const fixed = readNum(chance?.chance);
      const baseChance = readNum(chance?.baseChance);
      const scalingFactor = readNum(chance?.scalingFactor);
      const maxChance = readNum(chance?.maxChance);
      return [{
        itemId: targetId,
        ...(chanceType ? { chanceType } : {}),
        ...(fixed !== undefined ? { chance: fixed } : {}),
        ...(baseChance !== undefined ? { baseChance } : {}),
        ...(scalingFactor !== undefined ? { scalingFactor } : {}),
        ...(maxChance !== undefined ? { maxChance } : {}),
      }];
    });
    const totalMasteryActionsByNamespace: Record<string, number> = {};
    const totalMasteryActionsMap = s.totalMasteryActions;
    const forEachTotal = asRecord(totalMasteryActionsMap)?.forEach;
    if (typeof forEachTotal === "function") {
      forEachTotal.call(totalMasteryActionsMap, (count: unknown, namespace: unknown) => {
        const ns = typeof namespace === "string" ? namespace : getPathId(namespace);
        const value = readNum(count);
        if (ns && value !== undefined) totalMasteryActionsByNamespace[ns] = value;
      });
    }

    return [{
      id: s.id,
      name: typeof s.name === "string" ? s.name : s.id,
      isCombat: Boolean(s.isCombat),
      hasMastery: Boolean(s.hasMastery),
      ...(baseIntervalMs !== undefined ? { baseIntervalMs } : {}),
      ...(baseStunIntervalMs !== undefined ? { baseStunIntervalMs } : {}),
      ...(itemChance !== undefined ? { itemChance } : {}),
      ...(masteryModifiedIntervalMs !== undefined ? { masteryModifiedIntervalMs } : {}),
      ...(baseMasteryPoolCap !== undefined ? { baseMasteryPoolCap } : {}),
      ...(realmTotalMasteryActions !== undefined ? { realmTotalMasteryActions } : {}),
      totalMasteryActionsByNamespace,
      rareDrops,
      realmActionLevels,
      poolBonuses,
      masteryLevelBonuses: asArray(s.masteryLevelBonuses).map((rawBonus) => {
        const b = asRecord(rawBonus) ?? {};
        const slope = readNum(b.levelScalingSlope);
        const max = readNum(b.levelScalingMax);
        return {
          level: readNum(b.level) ?? 1,
          ...(slope !== undefined ? { levelScalingSlope: slope } : {}),
          ...(max !== undefined ? { levelScalingMax: max } : {}),
          autoScopeToAction: b.autoScopeToAction !== false,
          modifiers: mapModEffects(b.modifiers),
        };
      }),
      ...(hasCategories ? { categories: cookingCategories } : {}),
      actions,
    }];
  });
}

function buildPetModifiers(liveGame: LiveRecord): Record<string, ModEffectSpec[]> {
  const pets = asArray(asRecord(liveGame.pets)?.allObjects);
  const out: Record<string, ModEffectSpec[]> = {};
  for (const raw of pets) {
    const p = asRecord(raw);
    if (!p || typeof p.id !== "string") continue;
    const stats = asRecord(p.stats);
    const mods = mapModEffects(stats?.modifiers);
    if (mods.length > 0) out[p.id] = mods;
  }
  return out;
}

function buildAllItemEquipment(liveGame: LiveRecord): Record<string, ItemEquipmentStatic> {
  const out: Record<string, ItemEquipmentStatic> = {};
  for (const raw of asArray(asRecord(liveGame.items)?.allObjects)) {
    const item = asRecord(raw);
    if (!item || typeof item.id !== "string") continue;
    const stats = asArray(item.equipmentStats).flatMap((rawStat) => {
      const stat = asRecord(rawStat);
      const key = stat?.key;
      const value = readNum(stat?.value);
      if (typeof key !== "string" || value === undefined) return [];
      const damageType = asRecord(stat?.damageType);
      return [{
        key,
        value,
        ...(damageType && typeof damageType.id === "string" ? { damageTypeId: damageType.id } : {}),
      }];
    });
    const attackType = typeof item.attackType === "string" ? item.attackType : undefined;
    const is2H = typeof item.is2H === "boolean" ? item.is2H : undefined;
    const occupiesSlots = asArray(item.occupiesSlots).flatMap((slot) => {
      const id = getPathId(slot);
      return id ? [id] : [];
    });
    if (stats.length === 0 && !attackType && is2H === undefined && occupiesSlots.length === 0) continue;
    out[item.id] = {
      ...(attackType ? { attackType } : {}),
      ...(is2H !== undefined ? { is2H } : {}),
      ...(occupiesSlots.length > 0 ? { occupiesSlots } : {}),
      stats,
    };
  }
  return out;
}

function buildAstrologyBaseRandomItemChances(liveGame: LiveRecord): Record<string, number> {
  const out: Record<string, number> = {};
  const rawMap = asRecord(liveGame.astrology)?.baseRandomItemChances;
  if (rawMap instanceof Map) {
    for (const [rawItem, rawChance] of rawMap.entries()) {
      const itemId = getPathId(rawItem);
      const chance = readNum(rawChance);
      if (itemId && chance !== undefined) out[itemId] = chance;
    }
  }
  return out;
}

function serializeCondition(raw: unknown): ItemConditionStatic {
  const condition = asRecord(raw);
  const type = typeof condition?.type === "string" ? condition.type : undefined;
  const operator =
    typeof condition?._operator === "string"
      ? condition._operator
      : typeof condition?.operator === "string"
        ? condition.operator
        : undefined;
  const value = readNum(condition?._rhValue ?? condition?.value);
  const itemId = getPathId(condition?.item);
  // An inverted condition records no requirement, so it is never treated as met.
  const inverted = condition?._inverted === true;
  const damageTypeId = inverted ? undefined : getPathId(condition?._damageType ?? condition?.damageType);
  const targetAnyStyle = (condition?._targetAttackType ?? condition?.targetAttackType) === "any";
  const thisStyle = condition?._thisAttackType ?? condition?.thisAttackType;
  const all = type === "Every" ? asArray(condition?.conditions).map(serializeCondition) : [];
  return {
    ...(type ? { conditionType: type } : {}),
    ...(operator ? { operator } : {}),
    ...(value !== undefined ? { value } : {}),
    ...(itemId ? { itemId } : {}),
    ...(damageTypeId ? { damageTypeId } : {}),
    ...(!inverted && targetAnyStyle && typeof thisStyle === "string" ? { attackType: thisStyle } : {}),
    ...(all.length > 0 ? { all } : {}),
  };
}

function buildAllItemModifiers(liveGame: LiveRecord): Record<string, ItemModifierStatic> {
  const out: Record<string, ItemModifierStatic> = {};
  for (const raw of asArray(asRecord(liveGame.items)?.allObjects)) {
    const item = asRecord(raw);
    if (!item || typeof item.id !== "string") continue;
    const modifiers = mapModEffects(item.modifiers);
    const statModifiers = mapModEffects(asRecord(item.stats)?.modifiers);
    const conditionalModifiers = asArray(item.conditionalModifiers).flatMap((rawCond) => {
      const cond = asRecord(rawCond);
      if (!cond) return [];
      const mods = mapModEffects(cond.modifiers);
      if (mods.length === 0) return [];
      return [{ ...serializeCondition(cond.condition), modifiers: mods }];
    });
    if (modifiers.length === 0 && statModifiers.length === 0 && conditionalModifiers.length === 0) continue;
    out[item.id] = {
      ...(typeof item.name === "string" ? { name: item.name } : {}),
      modifiers,
      statModifiers,
      ...(conditionalModifiers.length > 0 ? { conditionalModifiers } : {}),
    };
  }
  return out;
}

function buildAllAgilityObstacleOrder(liveGame: LiveRecord): string[] {
  return asArray(asRecord(asRecord(liveGame.agility)?.actions)?.allObjects).flatMap((raw) => {
    const id = asRecord(raw)?.id;
    return typeof id === "string" ? [id] : [];
  });
}

export function buildSummoningSynergies(liveGame: LiveRecord): Pick<CapeCatalogV2, "synergyOrder" | "activeOnlySummoning"> {
  const synergyOrder: string[] = [];
  const activeOnlySummoning: NonNullable<CapeCatalogV2["activeOnlySummoning"]> = { marks: [], modifiers: {} };
  for (const raw of asArray(asRecord(liveGame.summoning)?.synergies)) {
    const synergy = asRecord(raw);
    const [a, b] = asArray(synergy?.summons);
    const idA = getPathId(a);
    const idB = getPathId(b);
    if (!idA || !idB) {
      if (typeof synergy?.id === "string") synergyOrder.push(synergy.id);
      continue;
    }
    const key = [idA, idB].sort().join("|");
    synergyOrder.push(key);
    if (key !== "melvorF:Cyclops|melvorTotH:Spectre" && key !== "melvorF:GolbinThief|melvorTotH:Spectre") continue;

    if (!activeOnlySummoning.marks.length) {
      const spectre = asRecord(idA === "melvorTotH:Spectre" ? a : b);
      const tier = readNum(spectre?.tier);
      const productItemId = getPathId(spectre?.product);
      if (tier === undefined || !productItemId) continue;
      activeOnlySummoning.marks.push({ id: "melvorTotH:Spectre", tier, productItemId });
    }
    activeOnlySummoning.modifiers[key] = mapModEffects(synergy?.modifiers);
  }
  return { synergyOrder, activeOnlySummoning };
}

function buildWoodcuttingRandomProducts(liveGame: LiveRecord): WoodcuttingRandomProductStatic[] {
  const result: WoodcuttingRandomProductStatic[] = [];
  const randomProducts = asRecord(asRecord(liveGame.woodcutting)?.randomProducts);
  const forEachFn = randomProducts?.forEach;
  if (typeof forEachFn !== "function") return result;
  forEachFn.call(randomProducts, (rawProduct: unknown, rawItem: unknown) => {
    const itemId = getPathId(rawItem);
    const product = asRecord(rawProduct);
    if (!itemId || !product) return;
    result.push({
      itemId,
      chance: readNum(product.chance) ?? 0,
      quantity: readNum(product.quantity) ?? 1,
      minChance: readNum(product.minChance) ?? 0,
    });
  });
  return result;
}

function buildFishingAreas(liveGame: LiveRecord): FishingAreaStatic[] {
  const result: FishingAreaStatic[] = [];
  for (const raw of asArray(asRecord(asRecord(liveGame.fishing)?.areas)?.allObjects)) {
    const area = asRecord(raw);
    if (!area || typeof area.id !== "string") continue;
    if (area.namespace !== undefined && area.namespace !== "melvorD" && area.namespace !== "melvorF") continue;
    if (!area.id.startsWith("melvorD:") && !area.id.startsWith("melvorF:")) continue;
    const fishIds = asArray(area.fish).flatMap((rawFish) => {
      const fishId = getPathId(rawFish);
      return fishId && (fishId.startsWith("melvorD:") || fishId.startsWith("melvorF:")) ? [fishId] : [];
    });
    const requiredItemId = getPathId(area.requiredItem);
    result.push({
      id: area.id,
      fishChance: readNum(area.fishChance) ?? 0,
      specialChance: readNum(area.specialChance) ?? 0,
      junkChance: readNum(area.junkChance) ?? 0,
      ...(fishIds.length > 0 ? { fishIds } : {}),
      ...(area.isSecret === true ? { isSecret: true } : {}),
      ...(requiredItemId ? { requiredItemId } : {}),
    });
  }
  return result;
}

function buildAllAgilityModifiers(liveGame: LiveRecord): {
  obstacles: Record<string, ModEffectSpec[]>;
  pillars: Record<string, ModEffectSpec[]>;
} {
  const agility = asRecord(liveGame.agility);
  const obstacles: Record<string, ModEffectSpec[]> = {};
  for (const raw of asArray(asRecord(agility?.actions)?.allObjects)) {
    const obstacle = asRecord(raw);
    if (!obstacle || typeof obstacle.id !== "string") continue;
    const mods = mapModEffects(obstacle.modifiers);
    if (mods.length > 0) obstacles[obstacle.id] = mods;
  }
  const pillars: Record<string, ModEffectSpec[]> = {};
  for (const raw of asArray(asRecord(agility?.pillars)?.allObjects)) {
    const pillar = asRecord(raw);
    if (!pillar || typeof pillar.id !== "string") continue;
    const mods = mapModEffects(pillar.modifiers);
    if (mods.length > 0) pillars[pillar.id] = mods;
  }
  return { obstacles, pillars };
}

function buildItemStatModifiers(liveGame: LiveRecord): Record<string, ModEffectSpec[]> {
  const out: Record<string, ModEffectSpec[]> = {};
  for (const raw of asArray(asRecord(liveGame.items)?.allObjects)) {
    const item = asRecord(raw);
    if (!item || typeof item.id !== "string") continue;
    if (item.namespace !== undefined && item.namespace !== "melvorD" && item.namespace !== "melvorF") continue;
    if (!item.id.startsWith("melvorD:") && !item.id.startsWith("melvorF:")) continue;
    const mods = mapModEffects(asRecord(item.stats)?.modifiers);
    if (mods.length > 0) out[item.id] = mods;
  }
  return out;
}

function buildPrayerModifiers(liveGame: LiveRecord): Record<string, ModEffectSpec[]> {
  const out: Record<string, ModEffectSpec[]> = {};
  for (const raw of asArray(asRecord(liveGame.prayers)?.allObjects)) {
    const prayer = asRecord(raw);
    if (!prayer || typeof prayer.id !== "string") continue;
    const mods = mapModEffects(asRecord(prayer.stats)?.modifiers);
    if (mods.length > 0) out[prayer.id] = mods;
  }
  return out;
}

function mapAstrologySlots(rawSlots: unknown): AstrologyModSlotStatic[] {
  return asArray(rawSlots).map((raw) => {
    const slot = asRecord(raw) ?? {};
    const stats = asRecord(slot.stats);
    let description: string | undefined;
    const describeFn = stats?.describePlain;
    if (typeof describeFn === "function") {
      try {
        const text: unknown = describeFn.call(stats);
        if (typeof text === "string" && text.trim().length > 0) description = text.trim();
      } catch {
        description = undefined;
      }
    }
    return {
      maxCount: Math.max(0, readNum(slot.maxCount) ?? 0),
      costs: asArray(slot.costs).map((c) => Math.max(0, readNum(asRecord(c)?.quantity) ?? 0)),
      unlockMasteryLevel: Math.max(
        1,
        ...asArray(slot.unlockRequirements).map((r) => readNum(asRecord(r)?.level) ?? 1)
      ),
      ...(description ? { description } : {}),
      modifiers: mapModEffects(stats?.modifiers),
    };
  });
}

function buildAstrologyTemplates(liveGame: LiveRecord): AstrologyConstellationStatic[] {
  const result: AstrologyConstellationStatic[] = [];
  for (const raw of asArray(asRecord(asRecord(liveGame.astrology)?.actions)?.allObjects)) {
    const c = asRecord(raw);
    if (!c || typeof c.id !== "string") continue;
    result.push({
      id: c.id,
      name: typeof c.name === "string" ? c.name : c.id,
      level: Math.max(1, readNum(c.level) ?? 1),
      skillIds: asArray(c.skills).flatMap((s) => {
        const id = getPathId(s);
        return id ? [id] : [];
      }),
      standardModifiers: mapAstrologySlots(c.standardModifiers),
      uniqueModifiers: mapAstrologySlots(c.uniqueModifiers),
    });
  }
  return result;
}

function buildSummoningTemplates(liveGame: LiveRecord): SummoningMarkStatic[] {
  const result: SummoningMarkStatic[] = [];
  for (const raw of asArray(asRecord(asRecord(liveGame.summoning)?.actions)?.allObjects)) {
    const mark = asRecord(raw);
    if (!mark || typeof mark.id !== "string") continue;
    if (mark.namespace !== undefined && mark.namespace !== "melvorD" && mark.namespace !== "melvorF") continue;
    if (!mark.id.startsWith("melvorD:") && !mark.id.startsWith("melvorF:")) continue;
    const productId = asRecord(mark.product)?.id;
    result.push({
      id: mark.id,
      tier: Math.max(0, readNum(mark.tier) ?? 1),
      level: Math.max(1, readNum(mark.level) ?? 1),
      skillIds: asArray(mark.skills).flatMap((s) => {
        const id = getPathId(s);
        return id ? [id] : [];
      }),
      ...(typeof productId === "string" ? { productItemId: productId } : {}),
    });
  }
  return result;
}

function buildGamemodes(liveGame: LiveRecord): GamemodeStatic[] {
  const result: GamemodeStatic[] = [];
  for (const raw of asArray(asRecord(liveGame.gamemodes)?.allObjects)) {
    const g = asRecord(raw);
    if (!g || typeof g.id !== "string") continue;
    if (g.namespace !== undefined && g.namespace !== "melvorD" && g.namespace !== "melvorF") continue;
    if (!g.id.startsWith("melvorD:") && !g.id.startsWith("melvorF:")) continue;
    result.push({
      id: g.id,
      name: typeof g.name === "string" ? g.name : g.id,
      isPermaDeath: Boolean(g.isPermaDeath),
      ...(typeof g.combatTriangleType === "string" ? { combatTriangleType: g.combatTriangleType } : {}),
    });
  }
  return result;
}

function buildCombatTriangleSet(liveGame: LiveRecord): Record<string, CombatTriangleStatic> {
  const source = asRecord(liveGame.normalCombatTriangleSet);
  const out: Record<string, CombatTriangleStatic> = {};
  if (!source) return out;
  const toMatrix = (value: unknown): Record<string, Record<string, number>> | undefined => {
    const matrix = asRecord(value);
    if (!matrix) return undefined;
    const result: Record<string, Record<string, number>> = {};
    for (const [style, row] of Object.entries(matrix)) {
      const rec = asRecord(row);
      if (!rec) continue;
      const inner: Record<string, number> = {};
      for (const [k, v] of Object.entries(rec)) {
        if (typeof v === "number" && Number.isFinite(v)) inner[k] = v;
      }
      result[style] = inner;
    }
    return result;
  };
  for (const key of ["Standard", "Hardcore", "InvertedHardcore"]) {
    const raw = asRecord(source[key]);
    if (!raw) continue;
    const damageModifier = toMatrix(raw.damageModifier);
    const reductionModifier = toMatrix(raw.reductionModifier);
    out[key] = {
      ...(damageModifier ? { damageModifier } : {}),
      ...(reductionModifier ? { reductionModifier } : {}),
    };
  }
  return out;
}

const isExpansionId = (id: unknown): id is string =>
  typeof id === "string" && /^(melvorTotH|melvorAoD|melvorItA):/.test(id);

function readFixedCosts(raw: unknown): {
  gp?: number;
  currencies?: Array<{ id: string; quantity: number }>;
  items: Array<{ itemId: string; quantity: number }>;
} {
  const c = asRecord(raw);
  const items: Array<{ itemId: string; quantity: number }> = [];
  for (const entry of asArray(c?.items)) {
    const rec = asRecord(entry);
    const itemId = getPathId(rec?.item) ?? (typeof rec?.id === "string" ? rec.id : undefined);
    const quantity = readNum(rec?.quantity);
    if (itemId && quantity !== undefined) items.push({ itemId, quantity });
  }
  const currencies: Array<{ id: string; quantity: number }> = [];
  for (const entry of asArray(c?.currencies)) {
    const rec = asRecord(entry);
    const id = getPathId(rec?.currency) ?? (typeof rec?.id === "string" ? rec.id : undefined);
    const quantity = readNum(rec?.quantity);
    if (id && quantity !== undefined) currencies.push({ id, quantity });
  }
  const gp = readNum(c?.gp) ?? currencies.find((x) => x.id === "melvorD:GP")?.quantity;
  return {
    ...(gp !== undefined ? { gp } : {}),
    ...(currencies.length > 0 ? { currencies } : {}),
    items,
  };
}

/** Collect neutral static descriptors without adding expansion entries to Base Game totals. */
export function buildExpansionCatalog(liveGame: LiveRecord): ExpansionCatalogV1 {
  const actions: ExpansionCatalogV1["actions"] = [];
  for (const rawSkill of asArray(asRecord(liveGame.skills)?.allObjects)) {
    const skill = asRecord(rawSkill);
    if (typeof skill?.id !== "string") continue;
    for (const rawAction of asArray(asRecord(skill.actions)?.allObjects)) {
      // NamespacedObject exposes id and other fields through prototype getters.
      const mapped = mapSkillAction(rawAction, skill.id, undefined, "expansion");
      if (mapped) actions.push({ skillId: skill.id, action: mapped, pricingComplete: false });
    }
  }
  const digsites: ExpansionCatalogV1["digsites"] = [];
  const arch = asRecord(liveGame.archaeology);
  for (const raw of asArray(asRecord(arch?.actions)?.allObjects)) {
    const site = asRecord(raw);
    if (!site || !isExpansionId(site.id)) continue;
    const artefacts: ExpansionCatalogV1["digsites"][number]["artefacts"] = {};
    const tables = asRecord(site.artefacts);
    for (const size of ["tiny", "small", "medium", "large"]) {
      const table = asRecord(tables?.[size]);
      if (!table) continue;
      const drops = asArray(table.drops).flatMap((rawDrop) => {
        const drop = asRecord(rawDrop);
        const itemId = getPathId(drop?.item);
        const weight = readNum(drop?.weight);
        const minQty = readNum(drop?.minQuantity);
        const maxQty = readNum(drop?.maxQuantity);
        return itemId && weight !== undefined
          ? [{
              itemId, weight,
              ...(minQty !== undefined ? { minQty } : {}),
              ...(maxQty !== undefined ? { maxQty } : {}),
            }]
          : [];
      });
      const totalWeight = readNum(table.totalWeight);
      artefacts[size] = { ...(totalWeight !== undefined ? { totalWeight } : {}), drops };
    }
    const level = readNum(site.level);
    const poiId = getPathId(site.poi);
    const baseXp = readNum(site.baseExperience);
    const mapUpgradeCost = asArray(site.mapUpgradeCost).map(readFixedCosts);
    digsites.push({
      id: site.id,
      ...(typeof site.name === "string" ? { name: site.name } : {}),
      ...(level !== undefined ? { level } : {}),
      ...(poiId ? { poiId } : {}),
      ...(baseXp !== undefined ? { baseXp } : {}),
      artefacts,
      ...(site.mapCreationCost ? { mapCreationCost: readFixedCosts(site.mapCreationCost) } : {}),
      ...(mapUpgradeCost.length > 0 ? { mapUpgradeCost } : {}),
      pricingComplete: false,
    });
  }
  const archaeologyTools: NonNullable<ExpansionCatalogV1["archaeologyTools"]> = [];
  for (const rawTool of asArray(asRecord(arch?.tools)?.allObjects)) {
    const tool = asRecord(rawTool);
    if (!tool || typeof tool.id !== "string") continue;
    const level = readNum(tool.level);
    const upgradeChainId = getPathId(tool.upgradeChain);
    archaeologyTools.push({
      id: tool.id,
      ...(typeof tool.name === "string" ? { name: tool.name } : {}),
      ...(typeof tool.artefactType === "string" ? { artefactType: tool.artefactType } : {}),
      ...(level !== undefined ? { level } : {}),
      ...(upgradeChainId ? { upgradeChainId } : {}),
    });
  }
  const museumRewards: NonNullable<ExpansionCatalogV1["museumRewards"]> = [];
  for (const rawReward of asArray(asRecord(asRecord(arch?.museum)?.rewards)?.allObjects)) {
    const reward = asRecord(rawReward);
    const museumCount = readNum(reward?.museumCount);
    if (!reward || typeof reward.id !== "string" || museumCount === undefined) continue;
    const pets = asArray(reward.pets).flatMap((p) => { const id = getPathId(p); return id ? [id] : []; });
    const currencies = asArray(reward.currencies).flatMap((c) => {
      const rec = asRecord(c);
      const id = getPathId(rec?.currency);
      const quantity = readNum(rec?.quantity);
      return id && quantity !== undefined ? [{ id, quantity }] : [];
    });
    const items = asArray(reward.items).flatMap((i) => {
      const rec = asRecord(i);
      const itemId = getPathId(rec?.item);
      const quantity = readNum(rec?.quantity);
      return itemId && quantity !== undefined ? [{ itemId, quantity }] : [];
    });
    museumRewards.push({
      id: reward.id,
      museumCount,
      ...(pets.length > 0 ? { pets } : {}),
      ...(currencies.length > 0 ? { currencies } : {}),
      ...(items.length > 0 ? { items } : {}),
      modifiers: mapModEffects(asRecord(reward.stats)?.modifiers),
    });
  }
  const cart = asRecord(liveGame.cartography);
  const paperRecipes: NonNullable<ExpansionCatalogV1["cartography"]>["paperRecipes"] = [];
  for (const rawRecipe of asArray(asRecord(cart?.paperRecipes)?.allObjects)) {
    const rec = asRecord(rawRecipe);
    if (!rec || typeof rec.id !== "string") continue;
    const productId = getPathId(rec.product);
    const baseQuantity = readNum(rec.baseQuantity);
    const baseExperience = readNum(rec.baseExperience);
    const level = readNum(rec.level);
    paperRecipes.push({
      id: rec.id,
      ...(productId ? { productId } : {}),
      ...(baseQuantity !== undefined ? { baseQuantity } : {}),
      ...(baseExperience !== undefined ? { baseExperience } : {}),
      ...(level !== undefined ? { level } : {}),
      costs: readFixedCosts(rec.costs),
    });
  }
  const refinementSlotCosts = asArray(cart?.refinementSlotCosts).map(readFixedCosts);
  const consumables: NonNullable<ExpansionCatalogV1["consumables"]> = [];
  for (const rawItem of asArray(asRecord(liveGame.items)?.allObjects)) {
    const item = asRecord(rawItem);
    if (!item || !isExpansionId(item.id)) continue;
    const consumesOn = asArray(item.consumesOn).flatMap((m) => {
      const rec = asRecord(m);
      return typeof rec?.type === "string" ? [rec.type] : [];
    });
    const uses = readNum(item.uses);
    const charges = readNum(item.charges);
    const isConsumableSlot = asArray(item.validSlots).some((s) => getPathId(s) === "melvorD:Consumable");
    if (!consumesOn.length && uses === undefined && charges === undefined && !isConsumableSlot) continue;
    const sellsForGp = readNum(asRecord(item.sellsFor)?.quantity) ?? readNum(item.sellsFor);
    consumables.push({
      id: item.id,
      ...(typeof item.name === "string" ? { name: item.name } : {}),
      ...(typeof item.itemType === "string" ? { itemType: item.itemType } : {}),
      ...(sellsForGp !== undefined ? { sellsForGp } : {}),
      ...(uses !== undefined ? { uses } : {}),
      ...(charges !== undefined ? { charges } : {}),
      ...(consumesOn.length > 0 ? { consumesOn } : {}),
      modifiers: mapModEffects(item.modifiers),
    });
  }
  const itemUpgrades: NonNullable<ExpansionCatalogV1["itemUpgrades"]> = [];
  const rawUpgrades = asRecord(liveGame.bank)?.itemUpgrades;
  if (rawUpgrades instanceof Map) {
    for (const [fromObj, list] of rawUpgrades.entries()) {
      const fromItemId = getPathId(fromObj);
      if (!fromItemId) continue;
      for (const rawU of asArray(list)) {
        const u = asRecord(rawU);
        const toItemId = getPathId(u?.upgradedItem);
        const upgradedQuantity = readNum(u?.upgradedQuantity);
        if (!toItemId || upgradedQuantity === undefined) continue;
        if (!isExpansionId(fromItemId) && !isExpansionId(toItemId)) continue;
        const itemCosts = asArray(u?.itemCosts).flatMap((entry) => {
          const rec = asRecord(entry);
          const itemId = getPathId(rec?.item);
          const quantity = readNum(rec?.quantity);
          return itemId && quantity !== undefined ? [{ itemId, quantity }] : [];
        });
        const currencyCosts = asArray(u?.currencyCosts).flatMap((entry) => {
          const rec = asRecord(entry);
          const id = getPathId(rec?.currency);
          const quantity = readNum(rec?.quantity);
          return id && quantity !== undefined ? [{ id, quantity }] : [];
        });
        itemUpgrades.push({ fromItemId, toItemId, upgradedQuantity, itemCosts, currencyCosts });
      }
    }
  }
  const shopPurchases: NonNullable<ExpansionCatalogV1["shopPurchases"]> = [];
  const shopPurchasesReg = asRecord(liveGame.shop)?.purchases;
  for (const rawShop of asArray(asRecord(shopPurchasesReg)?.allObjects ?? shopPurchasesReg)) {
    const shop = asRecord(rawShop);
    if (!shop || typeof shop.id !== "string") continue;
    const categoryId = getPathId(shop.category);
    const contains = asRecord(shop.contains);
    const containsItems = asArray(contains?.items).flatMap((entry) => {
      const rec = asRecord(entry);
      const itemId = getPathId(rec?.item);
      const quantity = readNum(rec?.quantity);
      return itemId && quantity !== undefined ? [{ itemId, quantity }] : [];
    });
    const hasExpansionRef = isExpansionId(shop.id) || isExpansionId(categoryId) ||
      containsItems.some((entry) => isExpansionId(entry.itemId));
    if (!hasExpansionRef) continue;
    // Melvor v1.3.1 ShopPurchase exposes `.costs` (plural), not `.cost`.
    const cost = asRecord(shop.costs ?? shop.cost);
    const currencies = asArray(cost?.currencies).flatMap((entry) => {
      const rec = asRecord(entry);
      const currencyId = getPathId(rec?.currency);
      const type = typeof rec?.type === "string" ? rec.type : "";
      if (!currencyId || !type) return [];
      const fixed = readNum(rec?.cost);
      const initial = readNum(rec?.initial);
      const scaling = readNum(rec?.scaling);
      return [{
        currencyId, type,
        ...(fixed !== undefined ? { cost: fixed } : {}),
        ...(initial !== undefined ? { initial } : {}),
        ...(scaling !== undefined ? { scaling } : {}),
      }];
    });
    const itemCosts = asArray(cost?.items).flatMap((entry) => {
      const rec = asRecord(entry);
      const itemId = getPathId(rec?.item);
      const quantity = readNum(rec?.quantity);
      return itemId && quantity !== undefined ? [{ itemId, quantity }] : [];
    });
    const rawCharges = asRecord(contains?.itemCharges);
    const chargeId = getPathId(rawCharges?.item);
    const chargeQty = readNum(rawCharges?.quantity);
    const reqs = asArray(shop.purchaseRequirements).flatMap((r) => {
      const rec = asRecord(r);
      const type = typeof rec?.type === "string" ? rec.type : "";
      const skill = getPathId(rec?.skill);
      const level = readNum(rec?.level);
      const count = readNum(rec?.count);
      const item = getPathId(rec?.item);
      return type ? [JSON.stringify({ type, ...(skill ? { skill } : {}), ...(level !== undefined ? { level } : {}), ...(count !== undefined ? { count } : {}), ...(item ? { item } : {}) })] : [];
    });
    const defaultBuyLimit = readNum(shop.defaultBuyLimit);
    shopPurchases.push({
      id: shop.id,
      ...(typeof shop.name === "string" ? { name: shop.name } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(defaultBuyLimit !== undefined ? { defaultBuyLimit } : {}),
      items: containsItems,
      ...(chargeId && chargeQty !== undefined ? { itemCharges: { itemId: chargeId, quantity: chargeQty } } : {}),
      currencies,
      itemCosts,
      purchaseRequirements: reqs,
    });
  }
  const encounters = asArray(asRecord(liveGame.monsters)?.allObjects).flatMap((raw) => {
    const monster = asRecord(raw);
    if (!monster || !isExpansionId(monster.id)) return [];
    const barrierPercent = readNum(monster.barrierPercent);
    const damageType = getPathId(monster.damageType);
    const rawLevels = asRecord(monster.levels);
    const levels: Record<string, number> = {};
    for (const [key, value] of Object.entries(rawLevels ?? {})) {
      const n = readNum(value);
      if (n !== undefined) levels[key] = n;
    }
    const equipmentStats = asArray(monster.equipmentStats).flatMap((rawStat) => {
      const st = asRecord(rawStat);
      const key = typeof st?.key === "string" ? st.key : undefined;
      const value = readNum(st?.value);
      const damageTypeId = getPathId(st?.damageType);
      return key && value !== undefined
        ? [{ key, value, ...(damageTypeId ? { damageTypeId } : {}) }]
        : [];
    });
    const passives = asArray(monster.passives).flatMap((rawP) => {
      const p = asRecord(rawP);
      const id = getPathId(rawP);
      const description = typeof p?.description === "string" ? p.description : undefined;
      return id ? [{ id, ...(description ? { description } : {}) }] : [];
    });
    const specialAttacks = asArray(monster.specialAttacks).flatMap((rawS) => {
      const s = asRecord(rawS);
      const id = getPathId(s?.attack);
      const chance = readNum(s?.chance);
      return id && chance !== undefined ? [{ id, chance }] : [];
    });
    const lootChance = readNum(monster.lootChance);
    const rawLoot = asRecord(monster.lootTable);
    const lootTable = asArray(rawLoot?.drops).flatMap((rawDrop) => {
      const drop = asRecord(rawDrop);
      const itemId = getPathId(drop?.item);
      const weight = readNum(drop?.weight);
      const minQty = readNum(drop?.minQuantity);
      const maxQty = readNum(drop?.maxQuantity);
      return itemId && weight !== undefined
        ? [{
            itemId, weight,
            ...(minQty !== undefined ? { minQty } : {}),
            ...(maxQty !== undefined ? { maxQty } : {}),
          }]
        : [];
    });
    return [{
      id: monster.id,
      ...(typeof monster.name === "string" ? { name: monster.name } : {}),
      ...(barrierPercent !== undefined ? { barrierPercent } : {}),
      ...(damageType ? { damageType } : {}),
      ...(Object.keys(levels).length > 0 ? { levels } : {}),
      ...(equipmentStats.length > 0 ? { equipmentStats } : {}),
      ...(passives.length > 0 ? { passives } : {}),
      ...(specialAttacks.length > 0 ? { specialAttacks } : {}),
      ...(lootChance !== undefined ? { lootChance } : {}),
      ...(lootTable.length > 0 ? { lootTable } : {}),
      pricingComplete: false as const,
    }];
  });
  return {
    format: "cape-expansion-v1",
    actions,
    digsites,
    ...(archaeologyTools.length > 0 ? { archaeologyTools } : {}),
    ...(museumRewards.length > 0 ? { museumRewards } : {}),
    ...(paperRecipes.length > 0 || refinementSlotCosts.length > 0
      ? { cartography: { paperRecipes, refinementSlotCosts } }
      : {}),
    ...(consumables.length > 0 ? { consumables } : {}),
    ...(itemUpgrades.length > 0 ? { itemUpgrades } : {}),
    ...(shopPurchases.length > 0 ? { shopPurchases } : {}),
    encounters,
  };
}

function buildCartographyPois(liveGame: LiveRecord): Record<string, CartographyPoiStatic> {
  const out: Record<string, CartographyPoiStatic> = {};
  const worldMaps = asRecord(asRecord(liveGame.cartography)?.worldMaps);
  for (const rawMap of asArray(worldMaps?.allObjects)) {
    const map = asRecord(rawMap);
    const mapId = typeof map?.id === "string" ? map.id : undefined;
    const poiRegistry = asRecord(map?.pointsOfInterest);
    for (const rawPoi of asArray(poiRegistry?.allObjects)) {
      const poi = asRecord(rawPoi);
      if (!poi || typeof poi.id !== "string") continue;
      const hex = asRecord(poi.hex);
      const q = readNum(hex?.q);
      const r = readNum(hex?.r);
      out[poi.id] = {
        id: poi.id,
        name: typeof poi.name === "string" ? poi.name : poi.id,
        ...(mapId ? { mapId } : {}),
        ...(q !== undefined ? { q } : {}),
        ...(r !== undefined ? { r } : {}),
        modifiers: mapModEffects(asRecord(poi.activeStats)?.modifiers),
      };
    }
  }
  return out;
}

function buildAttackStyles(liveGame: LiveRecord): AttackStyleStatic[] {
  const result: AttackStyleStatic[] = [];
  for (const raw of asArray(asRecord(liveGame.attackStyles)?.allObjects)) {
    const style = asRecord(raw);
    if (!style || typeof style.id !== "string") continue;
    result.push({
      id: style.id,
      name: typeof style.name === "string" ? style.name : style.id,
      ...(typeof style.attackType === "string" ? { attackType: style.attackType } : {}),
      modifiers: mapModEffects(asRecord(style.stats)?.modifiers),
    });
  }
  return result;
}

/** Strips live `*Ref` game-object handles so the catalog is JSON-safe. */
export function serializeStaticCatalog(fullCatalog: StaticBaseCatalog): SerializableStaticCatalog {
  return JSON.parse(
    JSON.stringify(fullCatalog, (key, value) => (isLiveRefKey(key) ? undefined : value))
  ) as SerializableStaticCatalog;
}

/** Builds the catalog payload from the live in-game `game` object. */
export function buildCapeCatalog(nowIso: string = new Date().toISOString()): CapeCatalogV2 {
  const liveGame: unknown = typeof game !== "undefined" ? game : undefined;
  if (!liveGame) {
    throw new Error("In-game `game` not found — run this on a loaded Melvor Idle page.");
  }
  const liveRecord = asRecord(liveGame);
  if (!liveRecord) {
    throw new Error("In-game `game` is not an object.");
  }
  const neutralSummoning = typeof inCharacterSelection !== "undefined" && inCharacterSelection &&
    typeof characterSelected !== "undefined" && !characterSelected
    ? asRecord(liveRecord.summoning)
    : undefined;
  const fullCatalog = buildStaticBaseCatalog(liveGame as Parameters<typeof buildStaticBaseCatalog>[0]);
  const data = serializeStaticCatalog(fullCatalog);
  return {
    format: "cape-catalog-v2",
    gameVersion: "v1.3.1",
    generatedAt: nowIso,
    namespaces: ["melvorD", "melvorF"],
    expansion: buildExpansionCatalog(liveRecord),
    data,
    skillTemplates: buildSkillTemplates(liveRecord, neutralSummoning),
    petModifiers: buildPetModifiers(liveRecord),
    itemStatModifiers: buildItemStatModifiers(liveRecord),
    prayerModifiers: buildPrayerModifiers(liveRecord),
    astrologyTemplates: buildAstrologyTemplates(liveRecord),
    summoningTemplates: buildSummoningTemplates(liveRecord),
    gamemodes: buildGamemodes(liveRecord),
    normalCombatTriangleSet: buildCombatTriangleSet(liveRecord),
    normalResistanceCapPct:
      readNum(asRecord(liveRecord.normalDamage)?.resistancCap) ?? 95,
    cartographyPois: buildCartographyPois(liveRecord),
    allItemModifiers: buildAllItemModifiers(liveRecord),
    allItemEquipment: buildAllItemEquipment(liveRecord),
    allAgilityObstacleModifiers: buildAllAgilityModifiers(liveRecord).obstacles,
    allAgilityPillarModifiers: buildAllAgilityModifiers(liveRecord).pillars,
    astrologyBaseRandomItemChances: buildAstrologyBaseRandomItemChances(liveRecord),
    cookingBaseSuccessChance:
      readNum(
        (asRecord(asRecord(liveRecord.cooking)?.constructor) as { baseSuccessChance?: unknown } | undefined)
          ?.baseSuccessChance
      ) ?? 70,
    attackStyles: buildAttackStyles(liveRecord),
    allAgilityObstacleOrder: buildAllAgilityObstacleOrder(liveRecord),
    ...buildSummoningSynergies(liveRecord),
    fishingAreas: buildFishingAreas(liveRecord),
    woodcuttingRandomProducts: buildWoodcuttingRandomProducts(liveRecord),
    townshipBuildings: buildTownshipBuildings(liveRecord),
    townshipGpPerCitizen: readNum(asRecord(liveRecord.township)?.GP_PER_CITIZEN) ?? 15,
    townshipBaseTaxRate: readNum(asRecord(liveRecord.township)?.BASE_TAX_RATE) ?? 0,
    // At Character Select, Township defaults to TICK_LENGTH = 300 s (oneDayInTicks = 288);
    // live hourly towns use TICK_LENGTH = 3600 s (1/120 per hourly tick).
    townshipChanceForPet:
      readNum(asRecord(liveRecord.township)?.TICK_LENGTH) === 3600
        ? (readNum(asRecord(liveRecord.township)?.chanceForPet) ?? 1 / 120)
        : 1 / 120,
    townshipSeasons: buildTownshipSeasons(liveRecord),
  };
}

function buildTownshipSeasons(liveGame: LiveRecord): Record<string, ModEffectSpec[]> {
  const out: Record<string, ModEffectSpec[]> = {};
  for (const raw of asArray(asRecord(asRecord(liveGame.township)?.seasons)?.allObjects)) {
    const season = asRecord(raw);
    if (!season || typeof season.id !== "string") continue;
    out[season.id] = mapModEffects(asRecord(season.stats)?.modifiers);
  }
  return out;
}

function buildTownshipBuildings(liveGame: LiveRecord): TownshipBuildingStatic[] {
  const result: TownshipBuildingStatic[] = [];
  for (const raw of asArray(asRecord(asRecord(liveGame.township)?.buildings)?.allObjects)) {
    const building = asRecord(raw);
    if (!building || typeof building.id !== "string") continue;
    const provides: Record<string, TownshipBuildingProvidesStatic> = {};
    const providesMap = building.provides;
    if (providesMap instanceof Map) {
      for (const [rawBiome, rawProvides] of providesMap.entries()) {
        const biomeId = getPathId(rawBiome);
        const p = asRecord(rawProvides);
        if (!biomeId || !p) continue;
        provides[biomeId] = {
          population: readNum(p.population) ?? 0,
          education: readNum(p.education) ?? 0,
          happiness: readNum(p.happiness) ?? 0,
          storage: readNum(p.storage) ?? 0,
          worship: readNum(p.worship) ?? 0,
          fortification: readNum(p.fortification) ?? 0,
          soulStorage: readNum(p.soulStorage) ?? 0,
        };
      }
    }
    result.push({
      id: building.id,
      ...(typeof building.name === "string" ? { name: building.name } : {}),
      maxUpgrades: readNum(building.maxUpgrades) ?? 0,
      upgradeChainIds: asArray(building.upgradeChain).flatMap((b) => {
        const id = getPathId(b);
        return id ? [id] : [];
      }),
      provides,
    });
  }
  return result;
}

/** Captures the live in-game `CompletionSnapshot` (used to validate the save-only adapter). */
export function captureLiveSnapshot(): CompletionSnapshot {
  const liveGame: unknown = typeof game !== "undefined" ? game : undefined;
  if (!liveGame) {
    throw new Error("In-game `game` not found — run this on a loaded Melvor Idle page.");
  }
  return captureCompletionSnapshot(liveGame as Parameters<typeof captureCompletionSnapshot>[0]);
}

/** Builds and downloads `catalog.json` in one console call. */
export function captureCapeCatalog(): void {
  downloadCapeCatalog(buildCapeCatalog());
}

/** Triggers a download of `catalog.json` from the provided catalog payload. */
export function downloadCapeCatalog(catalog: CapeCatalogV2): void {
  const json = JSON.stringify(catalog, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "catalog.json";
  a.click();
  URL.revokeObjectURL(url);
}
