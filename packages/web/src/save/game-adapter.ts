import {
  captureCompletionSnapshot,
  modifyInterval,
  xpForLevel,
  xpToLevel,
  type CompletionSnapshot,
  type ModEffectSpec,
  type StaticBaseCatalog,
} from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2, SkillActionStaticTemplate, SkillStaticTemplate } from "./catalog-capture.ts";
import type { ParsedSaveFile } from "./decode.ts";
import {
  collectActiveModifiers,
  createModifierTable,
  getActiveSummoningSynergy,
  DEFAULT_REALM_ID,
  resolveEquippedWeapon,
  type ModifierQuery,
  type ModifierTableLike,
} from "./modifiers.ts";

const DEFAULT_REALM = { id: DEFAULT_REALM_ID, name: "Melvor Realm" };

function virtualLevelForXp(xp: number): number {
  let lo = 1;
  let hi = 130;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (xpForLevel(mid) <= xp) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : undefined;
}

function toRawModifier(spec: ModEffectSpec): Record<string, unknown> {
  return {
    modifier: { id: spec.modifierId },
    value: spec.value,
    ...(spec.skillId ? { skill: { id: spec.skillId } } : {}),
    ...(spec.currencyId ? { currency: { id: spec.currencyId } } : {}),
    ...(spec.categoryId ? { category: { id: spec.categoryId } } : {}),
    ...(spec.actionId ? { action: { id: spec.actionId } } : {}),
    ...(spec.itemId ? { item: { id: spec.itemId } } : {}),
    ...(spec.damageTypeId ? { damageType: { id: spec.damageTypeId } } : {}),
    ...(spec.realmId ? { realm: { id: spec.realmId } } : {}),
    ...(spec.subcategoryId ? { subcategory: { id: spec.subcategoryId } } : {}),
    ...(spec.effectGroupId ? { effectGroup: { id: spec.effectGroupId } } : {}),
  };
}

function toRawModifiers(specs: readonly ModEffectSpec[] | undefined): Record<string, unknown>[] {
  return (specs ?? []).map(toRawModifier);
}

const HYDRATED_CATALOGS = new WeakMap<object, StaticBaseCatalog>();

function hydrateCatalog(catalog: CapeCatalogV2): StaticBaseCatalog {
  const cached = HYDRATED_CATALOGS.get(catalog);
  if (cached) return cached;
  const data = catalog.data as unknown as StaticBaseCatalog;
  for (const item of data.items) {
    (item as unknown as { itemRef: { id: string } }).itemRef = { id: item.id };
  }
  for (const monster of data.monsters) {
    (monster as unknown as { monsterRef: { id: string } }).monsterRef = { id: monster.base.id };
  }
  for (const dungeon of data.dungeons) {
    (dungeon as unknown as { dungeonRef: { id: string } }).dungeonRef = { id: dungeon.base.id };
  }
  for (const pet of data.pets) {
    (pet as unknown as { petRef: { id: string } }).petRef = { id: pet.base.id };
  }
  for (const obstacle of data.agilityObstacles) {
    (obstacle as unknown as { obsRef: { id: string } }).obsRef = { id: obstacle.base.id };
  }
  for (const pillar of data.agilityPillars) {
    (pillar as unknown as { pillarRef: { id: string } }).pillarRef = { id: pillar.base.id };
  }
  for (const task of data.townshipStatic.tasks) {
    (task as unknown as { taskRef: { id: string } }).taskRef = { id: task.id };
  }
  // Older frozen catalogs merged armour resistance and flatResistance. Recover the
  // modifier separately without changing the serialized combat equipment.
  let equipment: typeof data.combatCatalog.equipment | undefined;
  for (const [id, item] of Object.entries(data.combatCatalog.equipment)) {
    if (item.flatResistancePct !== undefined) continue;
    let shortValue: number | undefined;
    let fullValue = 0;
    for (const modifier of catalog.allItemModifiers?.[id]?.modifiers ?? []) {
      if (modifier.damageTypeId && modifier.damageTypeId !== "melvorD:Normal") continue;
      if (modifier.modifierId === "flatResistance") shortValue = (shortValue ?? 0) + modifier.value;
      else if (modifier.modifierId === "melvorD:flatResistance") fullValue += modifier.value;
    }
    const flatResistancePct = shortValue ?? fullValue;
    if (flatResistancePct === 0) continue;
    equipment ??= { ...data.combatCatalog.equipment };
    equipment[id] = { ...item, flatResistancePct };
  }
  const hydrated = equipment
    ? { ...data, combatCatalog: { ...data.combatCatalog, equipment } }
    : data;
  HYDRATED_CATALOGS.set(catalog, hydrated);
  return hydrated;
}

interface VirtualItem {
  id: string;
  namespace: string;
  name?: string;
  modifiers: Record<string, unknown>[];
  equipmentStats: unknown[];
}

interface VirtualSkillAction extends Record<string, unknown> {
  id: string;
  namespace: string;
}

function buildVirtualAction(template: SkillActionStaticTemplate, realm: { id: string; name: string }): VirtualSkillAction {
  const namespace = template.id.split(":")[0] ?? "melvorD";
  return {
    id: template.id,
    namespace,
    realm,
    name: template.name,
    level: template.level,
    baseInterval: template.baseIntervalMs,
    baseExperience: template.baseXp,
    baseQuantity: template.baseQuantity,
    ...(template.productId ? { product: { id: template.productId, ...(template.healsFor !== undefined ? { healsFor: template.healsFor } : {}) } } : {}),
    ...(template.perfectProductId ? { perfectItem: { id: template.perfectProductId } } : {}),
    ...(template.primaryItemId ? { primaryItem: { id: template.primaryItemId } } : {}),
    ...(template.logItemId ? { log: { id: template.logItemId } } : {}),
    ...(template.seedItemId
      ? { seedCost: { item: { id: template.seedItemId }, quantity: template.seedCostQty ?? 1 } }
      : {}),
    itemCosts: template.itemCosts.map((c) => ({ item: { id: c.itemId }, quantity: c.quantity })),
    ...(template.alternativeCosts !== undefined
      ? {
          alternativeCosts: template.alternativeCosts.map((alternative) => ({
            itemCosts: alternative.itemCosts.map((cost) => ({
              item: { id: cost.itemId },
              quantity: cost.quantity,
            })),
            quantityMultiplier: alternative.quantityMultiplier,
          })),
        }
      : {}),
    ...(template.nonShardOptions !== undefined
      ? { nonShardOptions: template.nonShardOptions.map((option) => ({ ...option })) }
      : {}),
    ...(template.currencyCosts !== undefined ? {
      currencyCosts: template.currencyCosts.map(({ currencyId, quantity }) => ({ currency: { id: currencyId }, quantity })),
    } : {}),
    potions: template.potionIds.map((id) => ({ id })),
    currencyDrops: template.currencyDrops.map((d) => ({ currency: { id: d.currencyId }, quantity: d.quantity })),
    ...(template.categoryId ? { category: { id: template.categoryId } } : {}),
    ...(template.perception !== undefined ? { perception: template.perception } : {}),
    ...(template.baseRespawnIntervalMs !== undefined
      ? { baseRespawnInterval: template.baseRespawnIntervalMs }
      : {}),
    ...(template.givesGems !== undefined ? { giveGems: template.givesGems } : {}),
    ...(template.hasMastery !== undefined ? { hasMastery: template.hasMastery } : {}),
    ...(template.tier !== undefined ? { tier: template.tier } : {}),
    ...(template.bonfireXpBonusPct !== undefined ? { bonfireXPBonus: template.bonfireXpBonusPct } : {}),
    ...(template.thievingLootTable
      ? {
          lootTable: {
            totalWeight: template.thievingLootTable.totalWeight,
            drops: template.thievingLootTable.drops.map((d) => ({
              item: { sellsFor: { quantity: d.itemSellsForGp } },
              weight: d.weight,
              minQuantity: d.minQuantity,
              maxQuantity: d.maxQuantity,
            })),
          },
        }
      : {}),
  };
}

// Polarity of modifiers in the base obstacle catalog, from v1.3.1 melvorDemo definitions.
// Other modifiers require their own game-provided polarity; their numeric sign is not sufficient.
const obstacleModifierInverted: Record<string, boolean> = Object.fromEntries([
  "ammoPreservationChance", "autoEatEfficiency", "basePrimaryProductQuantity",
  "combatLootDoublingChance", "currencyGain", "damageDealtToAllMonsters",
  "damageDealtToMonstersInArea", "damageDealtToSlayerTasks", "flatBasePrimaryProductQuantity",
  "flatMaxHitpoints", "flatMiningNodeHP", "flatResistance", "flatSlayerAreaEffectNegation",
  "foodHealingValue", "globalItemDoublingChance", "magicAccuracyRating", "magicMaxHit",
  "masteryXP", "meleeAccuracyRating", "meleeEvasion", "meleeMaxHit",
  "noMiningNodeDamageChance", "prayerPointPreservationChance", "rangedAccuracyRating",
  "rangedMaxHit", "runePreservationChance", "skillItemDoublingChance",
  "skillPreservationChance", "skillXP", "slayerTaskLength", "successfulCookChance",
  "summoningChargePreservationChance", "thievingStealth",
].map((id) => [`melvorD:${id}`, false]));
Object.assign(obstacleModifierInverted, {
  "melvorD:skillInterval": true,
  "melvorD:flatSkillInterval": true,
  "melvorD:flatMonsterRespawnInterval": true,
  "melvorD:flatPrayerPointCost": true,
});

function buildVirtualSkills(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  realm: { id: string; name: string },
  modifiers: ModifierTableLike,
  purchasedIds: Record<string, number>
): Record<string, unknown>[] {
  const skills: Record<string, unknown>[] = [];
  for (const template of catalog.skillTemplates) {
    const parsedSkill = parsed.skills[template.id];
    const xp = parsedSkill?.xp ?? 0;
    const virtualLevel = virtualLevelForXp(xp);
    const level = Math.min(99, Math.max(1, virtualLevel));
    const parsedMastery = parsedSkill?.mastery?.actionMastery ?? {};
    const poolXp = parsedSkill?.mastery?.masteryPool?.[realm.id] ?? 0;

    const actions = template.actions.map((action) => buildVirtualAction(action, realm));
    const actionMastery = new Map<unknown, { xp: number; level: number }>();
    for (const action of actions) {
      const masteryXp = parsedMastery[action.id] ?? 0;
      actionMastery.set(action, {
        xp: masteryXp,
        level: Math.min(99, Math.max(1, xpToLevel(masteryXp))),
      });
    }

    const unlockedActions = template.realmActionLevels.filter((req) => req <= virtualLevel).length;
    const totalActions = template.realmTotalMasteryActions ?? template.actions.length;
    const melvorMastery = Object.entries(parsedMastery).filter(([id]) => !id.startsWith("melvorItA:"));
    const currentMasteryLevels =
      melvorMastery.reduce(
        (sum, [, masteryXp]) => sum + Math.min(99, Math.max(1, xpToLevel(masteryXp))),
        0
      ) + Math.max(0, totalActions - melvorMastery.length);
    const basePoolCap = template.baseMasteryPoolCap ?? Math.max(1, template.actions.length * 500_000);

    const categories = template.categories
      ? {
          allObjects: template.categories.map((c) => ({
            id: c.id,
            upgradeRequired: c.upgradeRequired,
            upgradeOwned: c.shopUpgradeIds.some((id) => (purchasedIds[id] ?? 0) > 0),
          })),
        }
      : undefined;

    const getCurrencyModifierQuery = (currency: { modQuery: ModifierQuery }, action: unknown): ModifierQuery => {
      const actionId = asRecord(action)?.id;
      return {
        ...currency.modQuery,
        skillId: template.id,
        realmId: realm.id,
        ...(typeof actionId === "string" ? { actionId } : {}),
      };
    };

    /** Builds the same action-scoped query the game uses for Summoning cost reductions. */
    const getActionModifierQuery = (action: unknown): ModifierQuery => {
      const actionRecord = asRecord(action);
      const actionId = actionRecord?.id;
      const categoryId = asRecord(actionRecord?.category)?.id;
      return {
        skillId: template.id,
        realmId: realm.id,
        ...(typeof actionId === "string" ? { actionId } : {}),
        ...(typeof categoryId === "string" ? { categoryId } : {}),
      };
    };

    const virtualSkill: Record<string, unknown> = {
      id: template.id,
      namespace: template.id.split(":")[0],
      name: template.name,
      level,
      virtualLevel,
      xp,
      isCombat: template.isCombat,
      isUnlocked: parsedSkill?.unlocked ?? true,
      hasMastery: template.hasMastery,
      baseInterval: template.baseIntervalMs,
      ...(template.baseStunIntervalMs !== undefined ? { baseStunInterval: template.baseStunIntervalMs } : {}),
      ...(template.itemChance !== undefined ? { itemChance: template.itemChance } : {}),
      ...(template.masteryModifiedIntervalMs !== undefined
        ? { masteryModifiedInterval: template.masteryModifiedIntervalMs }
        : {}),
      modQuery: { skillId: template.id, realmId: realm.id } satisfies ModifierQuery,
      getCurrencyModifierQuery,
      getActionModifierQuery,
      modifyInterval: (baseIntervalMs: number, action: unknown) => {
        const query = getActionModifierQuery(action);
        return modifyInterval(
          baseIntervalMs,
          modifiers.getValue("melvorD:skillInterval", query) as number,
          modifiers.getValue("melvorD:flatSkillInterval", query) as number,
          (modifiers.halveSkillInterval as number) > 0
        );
      },
      actions: { allObjects: actions },
      actionMastery,
      _masteryPoolXP: new Map<unknown, number>([[realm, poolXp]]),
      totalUnlockedMasteryActionsInRealm: new Map<unknown, number>([[realm, unlockedActions]]),
      getBaseMasteryPoolCap: () => basePoolCap,
      getMasteryPoolCap: () => basePoolCap,
      getTrueTotalMasteryActionsInRealm: () => totalActions,
      getTotalCurrentMasteryLevelInRealm: () => currentMasteryLevels,
      getMasteryPoolBonusesInRealm: () =>
        template.poolBonuses.map((bonus) => ({
          percent: bonus.percent,
          modifiers: toRawModifiers(bonus.modifiers),
        })),
      ...(categories ? { categories } : {}),
    };
    if (template.id === "melvorD:Agility") {
      virtualSkill.getCurrencyModifier = (currency: { modQuery: ModifierQuery }, obstacle: { id: string }) => {
        const query = getCurrencyModifierQuery(currency, obstacle);
        const gain = modifiers.getValue("melvorD:currencyGain", query);
        const traps = modifiers.getValue("melvorD:currencyGainFromNegativeObstacles", query);
        if (!traps) return gain;
        const effects = catalog.allAgilityObstacleModifiers?.[obstacle.id]
          ?? catalog.data.agilityObstacles.find((o) => o.base.id === obstacle.id)?.base.modifiers;
        return effects?.some((effect) => {
          const inverted = obstacleModifierInverted[effect.modifierId];
          return inverted !== undefined && inverted !== (effect.value < 0);
        }) ? gain + traps : gain;
      };
    }
    const ctor = function SkillCtor(): void {};
    Object.defineProperty(ctor, "baseInterval", { value: template.baseIntervalMs });
    Object.defineProperty(virtualSkill, "constructor", { value: ctor, configurable: true });
    skills.push(virtualSkill);
  }
  return skills;
}

function buildAstrology(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  modifiers: ModifierTableLike
): Record<string, unknown> {
  const astroSkill = parsed.skills["melvorD:Astrology"];
  const masteryRecord = astroSkill?.mastery?.actionMastery ?? {};
  const purchasedActions = new Map<string, { standardModsBought?: number[]; uniqueModsBought?: number[] }>();
  const specific = astroSkill?.skillSpecific as
    | { actions?: Array<{ recipe?: string; standardModsBought?: number[]; uniqueModsBought?: number[] }> }
    | undefined;
  for (const entry of specific?.actions ?? []) {
    if (entry.recipe) purchasedActions.set(entry.recipe, entry);
  }

  const actionMastery = new Map<unknown, { level: number }>();
  const actions = catalog.astrologyTemplates.map((template) => {
    const bought = purchasedActions.get(template.id);
    const makeSlot = (slot: (typeof template.standardModifiers)[number], index: number, counts: number[]) => ({
      maxCount: slot.maxCount,
      timesBought: counts[index] ?? 0,
      costs: slot.costs.map((quantity) => ({ quantity })),
      unlockRequirements: [{ level: slot.unlockMasteryLevel }],
      stats: {
        describePlain: () => slot.description ?? "",
        modifiers: toRawModifiers(slot.modifiers),
      },
    });
    const constellation: Record<string, unknown> = {
      id: template.id,
      namespace: template.id.split(":")[0],
      name: template.name,
      level: template.level,
      skills: template.skillIds.map((id) => ({ id })),
      standardModifiers: template.standardModifiers.map((slot, index) =>
        makeSlot(slot, index, bought?.standardModsBought ?? [])
      ),
      uniqueModifiers: template.uniqueModifiers.map((slot, index) =>
        makeSlot(slot, index, bought?.uniqueModsBought ?? [])
      ),
    };
    const masteryXp = masteryRecord[template.id] ?? 0;
    actionMastery.set(constellation, { level: Math.min(99, Math.max(1, xpToLevel(masteryXp))) });
    return constellation;
  });

  const baseChances = catalog.astrologyBaseRandomItemChances ?? {};
  const itemQuery = (item: unknown): ModifierQuery => {
    const itemId = asRecord(item)?.id;
    return {
      skillId: "melvorD:Astrology",
      ...(typeof itemId === "string" ? { itemId } : {}),
    };
  };
  return {
    actions: { allObjects: actions },
    actionMastery,
    getRandomItemChance: (item: unknown) => {
      const itemId = asRecord(item)?.id;
      const base = typeof itemId === "string" ? (baseChances[itemId] ?? 0) : 0;
      return base + (modifiers.getValue("melvorD:randomProductChance", itemQuery(item)) as number);
    },
    getItemModifierQuery: itemQuery,
    getDoublingChance: (action: unknown) => {
      const actionId = asRecord(action)?.id;
      const query: ModifierQuery = {
        skillId: "melvorD:Astrology",
        realmId: DEFAULT_REALM_ID,
        ...(typeof actionId === "string" ? { actionId } : {}),
      };
      const raw =
        (modifiers.globalItemDoublingChance as number) +
        (modifiers.getValue("melvorD:skillItemDoublingChance", query) as number);
      return Math.max(0, Math.min(100, raw));
    },
    modifiers,
  };
}

function buildCooking(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  modifiers: ModifierTableLike
): Record<string, unknown> {
  const baseSuccess = catalog.cookingBaseSuccessChance ?? 70;
  const queryFor = (recipe: unknown): ModifierQuery => {
    const recipeRecord = asRecord(recipe);
    const recipeId = recipeRecord?.id;
    const categoryId = asRecord(recipeRecord?.category)?.id;
    return {
      skillId: "melvorD:Cooking",
      realmId: DEFAULT_REALM_ID,
      ...(typeof recipeId === "string" ? { actionId: recipeId } : {}),
      ...(typeof categoryId === "string" ? { categoryId } : {}),
    };
  };
  return {
    getRecipeSuccessChance: (recipe: unknown) => {
      const chance =
        baseSuccess + (modifiers.getValue("melvorD:successfulCookChance", queryFor(recipe)) as number);
      const cap = 100 + (modifiers.getValue("melvorD:cookingSuccessCap") as number);
      return Math.max(0, Math.min(cap, chance));
    },
    getRecipePerfectChance: (recipe: unknown) => {
      if (parsed.settings.enablePerfectCooking === false) return 0;
      const chance = modifiers.getValue("melvorD:perfectCookChance", queryFor(recipe)) as number;
      return Math.max(0, Math.min(100, chance));
    },
  };
}

function buildSummoning(parsed: ParsedSaveFile, catalog: CapeCatalogV2): Record<string, unknown> {
  const summonSkill = parsed.skills["melvorD:Summoning"];
  const specific = summonSkill?.skillSpecific as { marksUnlocked?: Record<string, number> } | undefined;
  const marksUnlocked = specific?.marksUnlocked ?? {};
  const actions = catalog.summoningTemplates.map((template) => ({
    id: template.id,
    namespace: template.id.split(":")[0],
    tier: template.tier,
    level: template.level,
    skills: template.skillIds.map((id) => ({ id })),
    product: template.productItemId ? { id: template.productItemId } : undefined,
  }));
  const synergyOrder = new Map((catalog.synergyOrder ?? []).map((key, index) => [key, index]));
  const synergies = (catalog.data.synergyCatalog ?? [])
    .map((synergy) => ({
      key: synergy.key,
      summons: [
        { id: synergy.familiarAId, namespace: synergy.familiarAId.split(":")[0] },
        { id: synergy.familiarBId, namespace: synergy.familiarBId.split(":")[0] },
      ],
    }))
    .sort((a, b) => (synergyOrder.get(a.key) ?? Number.MAX_SAFE_INTEGER) - (synergyOrder.get(b.key) ?? Number.MAX_SAFE_INTEGER));
  const markLevels = catalog.data.skillCatalog?.summoningMarkLevels ?? [1, 6, 16, 31, 46, 61];
  const markLevelFor = (markId: string): number => {
    const count = marksUnlocked[markId] ?? 0;
    const index = markLevels.findIndex((required) => count < required);
    return index === -1 ? markLevels.length : index;
  };
  const tierById = new Map(catalog.summoningTemplates.map((m) => [m.id, m.tier]));
  return {
    actions: { allObjects: actions },
    synergies,
    getMarkCount: (mark: unknown) => {
      const id = asRecord(mark)?.id;
      return typeof id === "string" ? (marksUnlocked[id] ?? 0) : 0;
    },
    isSynergyUnlocked: (synergy: unknown) => {
      const summons = asRecord(synergy)?.summons as Array<{ id?: string }> | undefined;
      const a = summons?.[0]?.id;
      const b = summons?.[1]?.id;
      if (!a || !b) return false;
      const tierA = tierById.get(a) ?? 0;
      const tierB = tierById.get(b) ?? 0;
      return tierA < markLevelFor(b) && tierB < markLevelFor(a);
    },
  };
}

function buildFarming(parsed: ParsedSaveFile, catalog: CapeCatalogV2): Record<string, unknown> {
  const farmingSkill = parsed.skills["melvorD:Farming"];
  const specific = farmingSkill?.skillSpecific as
    | { plots?: Record<string, { state?: number; planted?: string; compost?: string }> }
    | undefined;
  const plotCategoryById = new Map<string, string>();
  for (const category of Object.keys(catalog.data.farmingCatalog?.categories ?? {})) {
    const cat = catalog.data.farmingCatalog?.categories?.[category];
    if (!cat) continue;
    const crops = (cat as unknown as { crops?: Array<{ id?: string }>; plots?: Array<{ id?: string }> }).crops ?? [];
    for (const crop of crops) if (crop.id) plotCategoryById.set(crop.id, category);
  }
  const categoryFromPlotId = (id: string): string => {
    if (/allotment/i.test(id)) return "melvorD:Allotment";
    if (/herb/i.test(id)) return "melvorD:Herb";
    if (/tree/i.test(id)) return "melvorD:Tree";
    return plotCategoryById.get(id) ?? "";
  };
  const plots = Object.entries(specific?.plots ?? {}).map(([id, plot]) => ({
    id,
    state: plot.state ?? 0,
    category: { id: categoryFromPlotId(id) },
  }));
  return { plots: { allObjects: plots } };
}

function buildTownship(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  modifiers: ModifierTableLike
): Record<string, unknown> {
  const townshipSkill = parsed.skills["melvorD:Township"];
  const specific = townshipSkill?.skillSpecific as
    | {
        townData?: { health?: number };
        tasksCompleted?: string[];
        biomes?: Record<
          string,
          { buildingsBuilt?: Record<string, number>; buildingEfficiency?: Record<string, number> }
        >;
      }
    | undefined;
  const get = (id: string): number => modifiers.getValue(id) as number;

  const completed = new Set(specific?.tasksCompleted ?? []);
  const taskRefById = new Map<string, unknown>();
  for (const rawTask of catalog.data.townshipStatic.tasks as unknown[]) {
    const rec = asRecord(rawTask);
    const id = rec?.id;
    if (typeof id !== "string") continue;
    taskRefById.set(id, rec?.taskRef ?? { id });
  }
  const completedTasks = new Set<unknown>();
  for (const id of completed) {
    const ref = taskRefById.get(id);
    if (ref) completedTasks.add(ref);
  }

  const buildingCounts = new Map<string, number>();
  for (const biome of Object.values(specific?.biomes ?? {})) {
    for (const [id, count] of Object.entries(biome?.buildingsBuilt ?? {})) {
      buildingCounts.set(id, (buildingCounts.get(id) ?? 0) + count);
    }
  }

  const staticBuildings = catalog.townshipBuildings ?? [];
  const buildingById = new Map(staticBuildings.map((b) => [b.id, b]));
  let populationRaw = 0;
  let educationRaw = 0;
  let happinessRaw = 0;
  for (const [biomeId, biomeState] of Object.entries(specific?.biomes ?? {})) {
    const built = biomeState.buildingsBuilt ?? {};
    const efficiencies = biomeState.buildingEfficiency ?? {};
    for (const building of staticBuildings) {
      const count = built[building.id] ?? 0;
      if (count <= 0) continue;
      const provides = building.provides[biomeId];
      if (!provides) continue;
      const chainIds = building.upgradeChainIds.length > 0 ? building.upgradeChainIds : [building.id];
      const chain = chainIds
        .map((id) => buildingById.get(id))
        .filter((b): b is NonNullable<typeof b> => Boolean(b));
      let current = chain[0] ?? building;
      for (let i = 1; i < chain.length; i += 1) {
        const previous = chain[i - 1]!;
        const candidate = chain[i]!;
        if ((built[candidate.id] ?? 0) > 0 || (built[previous.id] ?? 0) === previous.maxUpgrades) {
          current = candidate;
        }
      }
      const efficiency = efficiencies[current.id] ?? 100;
      populationRaw += (count * provides.population * efficiency) / 100;
      educationRaw += (count * provides.education * efficiency) / 100;
      happinessRaw += (count * provides.happiness * efficiency) / 100;
    }
  }
  const health = specific?.townData?.health ?? 100;
  const happiness = happinessRaw + get("melvorD:flatTownshipHappiness");
  const education = Math.floor(educationRaw + get("melvorD:flatTownshipEducation"));
  const townPopulation = Math.floor(
    (populationRaw + get("melvorD:flatTownshipPopulation")) * (1 + happiness / 100)
  );
  const currentPopulation = Math.floor((townPopulation * health) / 100);
  const hallBuilding = { id: "melvorF:Town_Hall" };
  const hallsFullyEfficient = Object.values(specific?.biomes ?? {}).every(
    (biome) => !((biome.buildingsBuilt?.[hallBuilding.id] ?? 0) > 0) ||
      biome.buildingEfficiency?.[hallBuilding.id] === 100
  );
  const taxRate = hallsFullyEfficient
    ? Math.min(catalog.townshipBaseTaxRate + get("melvorD:townshipTaxPerCitizen") +
        (buildingCounts.get(hallBuilding.id) ?? 0) * 10, 80)
    : undefined;
  const gpGainRate = taxRate === undefined ? undefined : Math.floor(
    currentPopulation *
      catalog.townshipGpPerCitizen *
      (taxRate / 100) *
      (1 + get("melvorD:townshipGPProduction") / 100)
  );
  return {
    townData: { health },
    currentPopulation,
    currentEducation: education,
    currentHappiness: happiness,
    taxRate,
    baseXPRate: currentPopulation,
    chanceForPet: catalog.townshipChanceForPet,
    ...(gpGainRate !== undefined ? { getGPGainRate: () => gpGainRate } : {}),
    tasks: {
      completedTasks,
      tasksCompleted: completed.size,
      getTasksCompletedInRealm: () => completed.size,
    },
    buildings: {
      allObjects: [...buildingCounts.keys()].map((id) => ({ id, namespace: id.split(":")[0] })),
      getObjectByID: (id: string) => (id === hallBuilding.id ? hallBuilding : undefined),
    },
    countNumberOfBuildings: (building: unknown) => {
      const id = asRecord(building)?.id;
      return typeof id === "string" ? (buildingCounts.get(id) ?? 0) : 0;
    },
  };
}

function buildFishing(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  modifiers: ModifierTableLike
): Record<string, unknown> {
  const specific = parsed.skills["melvorD:Fishing"]?.skillSpecific as
    | { secretAreaUnlocked?: boolean; selectedAreaFish?: Record<string, string> }
    | undefined;
  const baseAreas = new Map((catalog.fishingAreas ?? []).map((area) => [area.id, area]));
  const areas = (catalog.fishingAreas ?? []).map((area) => ({
    ...area,
    namespace: area.id.split(":")[0] ?? "melvorD",
    fish: (area.fishIds ?? []).map((id) => ({ id })),
    isSecret: Boolean(area.isSecret),
    ...(area.requiredItemId ? { requiredItem: { id: area.requiredItemId } } : {}),
  }));
  const getAreaChances = (area: unknown) => {
    const areaId = asRecord(area)?.id;
    if (typeof areaId !== "string") return undefined;
    const base = baseAreas.get(areaId);
    if (!base) return undefined;
    const selectedFish = specific?.selectedAreaFish?.[areaId];
    const query: ModifierQuery = {
      skillId: "melvorD:Fishing",
      realmId: DEFAULT_REALM_ID,
      ...(typeof selectedFish === "string" ? { actionId: selectedFish } : {}),
    };
    let fish = base.fishChance;
    let special = base.specialChance;
    let junk = base.junkChance;
    const bonusSpecial = modifiers.getValue("melvorD:bonusFishingSpecialChance", query) as number;
    const junkToSpecialShift = Math.max(-special, Math.min(junk, bonusSpecial));
    junk -= junkToSpecialShift;
    special += junkToSpecialShift;
    let remaining = bonusSpecial - junkToSpecialShift;
    const fishToSpecialShiftBonus = Math.max(-special, Math.min(fish, remaining));
    fish -= fishToSpecialShiftBonus;
    special += fishToSpecialShiftBonus;
    const globalShift = modifiers.getValue("melvorD:fishingSpecialChance") as number;
    const shift = Math.max(-special, Math.min(fish, globalShift));
    fish -= shift;
    special += shift;
    if ((modifiers.getValue("melvorD:cannotFishJunk", query) as number) > 0) {
      const junkShift = Math.max(-fish, Math.min(junk, junk));
      junk -= junkShift;
      fish += junkShift;
    }
    return { fish, special, junk };
  };
  return {
    secretAreaUnlocked: Boolean(specific?.secretAreaUnlocked),
    areas: { allObjects: areas },
    getAreaChances,
  };
}

function buildThieving(modifiers: ModifierTableLike): Record<string, unknown> {
  const query: ModifierQuery = { skillId: "melvorD:Thieving" };
  const base = 0.2;
  let chance = base + (modifiers.getValue("melvorD:thievingAreaUniqueChance", query) as number);
  chance *= 1 + (modifiers.getValue("melvorD:thievingAreaUniqueChancePercent", query) as number) / 100;
  return { baseAreaUniqueChance: base, areaUniqueChance: chance };
}

function buildWoodcutting(
  catalog: CapeCatalogV2,
  modifiers: ModifierTableLike,
  itemsById: Map<string, VirtualItem>
): Record<string, unknown> {
  const catalogProducts = catalog.woodcuttingRandomProducts ?? [];
  const productById = new Map(catalogProducts.map((p) => [p.itemId, p]));
  const randomProducts = new Map<unknown, { chance: number; quantity: number; minChance: number }>();
  for (const product of catalogProducts) {
    const existing = itemsById.get(product.itemId);
    const item = existing ?? {
      id: product.itemId,
      namespace: product.itemId.split(":")[0] ?? "melvorD",
      modifiers: [],
      equipmentStats: [],
    };
    randomProducts.set(item, {
      chance: product.chance,
      quantity: product.quantity,
      minChance: product.minChance,
    });
  }
  return {
    randomProducts,
    getRandomProductInfo: (item: unknown) => {
      const itemId = asRecord(item)?.id;
      if (typeof itemId !== "string") return undefined;
      const product = productById.get(itemId);
      const query: ModifierQuery = { skillId: "melvorD:Woodcutting", itemId };
      let chance =
        (modifiers.getValue("melvorD:randomProductChance", query) as number) + (product?.chance ?? 0);
      let quantity =
        (product?.quantity ?? 1) +
        (modifiers.getValue("melvorD:flatBaseRandomProductQuantity", query) as number);
      const minChance = product?.minChance ?? 0;
      chance = Math.max(minChance, Math.min(100, chance));
      quantity = Math.max(1, quantity);
      return { chance, quantity };
    },
  };
}

function buildCompletion(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  skills: Record<string, unknown>[]
): Record<string, unknown> {
  const progress = (current: number, maximum: number) => ({
    currentCount: { getCompValue: () => current },
    maximumCount: { getCompValue: () => maximum },
  });

  let skillLevelsCurrent = 0;
  for (const skill of skills) {
    const level = asRecord(skill)?.level;
    if (typeof level === "number") skillLevelsCurrent += level;
  }
  const skillLevelsMax = catalog.skillTemplates.length * 99;

  let masteryCurrent = 0;
  let masteryMax = 0;
  for (const template of catalog.skillTemplates) {
    const parsedMastery = parsed.skills[template.id]?.mastery?.actionMastery ?? {};
    const storedByNamespace: Record<string, number> = {};
    for (const [actionId, xp] of Object.entries(parsedMastery)) {
      const ns = actionId.split(":")[0];
      if (ns !== "melvorD" && ns !== "melvorF") continue;
      storedByNamespace[ns] = (storedByNamespace[ns] ?? 0) + 1;
      masteryCurrent += Math.min(99, Math.max(1, xpToLevel(xp)));
    }
    for (const ns of ["melvorD", "melvorF"]) {
      const total = template.totalMasteryActionsByNamespace?.[ns] ?? 0;
      masteryMax += total * 99;
      masteryCurrent += Math.max(0, total - (storedByNamespace[ns] ?? 0));
    }
  }

  const itemsCurrent = catalog.data.items.filter(
    (item) => (parsed.stats.items[item.id]?.TimesFound ?? 0) > 0
  ).length;
  const monstersCurrent = catalog.data.monsters.filter(
    (monster) => (parsed.stats.monsters[monster.base.id]?.KilledByPlayer ?? 0) > 0
  ).length;
  const ownedPets = new Set(parsed.pets ?? []);
  const petsCurrent = catalog.data.pets.filter((pet) => ownedPets.has(pet.base.id)).length;
  const itemsMax = catalog.data.items.length;
  const monstersMax = catalog.data.monsters.length;
  const petsMax = catalog.data.pets.length;
  const ratio = (current: number, max: number): number => (max > 0 ? current / max : 1);
  const totalPercent =
    ((ratio(skillLevelsCurrent, skillLevelsMax) +
      ratio(masteryCurrent, masteryMax) +
      ratio(itemsCurrent, itemsMax) +
      ratio(monstersCurrent, monstersMax) +
      ratio(petsCurrent, petsMax)) *
      100) /
    5;

  return {
    skillLevelProgress: progress(skillLevelsCurrent, skillLevelsMax),
    masteryProgress: progress(masteryCurrent, masteryMax),
    itemProgress: progress(itemsCurrent, itemsMax),
    monsterProgress: progress(monstersCurrent, monstersMax),
    petProgress: progress(petsCurrent, petsMax),
    totalProgressBaseGame: totalPercent,
  };
}

function buildEquipment(
  parsed: ParsedSaveFile,
  itemLookup: (id: string) => VirtualItem
): {
  equipment: Record<string, unknown>;
  equipmentSets: Array<Record<string, unknown>>;
  activeEquipped: VirtualItem[];
} {
  const setIndex = parsed.combat.player.equipmentSet ?? 0;
  const activeSet = parsed.combat.player.equipmentSets[setIndex] ?? parsed.combat.player.equipmentSets[0];
  const toEquippedArray = (equipment: ParsedSaveFile["combat"]["player"]["equipmentSets"][number]["equipment"]) =>
    equipment.map((slot) => {
      if (!slot.equipped || !slot.item) return { isEmpty: true };
      const item = itemLookup(slot.item);
      return {
        isEmpty: false,
        providesStats: slot.slot !== "melvorD:Passive",
        item,
      };
    });
  const activeEquippedAll = (activeSet?.equipment ?? [])
    .filter((slot) => slot.equipped && slot.item)
    .map((slot) => itemLookup(slot.item!));
  const activeEquipped = (activeSet?.equipment ?? [])
    .filter((slot) => slot.equipped && slot.item && slot.slot !== "melvorD:Passive")
    .map((slot) => itemLookup(slot.item!));
  const equipmentSets = parsed.combat.player.equipmentSets.map((set) => ({
    equipment: { equippedArray: toEquippedArray(set.equipment) },
  }));
  const equipment = {
    equippedArray: toEquippedArray(activeSet?.equipment ?? []),
    checkForItem: (item: unknown) => {
      const id = asRecord(item)?.id;
      return typeof id === "string" && activeEquippedAll.some((eq) => eq.id === id);
    },
  };
  return { equipment, equipmentSets, activeEquipped };
}

function buildCombatPlayer(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
  itemLookup: (id: string) => VirtualItem,
  modifiers: ModifierTableLike,
  skillsById: Map<string, Record<string, unknown>>
): Record<string, unknown> {
  const { equipment, equipmentSets } = buildEquipment(parsed, itemLookup);
  const setIndex = parsed.combat.player.equipmentSet ?? 0;
  const activeSet = parsed.combat.player.equipmentSets[setIndex] ?? parsed.combat.player.equipmentSets[0];
  const activeSlots = activeSet?.equipment ?? [];
  const allEquipment = catalog.allItemEquipment ?? {};
  const get = (id: string, query?: ModifierQuery): number => modifiers.getValue(id, query) as number;
  const apply = (value: number, pct: number): number => Math.floor(value * (1 + pct / 100));
  const numberMultiplier = 10;

  const weaponExtra = resolveEquippedWeapon(activeSlots, allEquipment);
  const is2H = weaponExtra?.is2H ?? (weaponExtra?.occupiesSlots ?? []).includes("melvorD:Shield");
  const twoHandModifier = is2H ? 2 : 1;
  const attackType = weaponExtra?.attackType ?? "melee";

  const eqStats: Record<string, number> = {};
  for (const slot of activeSlots) {
    if (!slot.equipped || !slot.item) continue;
    if (slot.slot === "melvorD:Passive") continue;
    if (is2H && slot.slot === "melvorD:Shield") continue;
    const extra = allEquipment[slot.item];
    for (const stat of extra?.stats ?? []) {
      if (stat.key === "resistance" && stat.damageTypeId && stat.damageTypeId !== "melvorD:Normal") continue;
      eqStats[stat.key] = (eqStats[stat.key] ?? 0) + stat.value;
    }
  }

  const hiddenLevels = (skillId: string): number => {
    const skill = skillsById.get(skillId);
    if (!skill) return 0;
    const query: ModifierQuery = { skillId };
    const level = typeof skill.level === "number" ? skill.level : 1;
    return (
      Math.floor((level * get("melvorD:flatHiddenSkillLevelPer2Levels", query)) / 2) +
      Math.floor((level * get("melvorD:flatHiddenSkillLevelPer3Levels", query)) / 3) +
      Math.floor((get("melvorD:flatHiddenSkillLevelBasedOnLevels", query) / 100) * level) +
      get("melvorD:flatHiddenSkillLevel", query)
    );
  };
  const effectiveLevel = (skillId: string): number => {
    const skill = skillsById.get(skillId);
    const base = typeof skill?.level === "number" ? skill.level : 1;
    return base + hiddenLevels(skillId);
  };
  const levels = {
    hitpoints: effectiveLevel("melvorD:Hitpoints"),
    attack: effectiveLevel("melvorD:Attack"),
    strength: effectiveLevel("melvorD:Strength"),
    defence: effectiveLevel("melvorD:Defence"),
    ranged: effectiveLevel("melvorD:Ranged"),
    magic: effectiveLevel("melvorD:Magic"),
  };

  // Attack interval
  let attackInterval = eqStats.attackSpeed || 4000;
  const intervalModifier =
    get("melvorD:attackInterval") +
    get(
      attackType === "melee"
        ? "melvorD:meleeAttackInterval"
        : attackType === "ranged"
          ? "melvorD:rangedAttackInterval"
          : "melvorD:magicAttackInterval"
    );
  attackInterval = apply(attackInterval, intervalModifier) + get("melvorD:flatAttackInterval");
  if (get("melvorD:halveAttackInterval") > 0) attackInterval /= 2;
  attackInterval = Math.max(250, Math.floor(attackInterval / 50) * 50);

  // Max HP
  let maxHitpoints = numberMultiplier * levels.hitpoints;
  maxHitpoints += numberMultiplier * get("melvorD:flatMaxHitpoints");
  maxHitpoints = apply(maxHitpoints, get("melvorD:maxHitpoints", { damageTypeId: "melvorD:Normal" }));
  maxHitpoints = Math.max(numberMultiplier, maxHitpoints);

  // Accuracy
  let accuracyBonus = 0;
  let accuracyBonusPct = 0;
  if (attackType === "melee") {
    const styleKey =
      parsed.combat.player.meleeType === "melvorD:Block"
        ? "blockAttackBonus"
        : parsed.combat.player.meleeType === "melvorD:Slash"
          ? "slashAttackBonus"
          : "stabAttackBonus";
    const flatId =
      styleKey === "blockAttackBonus"
        ? "melvorD:flatBlockAttackBonus"
        : styleKey === "slashAttackBonus"
          ? "melvorD:flatSlashAttackBonus"
          : "melvorD:flatStabAttackBonus";
    accuracyBonus = (eqStats[styleKey] ?? 0) + get(flatId);
    if (styleKey === "slashAttackBonus") accuracyBonusPct += get("melvorD:slashAttackBonus");
    accuracyBonus += get("melvorD:flatMeleeAccuracyBonusPerAttackInterval") * Math.floor(attackInterval / 100) * twoHandModifier;
  } else if (attackType === "ranged") {
    accuracyBonus = (eqStats.rangedAttackBonus ?? 0) + get("melvorD:flatRangedAttackBonus");
    accuracyBonus += get("melvorD:flatRangedAccuracyBonusPerAttackInterval") * Math.floor(attackInterval / 100) * twoHandModifier;
  } else {
    accuracyBonus = (eqStats.magicAttackBonus ?? 0) + get("melvorD:flatMagicAttackBonus");
    accuracyBonus += get("melvorD:flatMagicAccuracyBonusPerAttackInterval") * Math.floor(attackInterval / 100) * twoHandModifier;
  }
  accuracyBonus = apply(accuracyBonus, accuracyBonusPct);
  const accuracyEffective =
    attackType === "melee" ? levels.attack : attackType === "ranged" ? levels.ranged : levels.magic;
  let accuracy = (accuracyEffective + 9) * (accuracyBonus + 64);
  const accuracyModifier =
    get("melvorD:accuracyRating") +
    get(
      attackType === "melee"
        ? "melvorD:meleeAccuracyRating"
        : attackType === "ranged"
          ? "melvorD:rangedAccuracyRating"
          : "melvorD:magicAccuracyRating"
    ) +
    (attackType === "melee"
      ? get("melvorD:meleeAccuracyMaxHitPer8Strength") * Math.floor(levels.strength / 8)
      : 0) +
    (attackType === "melee" && is2H ? get("melvorD:meleeAccuracyRatingWith2H") : 0);
  accuracy = apply(accuracy, accuracyModifier);

  // Evasion
  const globalEvasion = get("melvorD:evasion");
  const defenceBonus = (key: string, flatId: string): number =>
    (eqStats[key] ?? 0) + get(flatId) + (is2H ? get("melvorD:evasionWith2HWeapon") : 0) + globalEvasion;
  const evasionMelee = apply(
    (levels.defence + 9) * (defenceBonus("meleeDefenceBonus", "melvorD:flatMeleeDefenceBonus") + 64),
    get("melvorD:meleeEvasion")
  );
  const evasionRanged = apply(
    (levels.defence + 9) * (defenceBonus("rangedDefenceBonus", "melvorD:flatRangedDefenceBonus") + 64),
    get("melvorD:rangedEvasion")
  );
  const magicEffectiveDefence = Math.floor(levels.defence * 0.3 + levels.magic * 0.7);
  const evasionMagic = apply(
    (magicEffectiveDefence + 9) * (defenceBonus("magicDefenceBonus", "melvorD:flatMagicDefenceBonus") + 64),
    get("melvorD:magicEvasion")
  );

  // Max hit
  let strengthBonus = 0;
  let strengthBonusPct = 0;
  if (attackType === "melee") {
    strengthBonus = (eqStats.meleeStrengthBonus ?? 0) + get("melvorD:flatMeleeStrengthBonus");
    strengthBonus += get("melvorD:flatMeleeStrengthBonusPerAttackInterval") * Math.floor(attackInterval / 100) * twoHandModifier;
    strengthBonusPct = get("melvorD:meleeStrengthBonus") + (is2H ? get("melvorD:meleeStrengthBonusWith2HWeapon") : 0);
  } else if (attackType === "ranged") {
    strengthBonus = (eqStats.rangedStrengthBonus ?? 0) + get("melvorD:flatRangedStrengthBonus");
    strengthBonus += get("melvorD:flatRangedStrengthBonusPerAttackInterval") * Math.floor(attackInterval / 100) * twoHandModifier;
    strengthBonusPct =
      get("melvorD:rangedStrengthBonus") +
      get("melvorD:rangedStrengthBonusPer8Ranged") * Math.floor(levels.ranged / 8) +
      (is2H ? get("melvorD:rangedStrengthBonusWith2HWeapon") : 0);
  } else {
    strengthBonus = eqStats.magicDamageBonus ?? 0;
    strengthBonusPct = get("melvorD:magicDamageBonus") + (is2H ? get("melvorD:magicDamageBonusWith2HWeapon") : 0);
  }
  strengthBonus = apply(strengthBonus, strengthBonusPct);
  const strengthLevel =
    attackType === "melee" ? levels.strength : attackType === "ranged" ? levels.ranged : levels.magic;
  const strengthEffective = strengthLevel + 9;
  const spellId = activeSet?.spells?.spell;
  const spellTemplate = spellId
    ? (catalog.data.combatCatalog?.spells ?? []).find((spell) => spell.id === spellId)
    : undefined;
  const attackSpell = spellTemplate
    ? {
        id: spellTemplate.id,
        maxHit: spellTemplate.maxHit,
        allowDamageModifiers: spellTemplate.allowDamageModifiers !== false,
        spellbook: { allowDamageModifiers: spellTemplate.allowDamageModifiers !== false },
      }
    : undefined;
  let baseMaxHit: number;
  if (attackType === "magic") {
    if (!attackSpell) {
      baseMaxHit = 0;
    } else if (!attackSpell.spellbook.allowDamageModifiers) {
      baseMaxHit = Math.round(numberMultiplier * attackSpell.maxHit);
    } else {
      let magicDamageBonus = eqStats.magicDamageBonus ?? 0;
      const magicDamageModifier =
        get("melvorD:magicDamageBonus") + (is2H ? get("melvorD:magicDamageBonusWith2HWeapon") : 0);
      magicDamageBonus = apply(magicDamageBonus, magicDamageModifier);
      baseMaxHit = Math.floor(
        numberMultiplier *
          attackSpell.maxHit *
          (1 + magicDamageBonus / 100) *
          (1 + (levels.magic + 1) / 200)
      );
    }
  } else {
    baseMaxHit = Math.floor(
      numberMultiplier *
        (1.3 + strengthEffective / 10 + strengthBonus / 80 + (strengthEffective * strengthBonus) / 640)
    );
  }
  let maxHitModifier =
    get("melvorD:maxHit") +
    get(
      attackType === "melee"
        ? "melvorD:meleeMaxHit"
        : attackType === "ranged"
          ? "melvorD:rangedMaxHit"
          : "melvorD:magicMaxHit"
    ) +
    (attackType === "melee"
      ? get("melvorD:meleeAccuracyMaxHitPer8Strength") * Math.floor(levels.strength / 8)
      : 0);
  const flatMaxHitModifier =
    get("melvorD:flatMaxHit") +
    get(
      attackType === "melee"
        ? "melvorD:flatMeleeMaxHit"
        : attackType === "ranged"
          ? "melvorD:flatRangedMaxHit"
          : "melvorD:flatMagicMaxHit"
    );
  let maxHit = apply(baseMaxHit, maxHitModifier) + numberMultiplier * flatMaxHitModifier;
  maxHit = Math.max(maxHit, 1);

  // Min hit
  const minHitPct = get("melvorD:minHitBasedOnMaxHit");
  let minHit = 1 + Math.floor((maxHit * minHitPct) / 100);
  minHit += numberMultiplier * get("melvorD:flatMinHit");
  minHit = Math.max(1, Math.min(maxHit, minHit));

  // Damage reduction (Normal damage type)
  let resistance = eqStats.resistance ?? 0;
  resistance += get("melvorD:flatResistance", { damageTypeId: "melvorD:Normal" });
  resistance = Math.max(0, Math.min(catalog.normalResistanceCapPct, resistance));

  // Active prayers / aura / summoning synergy for passive modifier subtraction.
  const activePrayers = (activeSet?.prayers ?? []).map((prayerId) => ({
    id: prayerId,
    stats: { modifiers: toRawModifiers(catalog.prayerModifiers[prayerId]) },
  }));
  const auraId = activeSet?.spells?.aura;
  const auraTemplate = auraId
    ? (catalog.data.combatCatalog?.auroras ?? []).find((a) => a.id === auraId)
    : undefined;
  const spellSelection = {
    ...(attackSpell ? { attack: attackSpell } : {}),
    ...(auraId
      ? { aurora: { id: auraId, stats: { modifiers: toRawModifiers(auraTemplate?.modifiers) } } }
      : {}),
  };
  const synergy = getActiveSummoningSynergy(parsed, catalog);
  const activeSummoningSynergy = synergy
    ? { summons: synergy.familiarIds.map((id) => ({ id })), modifiers: toRawModifiers(synergy.modifiers) }
    : undefined;

  const passiveSlotUnlocked = (parsed.combat.event.dungeonCompletions["melvorF:Into_the_Mist"] ?? 0) > 0;

  const stats = {
    maxHitpoints,
    getResistance: () => resistance,
    attackInterval,
    accuracy,
    minHit,
    maxHit,
    evasion: { melee: evasionMelee, ranged: evasionRanged, magic: evasionMagic },
  };

  return {
    equipment,
    equipmentSets,
    stats,
    attackType,
    prayerPoints: parsed.combat.player.prayerPoints ?? 0,
    activePrayers,
    spellSelection,
    ...(activeSummoningSynergy ? { activeSummoningSynergy } : {}),
    isEquipmentSlotUnlocked: (slot: unknown) =>
      asRecord(slot)?.id === "melvorD:Passive" ? passiveSlotUnlocked : true,
    getCurrentSynergy: () => activeSummoningSynergy,
  };
}

function buildBankQty(parsed: ParsedSaveFile): Map<string, number> {
  const quantities = new Map<string, number>();
  const add = (record: Record<string, number> | undefined): void => {
    for (const [id, qty] of Object.entries(record ?? {})) {
      if (typeof qty === "number" && Number.isFinite(qty)) {
        quantities.set(id, (quantities.get(id) ?? 0) + qty);
      }
    }
  };
  for (const tab of parsed.bank.tabs ?? []) add(tab);
  return quantities;
}

export function buildSnapshotFromSave(parsed: ParsedSaveFile, catalog: CapeCatalogV2): CompletionSnapshot {
  const hydrated = hydrateCatalog(catalog);
  const activeModifiers = collectActiveModifiers(parsed, catalog);
  const modifiers = createModifierTable(activeModifiers);
  const realm = DEFAULT_REALM;

  const allItems = catalog.allItemModifiers ?? {};
  const itemLookup = (id: string): VirtualItem => {
    const extra = allItems[id];
    if (extra) {
      return {
        id,
        namespace: id.split(":")[0] ?? "melvorD",
        name: extra.name,
        modifiers: toRawModifiers(extra.modifiers),
        equipmentStats: [],
      };
    }
    const tpl = catalog.data.items.find((item) => item.id === id);
    return {
      id,
      namespace: id.split(":")[0] ?? "melvorD",
      name: tpl?.name,
      modifiers: toRawModifiers(tpl?.modifiers),
      equipmentStats: [],
    };
  };
  const virtualItemsById = new Map<string, VirtualItem>();
  for (const item of catalog.data.items) {
    const extra = allItems[item.id];
    virtualItemsById.set(item.id, {
      id: item.id,
      namespace: item.id.split(":")[0] ?? "melvorD",
      name: item.name,
      modifiers: toRawModifiers(extra?.modifiers ?? item.modifiers),
      equipmentStats: [],
    });
  }
  for (const [id, extra] of Object.entries(allItems)) {
    if (virtualItemsById.has(id)) continue;
    virtualItemsById.set(id, {
      id,
      namespace: id.split(":")[0] ?? "melvorD",
      name: extra.name,
      modifiers: toRawModifiers(extra.modifiers),
      equipmentStats: [],
    });
  }

  const purchasedIds = parsed.shop?.itemsPurchased ?? {};
  const skills = buildVirtualSkills(parsed, catalog, realm, modifiers, purchasedIds);
  const skillsById = new Map<string, Record<string, unknown>>();
  for (const skill of skills) {
    const id = asRecord(skill)?.id;
    if (typeof id === "string") skillsById.set(id, skill);
  }
  const astro = buildAstrology(parsed, catalog, modifiers);
  const cooking = buildCooking(parsed, catalog, modifiers);
  const summoning = buildSummoning(parsed, catalog);
  const farming = buildFarming(parsed, catalog);
  const township = buildTownship(parsed, catalog, modifiers);
  const completion = buildCompletion(parsed, catalog, skills);
  const combatPlayer = buildCombatPlayer(parsed, catalog, itemLookup, modifiers, skillsById);
  const fishing = buildFishing(parsed, catalog, modifiers);
  const thieving = buildThieving(modifiers);
  const woodcutting = buildWoodcutting(catalog, modifiers, virtualItemsById);
  const bankQty = buildBankQty(parsed);

  const activePotions = new Map<unknown, { item: { id: string; stats?: { modifiers: Record<string, unknown>[] } }; charges: number }>();
  for (const [skillId, active] of Object.entries(parsed.potions?.active ?? {})) {
    const skillObj = skills.find((s) => asRecord(s)?.id === skillId);
    // The simulator replaces the combat potion. Supply its applied stats so the snapshot can subtract them.
    const stats = skillId === "melvorD:Combat" && active.charges > 0
      ? { modifiers: toRawModifiers(allItems[active.item]?.statModifiers ?? catalog.itemStatModifiers[active.item]) }
      : undefined;
    activePotions.set(skillObj ?? { id: skillId }, { item: { id: active.item, stats }, charges: active.charges });
  }

  const upgradesPurchased = new Map<unknown, number>();
  for (const [id, count] of Object.entries(parsed.shop?.itemsPurchased ?? {})) {
    upgradesPurchased.set({ id }, count);
  }

  const agilitySpecific = parsed.skills["melvorD:Agility"]?.skillSpecific as
    | {
        courses?: Record<string, { builtObstacles?: Record<string, string>; builtPillars?: Record<string, string> }>;
        obstacleBuildCount?: Record<string, number>;
      }
    | undefined;
  const course = agilitySpecific?.courses?.[realm.id];
  const builtObstacles = new Map<unknown, { id: string }>();
  const obstacleOrder = new Map((catalog.allAgilityObstacleOrder ?? []).map((id, index) => [id, index]));
  const builtObstacleIds = Object.values(course?.builtObstacles ?? {}).sort(
    (a, b) =>
      (obstacleOrder.get(a) ?? Number.MAX_SAFE_INTEGER) -
      (obstacleOrder.get(b) ?? Number.MAX_SAFE_INTEGER)
  );
  for (const id of builtObstacleIds) builtObstacles.set(id, { id });
  const builtPillars = new Map<unknown, { id: string }>();
  for (const id of Object.values(course?.builtPillars ?? {})) builtPillars.set(id, { id });
  const costCap = (modifiers.getValue("melvorD:agilityItemCostReductionCanReach100") as number) > 0 ? 100 : 95;
  const agilityQuery = (actionId: string, currencyId?: string): ModifierQuery => ({
    skillId: "melvorD:Agility",
    actionId,
    realmId: DEFAULT_REALM_ID,
    ...(currencyId ? { currencyId } : {}),
  });
  const costResult = (gp: number, sc: number, items: Array<{ itemId: string; quantity: number }>) => ({
    getCurrencyQuantityArray: () =>
      [
        { currency: { id: "melvorD:GP" }, quantity: gp },
        ...(sc > 0 ? [{ currency: { id: "melvorD:SlayerCoins" }, quantity: sc }] : []),
      ],
    getItemQuantityArray: () =>
      items.map((entry) => ({ item: { id: entry.itemId }, quantity: entry.quantity })),
  });
  const agility = {
    courses: new Map<unknown, { builtObstacles: Map<unknown, { id: string }>; builtPillars: Map<unknown, { id: string }> }>([
      [realm, { builtObstacles, builtPillars }],
    ]),
    activeCourse: { builtObstacles, builtPillars },
    getObstacleBuildCosts: (obsRef: unknown) => {
      const id = asRecord(obsRef)?.id;
      if (typeof id !== "string") return costResult(0, 0, []);
      const template = catalog.data.agilityObstacles.find((o) => o.base.id === id);
      if (!template) return costResult(0, 0, []);
      const buildCount = agilitySpecific?.obstacleBuildCount?.[id] ?? 0;
      const query = agilityQuery(id);
      const gpModifier = Math.max(
        -costCap,
        (modifiers.getValue("melvorD:agilityObstacleCost", query) as number) +
          (modifiers.getValue("melvorD:agilityObstacleCurrencyCost", agilityQuery(id, "melvorD:GP")) as number)
      );
      const scModifier = Math.max(
        -costCap,
        (modifiers.getValue("melvorD:agilityObstacleCost", query) as number) +
          (modifiers.getValue("melvorD:agilityObstacleCurrencyCost", agilityQuery(id, "melvorD:SlayerCoins")) as number)
      );
      const itemModifier = Math.max(
        -costCap,
        (modifiers.getValue("melvorD:agilityObstacleCost", query) as number) +
          (modifiers.getValue("melvorD:agilityObstacleItemCost", query) as number) -
          4 * Math.min(buildCount, 10)
      );
      const gp = Math.floor(template.fallbackGpCost * (1 + gpModifier / 100));
      const sc = Math.floor(template.fallbackScCost * (1 + scModifier / 100));
      const items = template.fallbackItemCosts.flatMap((item) => {
        const quantity = Math.floor(item.quantity * (1 + itemModifier / 100));
        return quantity > 0 ? [{ itemId: item.itemId, quantity }] : [];
      });
      return costResult(gp, sc, items);
    },
    getPillarBuildCosts: (pillarRef: unknown) => {
      const id = asRecord(pillarRef)?.id;
      if (typeof id !== "string") return costResult(0, 0, []);
      const template = catalog.data.agilityPillars.find((p) => p.base.id === id);
      if (!template) return costResult(0, 0, []);
      const query = agilityQuery(id);
      const amountModifier = (modifiers.getValue("melvorD:agilityPillarCost", query) as number);
      const gp = Math.floor(template.fallbackGpCost * (1 + amountModifier / 100));
      const items = template.fallbackItemCosts.flatMap((item) => {
        const quantity = Math.floor(item.quantity * (1 + amountModifier / 100));
        return quantity > 0 ? [{ itemId: item.itemId, quantity }] : [];
      });
      return costResult(gp, 0, items);
    },
  };


  const currentGamemode = catalog.gamemodes.find((g) => g.id === parsed.gameMode) ?? {
    id: parsed.gameMode,
    name: parsed.gameMode,
    isPermaDeath: false,
    combatTriangleType: "Standard",
  };
  const activeNamespaces = new Set(parsed.header.activeNamespaces ?? []);

  const bankSlotNextCost = (bought: number): number => {
    const level = bought + 2;
    const cost = Math.floor((2654570 * 50 * level) / Math.pow(142015, 163 / (120 + level)));
    return cost < 5_000_000 ? cost : 5_000_000;
  };
  const shopCatalog = (hydrated.shopCatalog ?? []).map((entry) => {
    const bought = purchasedIds[entry.id] ?? 0;
    const withBought = bought > 0 ? { ...entry, timesBought: bought } : { ...entry };
    return entry.id === "melvorD:Extra_Bank_Slot"
      ? { ...withBought, gpCost: bankSlotNextCost(bought) }
      : withBought;
  });
  const catalogForCapture: StaticBaseCatalog = { ...hydrated, shopCatalog };

  const gameLike: Record<string, unknown> = {
    currentGamemode: {
      id: currentGamemode.id,
      name: currentGamemode.name,
      isPermaDeath: currentGamemode.isPermaDeath,
      combatTriangleType: currentGamemode.combatTriangleType,
    },
    registeredNamespaces: { hasNamespace: (ns: string) => activeNamespaces.has(ns) || activeNamespaces.has(ns.replace(/^melvor/, "")) },
    defaultRealm: realm,
    gp: { amount: parsed.header.gp, modQuery: { currencyId: "melvorD:GP" } satisfies ModifierQuery },
    slayerCoins: {
      amount: parsed.currencies["melvorD:SlayerCoins"]?.quantity ?? 0,
      modQuery: { currencyId: "melvorD:SlayerCoins" } satisfies ModifierQuery,
    },
    modifiers,
    skills: { allObjects: skills },
    items: {
      allObjects: [...virtualItemsById.values()],
      getObjectByID: (id: string) => virtualItemsById.get(id),
    },
    combat: {
      player: combatPlayer,
      getDungeonCompleteCount: (dungeon: unknown) => {
        const id = asRecord(dungeon)?.id;
        return typeof id === "string" ? (parsed.combat.event.dungeonCompletions[id] ?? 0) : 0;
      },
    },
    equipmentSlots: {
      getObjectByID: (id: string) => ({ id }),
    },
    normalDamage: {
      resistancCap: catalog.normalResistanceCapPct,
      modQuery: { damageTypeId: "melvorD:Normal" } satisfies ModifierQuery,
    },
    slayerAreas: {
      allObjects: [{ id: "melvorF:SlayerAreas", modQuery: { categoryId: "melvorF:SlayerAreas" } satisfies ModifierQuery }],
    },
    normalCombatTriangleSet: catalog.normalCombatTriangleSet,
    bank: {
      getQty: (item: unknown) => {
        const id = asRecord(item)?.id;
        return typeof id === "string" ? (bankQty.get(id) ?? 0) : 0;
      },
    },
    stats: {
      itemFindCount: (item: unknown) => {
        const id = asRecord(item)?.id;
        if (typeof id !== "string") return 0;
        return parsed.stats.items[id]?.TimesFound ?? 0;
      },
      monsterKillCount: (monster: unknown) => {
        const id = asRecord(monster)?.id;
        if (typeof id !== "string") return 0;
        return parsed.stats.monsters[id]?.KilledByPlayer ?? 0;
      },
    },
    petManager: {
      isPetUnlocked: (pet: unknown) => {
        const id = asRecord(pet)?.id;
        return typeof id === "string" && (parsed.pets ?? []).includes(id);
      },
    },
    shop: { upgradesPurchased },
    potions: { activePotions },
    agility,
    astrology: astro,
    cooking,
    summoning,
    farming,
    township,
    fishing,
    completion,
    thieving,
    woodcutting,
    mining: {},
    herblore: { constructor: { baseInterval: 0 } },
  };

  const snapshot = captureCompletionSnapshot(
    gameLike as unknown as Parameters<typeof captureCompletionSnapshot>[0],
    catalogForCapture
  );
  const rareProbabilities = rareDropProbabilities(catalog, parsed, skills);
  if (rareProbabilities.size > 0) {
    for (const item of Object.values(snapshot.items)) {
      if (!item.sources.some((source) => source.sourceName.startsWith("Skilling rare drop ("))) continue;
      item.sources = item.sources.map((source) => {
        if (!source.sourceName.startsWith("Skilling rare drop (") || !source.requiresSkillId) return source;
        const probability = rareProbabilities.get(`${item.id}|${source.requiresSkillId}`);
        return probability !== undefined ? { ...source, probability } : source;
      });
    }
  }
  return snapshot;
}

function rareDropProbabilities(
  catalog: CapeCatalogV2,
  parsed: ParsedSaveFile,
  skills: Record<string, unknown>[]
): Map<string, number> {
  const skillById = new Map<string, Record<string, unknown>>();
  for (const skill of skills) {
    const id = asRecord(skill)?.id;
    if (typeof id === "string") skillById.set(id, skill);
  }
  let totalMasteryLevelsNow = 0;
  for (const skill of skills) {
    const fn = asRecord(skill)?.getTotalCurrentMasteryLevelInRealm;
    if (typeof fn === "function") {
      const value = fn.call(skill, DEFAULT_REALM);
      if (typeof value === "number" && Number.isFinite(value)) totalMasteryLevelsNow += Math.max(0, value);
    }
  }
  const effectiveTotalMastery = totalMasteryLevelsNow > 0 ? totalMasteryLevelsNow : 5000;
  void parsed;
  const out = new Map<string, number>();
  for (const template of catalog.skillTemplates) {
    const level = skillById.get(template.id)?.virtualLevel ?? skillById.get(template.id)?.level;
    const effectiveLevel = Math.max(1, typeof level === "number" ? level : 1);
    for (const drop of template.rareDrops ?? []) {
      let probPct = drop.itemId === "melvorD:Mysterious_Stone" ? 0.025 : 0.001;
      if (drop.chanceType === "Fixed" && drop.chance !== undefined) {
        probPct = drop.chance;
      } else if (drop.chanceType === "LevelScaling") {
        probPct = Math.min(
          drop.maxChance ?? 100,
          (drop.baseChance ?? 0) + (drop.scalingFactor ?? 0) * Math.max(1, effectiveLevel)
        );
      } else if (drop.chanceType === "TotalMasteryScaling") {
        probPct = Math.min(
          drop.maxChance ?? 100,
          (drop.baseChance ?? 0) + (drop.scalingFactor ?? 0) * Math.max(1, effectiveTotalMastery)
        );
      }
      out.set(`${drop.itemId}|${template.id}`, Math.max(1e-9, probPct / 100));
    }
  }
  return out;
}
