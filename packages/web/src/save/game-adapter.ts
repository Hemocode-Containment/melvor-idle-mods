import {
  captureCompletionSnapshot,
  isAgilityObstaclePenalty,
  modifyInterval,
  playerMaxHitpoints,
  xpForLevel,
  xpToLevel,
  type CompletionSnapshot,
  type ModEffectSpec,
  type StaticBaseCatalog,
} from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2, SkillActionStaticTemplate, SkillStaticTemplate } from "./catalog-capture.ts";
import type { ParsedSaveFile } from "./decode.ts";
import { masteryForNamespaces } from "./mastery-entitlement.ts";
import { atlasDetours, ownedGhostlyParrot } from "./expansion-detours.ts";
import {
  collectActiveModifiers,
  collectTrackedExpansionConsumables,
  createModifierTable,
  getActiveSummoningSynergy,
  DEFAULT_REALM_ID,
  resolveEquippedWeapon,
  type ModifierQuery,
  type ModifierTableLike,
} from "./modifiers.ts";

const DEFAULT_REALM = { id: DEFAULT_REALM_ID, name: "Melvor Realm" };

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
    const virtualLevel = xpToLevel(xp, 130);
    // The Base Game goal stops at 99; the player's actual HP does not.
    const hpCap = template.id === "melvorD:Hitpoints" && parsed.header.activeNamespaces?.includes("melvorTotH")
      ? 120 : 99;
    const level = Math.min(hpCap, virtualLevel);
    const parsedMastery = parsedSkill?.mastery?.actionMastery ?? {};
    const poolXp = parsedSkill?.mastery?.masteryPool?.[realm.id] ?? 0;

    const actions = template.actions.map((action) => buildVirtualAction(action, realm));
    const mastery = masteryForNamespaces(template, parsed.header.activeNamespaces ?? []);
    // Each eligible action starts at level one, even when it has no stored XP.
    let currentMasteryLevels = mastery.total;
    const actionMastery = new Map<unknown, { xp: number; level: number }>();
    for (const action of actions) {
      if (action.hasMastery === false) continue;
      const masteryXp = parsedMastery[action.id] ?? 0;
      const masteryLevel = xpToLevel(masteryXp);
      actionMastery.set(action, { xp: masteryXp, level: masteryLevel });
      currentMasteryLevels += masteryLevel - 1;
    }
    // The template lists only Base Game actions; expansion XP still affects realm bonuses.
    for (const [id, savedXp] of Object.entries(parsedMastery)) {
      const ns = id.split(":")[0];
      if ((ns === "melvorTotH" || ns === "melvorAoD") && parsed.header.activeNamespaces?.includes(ns)) {
        currentMasteryLevels += xpToLevel(savedXp) - 1;
      }
    }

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

    /** Recipe effects can be scoped to a realm, skill, category or individual action. */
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
      ...(template.id === "melvorD:Smithing" ? {
        getUncappedCostReduction: (action: unknown, item: { id?: string }) => {
          const query = getActionModifierQuery(action);
          return modifiers.getValue("melvorD:skillCostReduction", { ...query, itemId: item.id }) -
            (item.id === "melvorD:Coal_Ore" ? modifiers.getValue("melvorD:smithingCoalCost", query) : 0);
        },
        getFlatCostReduction: (action: unknown, item: { id?: string }) => item.id === "melvorD:Coal_Ore"
          ? -modifiers.getValue("melvorD:flatSmithingCoalCost", getActionModifierQuery(action)) : 0,
      } : {}),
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
      // An unverified catalog blocks the baseline. Avoid its unfiltered expansion counts.
      ...(mastery.verified ? {
        realmMasteryUnlockLevels: mastery.levels,
        totalUnlockedMasteryActionsInRealm: new Map<unknown, number>([
          [realm, mastery.levels.reduce((n, req) => req <= virtualLevel ? n + 1 : n, 0)],
        ]),
        getBaseMasteryPoolCap: () => mastery.poolCap,
        getMasteryPoolCap: () => mastery.poolCap,
        getTrueTotalMasteryActionsInRealm: () => mastery.total,
        getTotalCurrentMasteryLevelInRealm: () => currentMasteryLevels,
      } : {}),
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
        return effects?.some((effect) => isAgilityObstaclePenalty(effect.modifierId, effect.value) === true)
          ? gain + traps : gain;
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
    actionMastery.set(constellation, { level: xpToLevel(masteryXp) });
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
    | {
        plots?: Record<string, { state?: number; planted?: string; compost?: string; compostLevel?: number; growthTime?: number }>;
        growthTimers?: Array<{ ticksLeft: number; maxTicks: number; active: boolean; plots: string[] }>;
      }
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
  if (!specific?.plots) return {};
  const timers = new Map<string, { ticksLeft: number; maxTicks: number } | undefined>();
  for (const timer of specific.growthTimers ?? []) {
    if (!timer.active) continue;
    for (const id of timer.plots) {
      timers.set(id, timers.has(id) ? undefined : { ticksLeft: timer.ticksLeft, maxTicks: timer.maxTicks });
    }
  }
  const plots = Object.entries(specific.plots).map(([id, plot]) => ({
    id,
    state: plot.state ?? 0,
    category: { id: categoryFromPlotId(id) },
    savedPlot: {
      plantedId: plot.planted,
      compostId: plot.compost,
      compostLevel: plot.compostLevel,
      growthSeconds: plot.growthTime,
      timer: timers.get(id),
    },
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
        townData?: { health?: number; created?: boolean; season?: string; seasonTicksRemaining?: number; worship?: string };
        tickTimer?: { ticksLeft: number; maxTicks: number; active: boolean };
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
  let populationKnown = specific?.biomes !== undefined && specific?.townData?.health !== undefined;
  let educationRaw = 0;
  let happinessRaw = 0;
  for (const [biomeId, biomeState] of Object.entries(specific?.biomes ?? {})) {
    const built = biomeState.buildingsBuilt ?? {};
    const efficiencies = biomeState.buildingEfficiency ?? {};
    if (Object.entries(built).some(([id, count]) => count > 0 && !buildingById.has(id))) populationKnown = false;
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
      if (efficiencies[current.id] === undefined) populationKnown = false;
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
  let hallEquivalents = 0;
  let hallEfficiencyKnown = true;
  for (const biome of Object.values(specific?.biomes ?? {})) {
    const count = biome.buildingsBuilt?.[hallBuilding.id] ?? 0;
    if (count <= 0) continue;
    const efficiency = biome.buildingEfficiency?.[hallBuilding.id];
    if (efficiency === undefined) {
      hallEfficiencyKnown = false;
      break;
    }
    hallEquivalents += Math.max(1, count * efficiency / 100);
  }
  const taxRate = hallEfficiencyKnown
    ? Math.min(catalog.townshipBaseTaxRate + get("melvorD:townshipTaxPerCitizen") + hallEquivalents * 10, 80)
    : undefined;
  const gpGainRate = taxRate === undefined ? undefined : Math.floor(
    currentPopulation *
      catalog.townshipGpPerCitizen *
      (taxRate / 100) *
      (1 + get("melvorD:townshipGPProduction") / 100)
  );
  return {
    townData: { health },
    ...(specific?.tickTimer ? { savedClock: { ...specific.tickTimer,
      created: specific.townData?.created, season: specific.townData?.season,
      seasonTicksRemaining: specific.townData?.seasonTicksRemaining, worship: specific.townData?.worship,
      populationKnown } } : {}),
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
      getObjectByID: (id: string) => id === hallBuilding.id ? hallBuilding :
        specific?.biomes !== undefined ? buildingById.get(id) : undefined,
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
    if (typeof level === "number") skillLevelsCurrent += Math.min(99, level);
  }
  const skillLevelsMax = catalog.skillTemplates.length * 99;

  let masteryCurrent = 0;
  let masteryMax = 0;
  for (const template of catalog.skillTemplates) {
    const parsedMastery = parsed.skills[template.id]?.mastery?.actionMastery ?? {};
    if (!template.hasMastery) continue;
    const counts = template.totalMasteryActionsByNamespace;
    const total = (counts.melvorD ?? 0) + (counts.melvorF ?? 0);
    masteryMax += total * 99;
    masteryCurrent += total;
    for (const action of template.actions) {
      const xp = parsedMastery[action.id];
      if (!xp || action.hasMastery === false) continue;
      masteryCurrent += xpToLevel(xp) - 1;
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

  const maxHitpoints = playerMaxHitpoints(
    numberMultiplier * levels.hitpoints,
    get("melvorD:flatMaxHitpoints"),
    get("melvorD:maxHitpoints", { damageTypeId: "melvorD:Normal" }),
    numberMultiplier
  );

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

  const equippedFoodSlots = Object.entries(parsed.combat.player.foodSlots ?? {})
    .filter(([itemId, quantity]) => itemId !== "melvorD:Empty_Food" && typeof quantity === "number" && quantity > 0)
    .map(([itemId, quantity]) => ({ item: { id: itemId }, quantity }));

  return {
    equipment,
    equipmentSets,
    food: { slots: equippedFoodSlots },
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

export function buildSnapshotFromSave(parsed: ParsedSaveFile, catalog: CapeCatalogV2, includeExpansionAlternatives = true): CompletionSnapshot {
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
  const builtEntries = Object.entries(course?.builtObstacles ?? {}).sort(
    ([, a], [, b]) =>
      (obstacleOrder.get(a) ?? Number.MAX_SAFE_INTEGER) -
      (obstacleOrder.get(b) ?? Number.MAX_SAFE_INTEGER)
  );
  for (const [slot, id] of builtEntries) builtObstacles.set(Number(slot), { id });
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
    settings: { enablePerfectCooking: parsed.settings.enablePerfectCooking !== false },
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
  snapshot.lockedItemIds = parsed.bank.lockedItems;
  if (parsed.itemCharges) {
    snapshot.gemGloveCharges = Math.max(0, parsed.itemCharges["melvorD:Gem_Gloves"] ?? 0);
    snapshot.miningGloveCharges = Math.max(0, parsed.itemCharges["melvorD:Mining_Gloves"] ?? 0);
  }
  const fishingQuery = { skillId: "melvorD:Fishing", realmId: DEFAULT_REALM_ID };
  const fishingDoubleItems = modifiers.getValue("melvorD:doubleItemsSkill", fishingQuery);
  const fishingAdditionalPrimaryPct = modifiers.getValue("melvorD:additionalPrimaryProductChance", fishingQuery);
  const fishingSkill = snapshot.skills["melvorD:Fishing"];
  if (fishingSkill) {
    fishingSkill.fishingDoubleItems = fishingDoubleItems > 0;
    fishingSkill.fishingAdditionalPrimaryPct = fishingAdditionalPrimaryPct;
  }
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
  const entitledNamespaces = ["melvorTotH", "melvorAoD", "melvorItA"]
    .filter((ns) => activeNamespaces.has(ns));
  const isExpansionItem = (id: string): boolean => /^(melvorTotH|melvorAoD|melvorItA):/.test(id);
  const acquired = new Set([...bankQty].filter(([id, qty]) => isExpansionItem(id) && qty > 0).map(([id]) => id));
  const unbankedGear = new Set<string>();
  for (const set of parsed.combat.player.equipmentSets) {
    for (const slot of set.equipment) {
      if (!slot.equipped || !slot.item) continue;
      if (isExpansionItem(slot.item)) acquired.add(slot.item);
      if (!(bankQty.get(slot.item)! > 0)) unbankedGear.add(slot.item);
    }
  }
  const requestedSetIndex = parsed.combat.player.equipmentSet ?? 0;
  const selectedSetIndex = parsed.combat.player.equipmentSets[requestedSetIndex] ? requestedSetIndex : 0;
  const selectedSet = parsed.combat.player.equipmentSets[selectedSetIndex];
  // A consumable can add a separate charge cost even with unchanged seed costs.
  const potatoQuery = { skillId: "melvorD:Farming", realmId: DEFAULT_REALM_ID,
    categoryId: "melvorD:Allotment", actionId: "melvorD:Potatoes", itemId: "melvorD:Potatoes" };
  const farm = snapshot.skills[potatoQuery.skillId];
  const potato = farm?.masteryActions.find((action) => action.id === potatoQuery.actionId);
  // Skill-wide values include the pool, but not the crop's action-scoped bonuses.
  // The replay checks those skill values against the saved pool before advancing.
  snapshot.standardPotatoGrowth = !!farm && !!potato && !snapshot.globalModifiers.halveSkillInterval &&
    modifiers.getValue("melvorD:skillInterval", potatoQuery) === farm.intervalModPct - (potato.masteryLevel === 99 ? 10 : 0) &&
    modifiers.getValue("melvorD:flatSkillInterval", potatoQuery) === 0;
  snapshot.standardPlantingCost = !!farm && !!potato && !!selectedSet && !snapshot.activeSummoningSynergyKey &&
    // Only the inert equipment from the controls (or empty slots). A charge
    // or conditional effect need not appear in the current modifier totals.
    selectedSet.equipment.every((slot) => !slot.equipped ||
      (slot.slot === "melvorD:Helmet" && slot.item === "melvorF:Elder_Crown") ||
      (slot.slot === "melvorD:Weapon" && slot.item === "melvorD:Sunset_Rapier")) &&
    !activeModifiers.some(({ source, effect }) =>
      !source.startsWith("mastery:melvorD:Farming:melvorD:Potatoes:") &&
      !source.startsWith("pool:melvorD:Farming:") &&
      /farming|compost|preservation|primaryProduct|doubling|skillXP|masteryXP|skillInterval/i.test(effect.modifierId) &&
      createModifierTable([{ source, effect }]).getValue(effect.modifierId, potatoQuery) !== 0) &&
    !activeModifiers.some(({ effect }) => effect.value !== 0 && /farmingSeedCost|compost/i.test(effect.modifierId)) &&
    modifiers.getValue("melvorD:flatBasePrimaryProductQuantity", potatoQuery) === 0.4 * potato.masteryLevel &&
    modifiers.getValue("melvorD:basePrimaryProductQuantity", potatoQuery) === farm.primaryQtyPct + (potato.masteryLevel === 99 ? 20 : 0) &&
    modifiers.getValue("melvorD:masteryXP", potatoQuery) === farm.masteryXpModPct &&
    modifiers.getValue("melvorD:farmingCropsCannotDie", potatoQuery) ===
      (snapshot.globalModifiers.farmingCropsCannotDiePct ?? 0) + (potato.masteryLevel >= 50 ? 1 : 0) &&
    ["flatAdditionalPrimaryProductQuantity", "additionalPrimaryProductChance", "skillItemDoublingChance",
      "globalItemDoublingChance", "doubleItemsSkill", "skillXP"].every((key) => modifiers.getValue(`melvorD:${key}`, potatoQuery) === 0);
  if (selectedSet?.equipment.some((slot) => slot.equipped && slot.item === "melvorD:Cooking_Gloves")) {
    snapshot.activeCookingGloveCharges = parsed.itemCharges?.["melvorD:Cooking_Gloves"] ?? 0;
  }
  if (snapshot.activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig") {
    snapshot.activeCookingTablets = {};
    for (const slot of selectedSet?.equipment ?? []) {
      if (slot.equipped && slot.item && (slot.slot === "melvorD:Summon1" || slot.slot === "melvorD:Summon2")) {
        snapshot.activeCookingTablets[slot.item] = slot.quantity ?? 0;
      }
    }
  }
  const activeEquipmentIds = (selectedSet?.equipment ?? [])
    .filter((slot) => slot.equipped && slot.item && slot.slot !== "melvorD:Passive" && isExpansionItem(slot.item))
    .map((slot) => slot.item!);
  const cartography = parsed.skills["melvorAoD:Cartography"]?.skillSpecific as {
    worldMaps?: Record<string, {
      position?: [number, number];
      pois?: Record<string, { discovered?: boolean }>;
      bonuses?: Record<string, boolean>;
    }>;
  } | undefined;
  const discoveredPoiIds: string[] = [];
  const activePoiIds: string[] = [];
  const awardedMapBonusIds: string[] = [];
  if (activeNamespaces.has("melvorAoD")) {
    for (const [mapId, map] of Object.entries(cartography?.worldMaps ?? {})) {
      for (const [id, poi] of Object.entries(map.pois ?? {})) {
        if (!poi.discovered) continue;
        discoveredPoiIds.push(id);
        const template = catalog.cartographyPois[id];
        if (template?.mapId === mapId && template.q !== undefined && template.r !== undefined &&
            map.position?.[0] === template.q && map.position?.[1] === template.r) activePoiIds.push(id);
      }
      for (const [id, awarded] of Object.entries(map.bonuses ?? {})) {
        if (awarded === true) awardedMapBonusIds.push(id);
      }
    }
  }
  const activeCape = selectedSet?.equipment.find((slot) => slot.slot === "melvorD:Cape" && slot.equipped)?.item;
  snapshot.expansion = {
    entitledNamespaces,
    acquiredItemIds: [...acquired],
    activeEquipmentIds,
    ...(activeCape && isExpansionItem(activeCape) ? { activeCapeItemId: activeCape } : {}),
    discoveredPoiIds,
    activePoiIds,
    awardedMapBonusIds,
    unavailableActiveEffects: (selectedSet?.equipment ?? []).flatMap((slot) =>
      slot.slot === "melvorD:Consumable" && slot.equipped && slot.item && isExpansionItem(slot.item)
        ? [`The equipped expansion consumable ${slot.item} has unpriced event depletion and replacement.`]
        : []),
    trackedConsumables: collectTrackedExpansionConsumables(parsed, catalog),
    unavailableBaselineEvidence: [
      ...(catalog.skillTemplates.some((skill) =>
        skill.hasMastery && !masteryForNamespaces(skill, parsed.header.activeNamespaces ?? []).verified)
        ? ["The static catalog cannot establish the entitled Melvor mastery action counts and pool caps."]
        : []),
      ...(fishingAdditionalPrimaryPct < 0 || fishingAdditionalPrimaryPct > 100
        ? ["Fishing: additional primary resource chances outside 0–100% are not verified."]
        : []),
    ],
    reconstructFishingCape: activeNamespaces.has("melvorTotH") ||
      (parsed.gameMode === "melvorD:Standard" && activeNamespaces.has("melvorF") &&
       (parsed.skills["melvorD:Fishing"]?.xp ?? 0) > xpForLevel(99)),
    unavailableDetours: [
      ...(activeNamespaces.has("melvorAoD")
        ? atlasDetours(parsed, catalog.expansion, discoveredPoiIds, acquired, bankQty)
        : []),
      ...(activeNamespaces.has("melvorTotH")
        ? ["Post-99 expansion unlock acquisition and upkeep are not priced."]
        : []),
    ],
  };

  // Reconstruct rather than patch individual rates: GP, combat stats, and skill
  // effects all come from the same save and the same modifier pipeline.
  const wreathId = "melvorAoD:Golden_Wreath";
  const helmet = selectedSet?.equipment.find((slot) => slot.slot === "melvorD:Helmet");
  const wreathMods = catalog.allItemModifiers?.[wreathId];
  const expected: ModEffectSpec[] = [
    { modifierId: "melvorD:flatCurrencyGain", value: 100, currencyId: "melvorD:GP" },
    { modifierId: "melvorD:nonCombatSkillXP", value: 3 },
    { modifierId: "melvorD:masteryXP", value: 3, realmId: "melvorD:Melvor" },
  ];
  const knownWreath = wreathMods?.modifiers.length === expected.length &&
    expected.every((effect) => wreathMods.modifiers.some((m) =>
      Object.keys(m).length === Object.keys(effect).length &&
      Object.entries(effect).every(([key, value]) => Object.entries(m).some(([k, v]) => k === key && v === value)))) &&
    wreathMods.statModifiers.length === 0 && (wreathMods.conditionalModifiers?.length ?? 0) === 0;
  if (includeExpansionAlternatives && activeNamespaces.has("melvorAoD") && selectedSet &&
      !helmet?.equipped && (bankQty.get(wreathId) ?? 0) >= 1 && knownWreath &&
      !activeEquipmentIds.includes(wreathId)) {
    let remaining = 1;
    const tabs = parsed.bank.tabs.map((tab) => {
      if (!remaining || (tab[wreathId] ?? 0) < 1) return tab;
      remaining = 0;
      return { ...tab, [wreathId]: tab[wreathId]! - 1 };
    });
    const equipment = selectedSet.equipment.filter((slot) => slot.slot !== "melvorD:Helmet");
    equipment.push({
      slot: "melvorD:Helmet", equipped: true, item: wreathId,
      quantity: 1, quickEquip: [],
    });
    const equipmentSets = parsed.combat.player.equipmentSets.map((set, index) =>
      index === selectedSetIndex ? { ...set, equipment } : set);
    const variant: ParsedSaveFile = {
      ...parsed,
      bank: { ...parsed.bank, tabs },
      combat: { ...parsed.combat, player: { ...parsed.combat.player, equipmentSets } },
    };
    snapshot.expansion.ownedAlternatives = [{
      id: "owned-golden-wreath",
      name: "Equip owned Golden Wreath",
      snapshot: buildSnapshotFromSave(variant, catalog, false),
      setup: ["Equip the Golden Wreath already in the bank in the empty Helmet slot."],
    }];
  }

  const superiorId = "melvorTotH:Superior_Fishing_Skillcape";
  const cape = selectedSet?.equipment.find((slot) => slot.slot === "melvorD:Cape");
  const superiorMods = catalog.allItemModifiers?.[superiorId];
  const superiorExpected: ModEffectSpec[] = [
    { modifierId: "melvorD:doubleItemsSkill", value: 1, skillId: "melvorD:Fishing" },
    { modifierId: "melvorD:additionalPrimaryProductChance", value: 100, skillId: "melvorD:Fishing" },
    { modifierId: "melvorD:additionalRandomSkillItemChance", value: 1, skillId: "melvorD:Fishing", itemId: "melvorTotH:Lost_Chest", realmId: "melvorD:Melvor" },
  ];
  const knownSuperior = superiorMods?.modifiers.length === superiorExpected.length &&
    superiorExpected.every((effect) => superiorMods.modifiers.some((m) =>
      Object.keys(m).length === Object.keys(effect).length &&
      Object.entries(effect).every(([key, value]) => Object.entries(m).some(([k, v]) => k === key && v === value)))) &&
    superiorMods.statModifiers.length === 0 && (superiorMods.conditionalModifiers?.length ?? 0) === 0;
  const savedFishing = parsed.skills["melvorD:Fishing"];
  if (includeExpansionAlternatives && activeNamespaces.has("melvorTotH") &&
      parsed.gameMode === "melvorD:Standard" && selectedSet && !cape?.equipped &&
      savedFishing && savedFishing.xp > xpForLevel(120) &&
      (savedFishing.levelCap === -1 || savedFishing.levelCap >= 120) &&
      fishingAdditionalPrimaryPct === 0 && (bankQty.get(superiorId) ?? 0) >= 1 && knownSuperior) {
    let remaining = 1;
    const tabs = parsed.bank.tabs.map((tab) => {
      if (!remaining || (tab[superiorId] ?? 0) < 1) return tab;
      remaining = 0;
      return { ...tab, [superiorId]: tab[superiorId]! - 1 };
    });
    const equipment = selectedSet.equipment.filter((slot) => slot.slot !== "melvorD:Cape");
    equipment.push({ slot: "melvorD:Cape", equipped: true, item: superiorId, quantity: 1, quickEquip: [] });
    const equipmentSets = parsed.combat.player.equipmentSets.map((set, index) =>
      index === selectedSetIndex ? { ...set, equipment } : set);
    const variant: ParsedSaveFile = {
      ...parsed,
      bank: { ...parsed.bank, tabs },
      combat: { ...parsed.combat, player: { ...parsed.combat.player, equipmentSets } },
    };
    (snapshot.expansion.ownedAlternatives ??= []).push({
      id: "owned-superior-fishing-cape",
      name: "Equip owned Superior Fishing Skillcape",
      snapshot: buildSnapshotFromSave(variant, catalog, false),
      setup: ["Equip the Superior Fishing Skillcape already in the bank in the empty Cape slot."],
    });
  }

  // The regular cape requires Fishing 99; the Superior comparison additionally
  // requires 120 and Throne of the Herald. Both need an unmodified shop.
  const regularId = "melvorD:Fishing_Skillcape";
  const regularMods = catalog.allItemModifiers?.[regularId];
  const regularShop = shopCatalog.find((entry) => entry.id === regularId);
  const knownRegular = regularMods?.modifiers.length === 1 &&
    regularMods.modifiers[0]?.modifierId === "melvorD:doubleItemsSkill" &&
    regularMods.modifiers[0]?.skillId === "melvorD:Fishing" &&
    regularMods.modifiers[0]?.value === 1 &&
    Object.keys(regularMods.modifiers[0]).length === 3 &&
    regularMods.statModifiers.length === 0 && (regularMods.conditionalModifiers?.length ?? 0) === 0 &&
    regularShop?.gpCost === 1_000_000 && regularShop.scCost === 0 &&
    regularShop.itemCosts.length === 0 && regularShop.containsItemIds.length === 1 &&
    regularShop.containsItemIds[0] === regularId &&
    regularShop.requiresSkillId === "melvorD:Fishing" && regularShop.requiresSkillLevel === 99 &&
    !regularShop.requiresDungeonId && !regularShop.requiresTownshipTasks &&
    !regularShop.requiresTownshipBuildings && !regularShop.requiresSlayerTasks;
  const usedSlots = parsed.bank.tabs.reduce((sum, tab) => sum + Object.keys(tab).length, 0);
  // Count permanent slots only; active bonus slots are not needed as evidence.
  const extraSlots = purchasedIds["melvorD:Extra_Bank_Slot"] ?? 0;
  const claimedSlots = parsed.stats.items["melvorF:Bank_Slot_Token"]?.TimesClaimed ?? 0;
  const permanentSlots = 20 + extraSlots + claimedSlots;
  const knownSlots = activeNamespaces.has("melvorF") &&
    Number.isSafeInteger(extraSlots) && extraSlots >= 0 &&
    Number.isSafeInteger(claimedSlots) && claimedSlots >= 0 &&
    Number.isSafeInteger(permanentSlots) && modifiers.getValue("melvorD:bankSpace") >= 0;
  const bankHasRoom = activeNamespaces.has("melvorF") &&
    Number.isSafeInteger(extraSlots) && extraSlots >= 0 &&
    Number.isSafeInteger(claimedSlots) && claimedSlots >= 0 &&
    usedSlots < 20 + extraSlots + claimedSlots && modifiers.getValue("melvorD:bankSpace") >= 0;
  // Count every tab, not just completion items. Even an idle-safe preset may
  // need to put equipped items back before the first reward is banked.
  if (knownSlots && snapshot.isSupportedMode && activeNamespaces.has("melvorD") &&
      parsed.header.gameMode === parsed.gameMode && (!snapshot.isHardcore || extraSlots <= 88) &&
      parsed.diagnostics.exactEofMatch && !parsed.diagnostics.warnings.length &&
      !parsed.header.customNamespaces.length && !parsed.header.mods?.mods.length && !Object.keys(parsed.mods).length &&
      !activeModifiers.some(({ effect }) => effect.modifierId === "melvorD:bankSpace" && effect.value < 0) &&
      parsed.tutorial.complete && !parsed.combat.combatActive && !parsed.combat.fightInProgress &&
      parsed.bank.tabs.length && usedSlots === bankQty.size) {
    snapshot.bankFreeSlotsLowerBound = Math.max(0, permanentSlots - usedSlots - unbankedGear.size);
  }
  const wallet = parsed.currencies["melvorD:GP"]?.quantity;
  const purchaseContext = includeExpansionAlternatives && activeNamespaces.has("melvorF") &&
    parsed.gameMode === "melvorD:Standard" && parsed.tutorial.complete &&
    selectedSet && !cape?.equipped && savedFishing?.unlocked === true &&
    savedFishing.xp > xpForLevel(99) && (savedFishing.levelCap === -1 || savedFishing.levelCap >= 99) &&
    fishingAdditionalPrimaryPct === 0 && knownRegular &&
    !parsed.combat.combatActive && !parsed.combat.fightInProgress &&
    (parsed.header.customNamespaces?.length ?? 0) === 0 && (parsed.header.mods?.mods.length ?? 0) === 0 &&
    !activeModifiers.some(({ effect }) => /shop.*cost|cost.*shop/i.test(effect.modifierId)) &&
    Number.isFinite(wallet) && wallet === parsed.header.gp;
  if (purchaseContext) {
    const regularOwned = (bankQty.get(regularId) ?? 0) >= 1;
    const canBuyRegular = !regularOwned && bankHasRoom && wallet! >= 1_000_000 &&
      (regularShop!.buyLimit === undefined || (regularShop!.timesBought ?? 0) < regularShop!.buyLimit);
    const canBuySuperior = activeNamespaces.has("melvorTotH") && knownSuperior &&
      savedFishing.xp > xpForLevel(120) && (savedFishing.levelCap === -1 || savedFishing.levelCap >= 120) &&
      (bankQty.get(superiorId) ?? 0) === 0 && bankHasRoom &&
      wallet! >= 10_000_000 && (purchasedIds[superiorId] ?? 0) === 0;
    const reconstruct = (itemId: string, price: number, owned: boolean): CompletionSnapshot => {
      let remaining = owned ? 1 : 0;
      const tabs = parsed.bank.tabs.map((tab) => {
        if (!remaining || (tab[itemId] ?? 0) < 1) return tab;
        remaining = 0;
        return { ...tab, [itemId]: tab[itemId]! - 1 };
      });
      const equipment = selectedSet.equipment.filter((slot) => slot.slot !== "melvorD:Cape");
      equipment.push({ slot: "melvorD:Cape", equipped: true, item: itemId, quantity: 1, quickEquip: [] });
      const equipmentSets = parsed.combat.player.equipmentSets.map((set, index) =>
        index === selectedSetIndex ? { ...set, equipment } : set);
      const gp = parsed.header.gp - price;
      const variant: ParsedSaveFile = {
        ...parsed,
        header: { ...parsed.header, gp },
        currencies: { ...parsed.currencies, "melvorD:GP": { ...parsed.currencies["melvorD:GP"]!, quantity: gp } },
        bank: { ...parsed.bank, tabs },
        combat: { ...parsed.combat, player: { ...parsed.combat.player, equipmentSets } },
        stats: !owned && itemId === regularId
          ? { ...parsed.stats, items: { ...parsed.stats.items, [itemId]: {
              ...parsed.stats.items[itemId], TimesFound: (parsed.stats.items[itemId]?.TimesFound ?? 0) + 1,
            } } }
          : parsed.stats,
      };
      return buildSnapshotFromSave(variant, catalog, false);
    };
    if (regularOwned) {
      (snapshot.expansion.ownedAlternatives ??= []).push({
        id: "owned-fishing-cape", name: "Equip owned Fishing Skillcape",
        snapshot: reconstruct(regularId, 0, true),
        setup: ["Equip the Fishing Skillcape already in the bank in the empty Cape slot."],
      });
    } else if (canBuyRegular) {
      (snapshot.expansion.paidAlternatives ??= []).push({
        id: "buy-fishing-cape", name: "Buy Fishing Skillcape", eligibility: "purchase-now", upfrontGp: 1_000_000,
        snapshot: reconstruct(regularId, 1_000_000, false),
        setup: ["Buy the Fishing Skillcape for 1,000,000 GP and equip it in the empty Cape slot."],
      });
    }
    if (canBuySuperior && (regularOwned || canBuyRegular)) {
      (snapshot.expansion.paidAlternatives ??= []).push({
        id: "buy-superior-fishing-cape", name: "Buy Superior Fishing Skillcape", eligibility: "purchase-now", upfrontGp: 10_000_000,
        snapshot: reconstruct(superiorId, 10_000_000, false),
        setup: ["Buy the Superior Fishing Skillcape for 10,000,000 GP and equip it in the empty Cape slot."],
      });
    }
  }
  if (includeExpansionAlternatives && activeNamespaces.has("melvorAoD") && snapshot.globalModifiers.offItemChancePct === 0) {
    const parrot = ownedGhostlyParrot(parsed, catalog, selectedSetIndex);
    if (parrot) {
      const equipped = buildSnapshotFromSave(parrot, catalog, false);
      equipped.expansion!.unavailableBaselineEvidence.push(
        "Ghostly Parrot: nest, Firemaking and rare-drop modifiers are not verified for the remaining work."
      );
      (snapshot.expansion.ownedAlternatives ??= []).push({
        id: "owned-ghostly-parrot", name: "Equip owned Ghostly Parrot", snapshot: equipped,
        setup: ["Equip the Ghostly Parrot already in the bank in the empty Cape slot."],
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
