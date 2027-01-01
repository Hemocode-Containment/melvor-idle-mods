import {
  ANCIENT_RELIC_GAMEMODES,
  MAX_CONSUMABLE_PRESERVATION_PCT,
  SMITHING_MELVOR_RELIC_IDS,
  isAgilityObstaclePenalty,
  xpToLevel,
} from "@melvor-idle-mods/estimator-core";
import { activeAgilityObstacleIds, agilityPillarRequiredSlots } from "@melvor-idle-mods/save-parser";
import type { ModEffectSpec } from "@melvor-idle-mods/estimator-core";
import type { CapeCatalogV2, ItemConditionStatic, ItemEquipmentStatic } from "./catalog-capture.ts";
import type { ParsedSaveFile } from "./decode.ts";
import { masteryForNamespaces } from "./mastery-entitlement.ts";

// The estimator models Melvor even when the player saved with the Abyss selected.
export const DEFAULT_REALM_ID = "melvorD:Melvor";

export interface ModifierQuery {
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

export interface ActiveModifier {
  source: string;
  effect: ModEffectSpec;
}

export interface ModifierTableLike {
  getValue: (modifierId: string, query?: ModifierQuery) => number;
  [property: string]: unknown;
}

const DIRECT_MODIFIER_PROPERTIES = [
  "accuracyRating",
  "allowSignetDrops",
  "ammoPreservationChance",
  "attackInterval",
  "autoEatEfficiency",
  "autoEatHPLimit",
  "autoEatThreshold",
  "bleedLifesteal",
  "bypassGlobalPreservationChance",
  "bypassSlayerItems",
  "cannotFishJunk",
  "combatLootDoublingChance",
  "consumablePreservationChance",
  "cookingSuccessCap",
  "currencyGain",
  "currencyGainFromSlayerTasks",
  "damageDealt",
  "damageDealtToAllMonsters",
  "damageDealtToBosses",
  "damageDealtToMonstersInArea",
  "evasion",
  "farmingCropsCannotDie",
  "fishingAdditionalSpecialItemChance",
  "fishingSpecialChance",
  "flatAttackInterval",
  "flatCurrencyGainFromMagicSlayerTasksBasedOnCombatLevel",
  "flatCurrencyGainFromMeleeSlayerTasksBasedOnCombatLevel",
  "flatCurrencyGainFromRangedSlayerTasksBasedOnCombatLevel",
  "flatMasteryTokens",
  "flatMaxHit",
  "flatMaxHitpoints",
  "flatMinHit",
  "flatMiningNodeHP",
  "flatMonsterRespawnInterval",
  "flatPotionCharges",
  "flatReflectDamage",
  "flatResistance",
  "flatSlayerAreaEffectNegation",
  "flatSmithingCoalCost",
  "foodHealingValue",
  "globalItemDoublingChance",
  "halveMasteryXP",
  "halveSkillInterval",
  "halveSkillXP",
  "lifesteal",
  "magicAccuracyRating",
  "magicEvasion",
  "magicMaxHit",
  "maxHit",
  "maxHitpoints",
  "meleeAccuracyRating",
  "meleeEvasion",
  "meleeMaxHit",
  "minHitBasedOnMaxHit",
  "miningGemChance",
  "miningNodeRespawnInterval",
  "noMiningNodeDamageChance",
  "nonCombatSkillXP",
  "offItemChance",
  "potionChargePreservationChance",
  "prayerPointPreservationChance",
  "randomHerblorePotionChance",
  "rangedAccuracyRating",
  "rangedEvasion",
  "rangedMaxHit",
  "reflectDamage",
  "removeSmithingCoalCosts",
  "resistance",
  "runePreservationChance",
  "skillPetLocationChance",
  "slayerAreaNegation",
  "smithingCoalCost",
  "summoningChargePreservationChance",
  "thievingAreaUniqueChancePercent",
  "thievingStealth",
  "thievingStunAvoidanceChance",
  "thievingStunInterval",
  "treeCutLimit",
];

function shortModifierId(id: string): string {
  return id.replace(/^melvor[DF]:/, "");
}

function effectMatchesQuery(effect: ModEffectSpec, query: ModifierQuery | undefined): boolean {
  if (effect.skillId !== undefined && effect.skillId !== query?.skillId) return false;
  if (effect.currencyId !== undefined && effect.currencyId !== query?.currencyId) return false;
  if (effect.categoryId !== undefined && effect.categoryId !== query?.categoryId) return false;
  if (effect.actionId !== undefined && effect.actionId !== query?.actionId) return false;
  if (effect.itemId !== undefined && effect.itemId !== query?.itemId) return false;
  if (effect.damageTypeId !== undefined && effect.damageTypeId !== query?.damageTypeId) return false;
  if (effect.realmId !== undefined && effect.realmId !== query?.realmId) return false;
  if (effect.subcategoryId !== undefined && effect.subcategoryId !== query?.subcategoryId) return false;
  if (effect.effectGroupId !== undefined && effect.effectGroupId !== query?.effectGroupId) return false;
  return true;
}

export function createModifierTable(active: readonly ActiveModifier[]): ModifierTableLike {
  const byShortId = new Map<string, ModEffectSpec[]>();
  for (const entry of active) {
    const key = shortModifierId(entry.effect.modifierId);
    const list = byShortId.get(key);
    if (list) list.push(entry.effect);
    else byShortId.set(key, [entry.effect]);
  }
  const getValue = (modifierId: string, query?: ModifierQuery): number => {
    const effects = byShortId.get(shortModifierId(modifierId));
    if (!effects) return 0;
    let total = 0;
    for (const effect of effects) {
      if (effectMatchesQuery(effect, query)) total += effect.value;
    }
    return total;
  };
  const table: ModifierTableLike = { getValue };
  for (const prop of DIRECT_MODIFIER_PROPERTIES) {
    Object.defineProperty(table, prop, {
      enumerable: true,
      configurable: true,
      get: () => getValue(prop),
    });
  }
  return table;
}

function addEffects(
  out: ActiveModifier[],
  source: string,
  effects: readonly ModEffectSpec[] | undefined,
  multiplier = 1
): void {
  if (!effects || effects.length === 0) return;
  for (const effect of effects) {
    out.push({ source, effect: multiplier === 1 ? effect : { ...effect, value: effect.value * multiplier } });
  }
}

export function resolveEquippedWeapon(
  slots: ParsedSaveFile["combat"]["player"]["equipmentSets"][number]["equipment"],
  equipment: CapeCatalogV2["allItemEquipment"]
): ItemEquipmentStatic | undefined {
  let quiver: ItemEquipmentStatic | undefined;
  for (const slot of slots) {
    if (!slot.equipped || !slot.item) continue;
    if (slot.slot === "melvorD:Weapon") return equipment[slot.item];
    if (slot.slot === "melvorD:Quiver") quiver = equipment[slot.item];
  }
  // Throwing weapons are saved in the Quiver; ordinary ammunition does not occupy Weapon.
  return quiver?.occupiesSlots?.includes("melvorD:Weapon") ? quiver : undefined;
}

export function getActiveSummoningSynergy(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2
): { key: string; familiarIds: string[]; modifiers: ModEffectSpec[] } | undefined {
  const setIndex = parsed.combat.player.equipmentSet ?? 0;
  const equipmentSet = parsed.combat.player.equipmentSets[setIndex] ?? parsed.combat.player.equipmentSets[0];
  const marks = [...catalog.summoningTemplates, ...(catalog.activeOnlySummoning?.marks ?? [])];
  const familiarIds = (equipmentSet?.equipment ?? [])
    .filter((slot) => slot.equipped && slot.item && (slot.slot === "melvorD:Summon1" || slot.slot === "melvorD:Summon2"))
    .map((slot) => marks.find((mark) => mark.productItemId === slot.item)?.id)
    .filter((id): id is string => Boolean(id))
    .sort();
  if (familiarIds.length !== 2) return undefined;

  const summonSpecific = parsed.skills["melvorD:Summoning"]?.skillSpecific as
    | { marksUnlocked?: Record<string, number> }
    | undefined;
  const marksUnlocked = summonSpecific?.marksUnlocked ?? {};
  const markLevels = catalog.data.skillCatalog?.summoningMarkLevels ?? [1, 6, 16, 31, 46, 61];
  const markLevelFor = (id: string): number => {
    const index = markLevels.findIndex((required) => (marksUnlocked[id] ?? 0) < required);
    return index === -1 ? markLevels.length : index;
  };
  const [a, b] = familiarIds as [string, string];
  const tierA = marks.find((mark) => mark.id === a)?.tier;
  const tierB = marks.find((mark) => mark.id === b)?.tier;
  if (tierA === undefined || tierB === undefined || tierA >= markLevelFor(b) || tierB >= markLevelFor(a)) return undefined;

  const key = familiarIds.join("|");
  const modifiers = (catalog.data.synergyCatalog ?? []).find((synergy) => synergy.key === key)?.modifiers
    ?? catalog.activeOnlySummoning?.modifiers[key];
  return modifiers === undefined ? undefined : { key, familiarIds, modifiers };
}

export function collectActiveModifiers(parsed: ParsedSaveFile, catalog: CapeCatalogV2): ActiveModifier[] {
  const out: ActiveModifier[] = [];
  const allItems = catalog.allItemModifiers ?? {};
  const setIndex = parsed.combat.player.equipmentSet ?? 0;
  const equipmentSet = parsed.combat.player.equipmentSets[setIndex] ?? parsed.combat.player.equipmentSets[0];
  const activeSlots = equipmentSet?.equipment ?? [];
  const weaponAttackType = resolveEquippedWeapon(activeSlots, catalog.allItemEquipment ?? {})?.attackType ?? "melee";

  // Only conditions the save decides are evaluated; ones that depend on the fight in progress stay unmet.
  const conditionHolds = (cond: ItemConditionStatic, itemId: string): boolean => {
    let quantity: number;
    switch (cond.conditionType) {
      case "ItemCharge":
        quantity = parsed.itemCharges?.[cond.itemId ?? itemId] ?? 0;
        break;
      case "BankItem":
        quantity = parsed.bank.tabs.reduce((sum, tab) => sum + (tab[cond.itemId ?? ""] ?? 0), 0);
        break;
      case "DamageType":
        // Base-game combat only deals Normal damage.
        return cond.damageTypeId === "melvorD:Normal";
      case "AttackType":
        return cond.attackType === weaponAttackType;
      case "Every":
        return cond.all !== undefined && cond.all.every((sub) => conditionHolds(sub, itemId));
      default:
        return false;
    }
    const rhs = cond.value ?? 0;
    switch (cond.operator) {
      case ">":
        return quantity > rhs;
      case ">=":
        return quantity >= rhs;
      case "==":
      case "===":
        return quantity === rhs;
      case "<":
        return quantity < rhs;
      case "<=":
        return quantity <= rhs;
      default:
        return quantity > 0;
    }
  };

  const addItem = (itemId: string | undefined, source: string): void => {
    if (!itemId) return;
    // Expansion consumables deplete on events and cannot be modeled as permanent bonuses.
    if (source === "equipment:melvorD:Consumable" && /^(melvorAoD|melvorTotH|melvorItA):/.test(itemId)) return;
    const extra = allItems[itemId];
    if (extra) {
      addEffects(out, `${source}:${itemId}:item`, extra.modifiers);
      addEffects(out, `${source}:${itemId}:stats`, extra.statModifiers);
      for (const cond of extra.conditionalModifiers ?? []) {
        if (conditionHolds(cond, itemId)) addEffects(out, `${source}:${itemId}:conditional`, cond.modifiers);
      }
      return;
    }
    const item = catalog.data.items.find((entry) => entry.id === itemId);
    addEffects(out, `${source}:${itemId}:item`, item?.modifiers);
    addEffects(out, `${source}:${itemId}:stats`, catalog.itemStatModifiers[itemId]);
  };

  // Equipment of the active loadout.
  for (const slot of activeSlots) {
    if (slot.equipped && slot.item) addItem(slot.item, `equipment:${slot.slot}`);
  }

  // Active combat attack style modifiers.
  const styleId =
    weaponAttackType === "ranged"
      ? parsed.combat.player.rangedType
      : weaponAttackType === "magic"
        ? parsed.combat.player.magicType
        : parsed.combat.player.meleeType;
  const styleTemplate = styleId ? (catalog.attackStyles ?? []).find((style) => style.id === styleId) : undefined;
  addEffects(out, `attackStyle:${styleId ?? weaponAttackType}`, styleTemplate?.modifiers);

  // Active prayers.
  for (const prayerId of equipmentSet?.prayers ?? []) {
    addEffects(out, `prayer:${prayerId}`, catalog.prayerModifiers[prayerId]);
  }

  // Active potions (skip depleted entries with 0 charges).
  const activePotions = parsed.potions?.active ?? {};
  for (const [actionId, active] of Object.entries(activePotions)) {
    if ((active.charges ?? 0) <= 0) continue;
    addItem(active.item, `potion:${actionId}`);
  }

  // Built agility course obstacles and pillar.
  const agilitySpecific = parsed.skills["melvorD:Agility"]?.skillSpecific as
    | { courses?: Record<string, { builtObstacles?: Record<string, string>; builtPillars?: Record<string, string> }> }
    | undefined;
  const course = agilitySpecific?.courses?.[DEFAULT_REALM_ID];
  const activeObstacles = activeAgilityObstacleIds(course?.builtObstacles);
  for (const obstacleId of activeObstacles) {
    const effects = catalog.allAgilityObstacleModifiers?.[obstacleId]
      ?? catalog.data.agilityObstacles.find((o) => o.base.id === obstacleId)?.base.modifiers;
    const mastered = xpToLevel(parsed.skills["melvorD:Agility"]?.mastery?.actionMastery?.[obstacleId] ?? 0) >= 99;
    for (const effect of effects ?? []) {
      const halve = mastered && isAgilityObstaclePenalty(effect.modifierId, effect.value) === true;
      addEffects(out, `agility:${obstacleId}`, [effect], halve ? 0.5 : 1);
    }
  }
  for (const pillarId of Object.values(course?.builtPillars ?? {})) {
    const required = agilityPillarRequiredSlots(pillarId);
    if (required === undefined || activeObstacles.length < required) continue;
    const allMods = catalog.allAgilityPillarModifiers?.[pillarId];
    if (allMods) {
      addEffects(out, `pillar:${pillarId}`, allMods);
    } else {
      const template = catalog.data.agilityPillars.find((p) => p.base.id === pillarId);
      addEffects(out, `pillar:${pillarId}`, template?.base.modifiers);
    }
  }

  // Exact v1.3.1 `Skill.prototype.hasMasterRelic` contract: Ancient Relics modes only,
  // all five distinct Melvor Smithing relic drops (`SmithingRelic1`..`SmithingRelic5`).
  const smithingRelics = parsed.skills["melvorD:Smithing"]?.relics?.[DEFAULT_REALM_ID];
  if (
    smithingRelics &&
    parsed.header.activeNamespaces?.includes("melvorAoD") &&
    ANCIENT_RELIC_GAMEMODES.has(parsed.gameMode) &&
    SMITHING_MELVOR_RELIC_IDS.every((id) => (smithingRelics[id] ?? 0) > 0)
  ) {
    out.push({ source: "masterRelic:melvorD:Smithing", effect: { modifierId: "melvorD:removeSmithingCoalCosts", value: 1 } });
  }

  // Unlocked pets contribute their stat modifiers.
  for (const petId of parsed.pets ?? []) {
    addEffects(out, `pet:${petId}`, catalog.petModifiers[petId]);
  }

  // Purchased shop upgrades.
  const purchases = parsed.shop?.itemsPurchased ?? {};
  for (const [shopId, count] of Object.entries(purchases)) {
    if (!count) continue;
    const entry = (catalog.data.shopCatalog ?? []).find((s) => s.id === shopId);
    // Modifiers of purchases that grant items are those items' own: they apply only when equipped.
    if (entry?.containsItemIds?.length) continue;
    addEffects(out, `shop:${shopId}`, entry?.modifiers, count);
  }

  // Per-action mastery level bonuses (auto-scoped to the action).
  for (const skill of catalog.skillTemplates) {
    const parsedSkill = parsed.skills[skill.id];
    const actionMastery = parsedSkill?.mastery?.actionMastery ?? {};
    for (const action of skill.actions) {
      const masteryXp = actionMastery[action.id] ?? 0;
      const masteryLevel = xpToLevel(masteryXp);
      for (const bonus of skill.masteryLevelBonuses ?? []) {
        if (masteryLevel < bonus.level) continue;
        let scale = 1;
        if (bonus.levelScalingSlope !== undefined) {
          const cappedLevel =
            bonus.levelScalingMax !== undefined
              ? Math.min(masteryLevel, bonus.levelScalingMax)
              : masteryLevel;
          scale = Math.floor((cappedLevel - bonus.level) / bonus.levelScalingSlope) + 1;
        }
        if (scale <= 0) continue;
        const scoped = bonus.autoScopeToAction
          ? bonus.modifiers.map((effect) => ({ ...effect, actionId: action.id }))
          : bonus.modifiers;
        addEffects(out, `mastery:${skill.id}:${action.id}:${bonus.level}`, scoped, scale);
      }
    }
  }

  // Mastery pool threshold bonuses keep their captured scopes (some pool bonuses
  // are realm-scoped and only apply to realm queries; a few, like Farming's
  // cannot-die bonus, are global).
  for (const skill of catalog.skillTemplates) {
    const parsedSkill = parsed.skills[skill.id];
    const pool = parsedSkill?.mastery?.masteryPool;
    if (!pool) continue;
    const cap = masteryForNamespaces(skill, parsed.header.activeNamespaces ?? []).poolCap;
    const poolXp = pool[DEFAULT_REALM_ID] ?? 0;
    const percent = (poolXp / cap) * 100;
    for (const bonus of skill.poolBonuses) {
      if (percent >= bonus.percent) addEffects(out, `pool:${skill.id}:${bonus.percent}`, bonus.modifiers);
    }
  }

  // Active township season modifiers.
  const townshipSpecific = parsed.skills["melvorD:Township"]?.skillSpecific as
    | { townData?: { season?: string } }
    | undefined;
  const townshipSeason = townshipSpecific?.townData?.season;
  if (townshipSeason) {
    addEffects(out, `townshipSeason:${townshipSeason}`, catalog.townshipSeasons?.[townshipSeason]);
  }

  // Discovered Cartography POIs grant their active stats.
  const cartographySpecific = parsed.skills["melvorAoD:Cartography"]?.skillSpecific as
    | {
        worldMaps?: Record<
          string,
          {
            position?: [number, number];
            pois?: Record<string, { discovered?: boolean }>;
          }
        >;
      }
    | undefined;
  for (const [mapId, worldMap] of Object.entries(
    parsed.header.activeNamespaces?.includes("melvorAoD") ? cartographySpecific?.worldMaps ?? {} : {}
  )) {
    const position = worldMap.position;
    for (const [poiId, poi] of Object.entries(worldMap.pois ?? {})) {
      if (!poi?.discovered) continue;
      const poiTemplate = catalog.cartographyPois[poiId];
      if (!poiTemplate) continue;
      // Only the POI whose hex the player currently occupies contributes active stats.
      if (
        poiTemplate.q === undefined ||
        poiTemplate.r === undefined ||
        !position ||
        poiTemplate.q !== position[0] ||
        poiTemplate.r !== position[1]
      ) {
        continue;
      }
      if (poiTemplate.mapId !== mapId) continue;
      addEffects(out, `poi:${poiId}`, poiTemplate.modifiers);
    }
  }

  // Map milestones are permanent only after their saved award flag is true.
  if (parsed.header.activeNamespaces?.includes("melvorAoD")) {
    const maps = cartographySpecific?.worldMaps as Record<string, {
      bonuses?: Record<string, boolean>;
    }> | undefined;
    const bonuses = maps?.["melvorAoD:Melvor"]?.bonuses;
    if (bonuses?.["melvorAoD:100"] === true) {
      addEffects(out, "cartography:melvorAoD:100", [{ modifierId: "melvorD:skillXP", value: 5 }]);
    }
    if (bonuses?.["melvorAoD:200"] === true) {
      addEffects(out, "cartography:melvorAoD:200", [{ modifierId: "melvorD:masteryXP", value: 5, realmId: DEFAULT_REALM_ID }]);
    }
  }

  // Astrology constellation purchases (all official constellations, including expansions).
  const astroSpecific = parsed.skills["melvorD:Astrology"]?.skillSpecific as
    | { actions?: Array<{ recipe?: string; standardModsBought?: number[]; uniqueModsBought?: number[] }> }
    | undefined;
  for (const bought of astroSpecific?.actions ?? []) {
    if (!bought.recipe) continue;
    const template = catalog.astrologyTemplates.find((c) => c.id === bought.recipe);
    if (!template) continue;
    const standardCounts = bought.standardModsBought ?? [];
    template.standardModifiers.forEach((slot, index) => {
      addEffects(out, `astro:${bought.recipe}:std:${index}`, slot.modifiers, standardCounts[index] ?? 0);
    });
    const uniqueCounts = bought.uniqueModsBought ?? [];
    template.uniqueModifiers.forEach((slot, index) => {
      addEffects(out, `astro:${bought.recipe}:uniq:${index}`, slot.modifiers, uniqueCounts[index] ?? 0);
    });
  }

  const synergy = getActiveSummoningSynergy(parsed, catalog);
  if (synergy) addEffects(out, `synergy:${synergy.key}`, synergy.modifiers);

  return out;
}

export interface TrackedExpansionConsumable {
  itemId: string;
  consumesOn: string[];
  modifiers: ModEffectSpec[];
  preservationPct: number;
  runtimeVerified: false;
}

/**
 * List equipped expansion consumables separately from permanent modifier totals so
 * callers can price event-triggered depletion and resupply instead of treating them as free.
 */
export function collectTrackedExpansionConsumables(
  parsed: ParsedSaveFile,
  catalog: CapeCatalogV2,
): TrackedExpansionConsumable[] {
  const setIndex = parsed.combat.player.equipmentSet ?? 0;
  const activeSet = parsed.combat.player.equipmentSets[setIndex] ?? parsed.combat.player.equipmentSets[0];
  const consumables = catalog.expansion?.consumables;
  if (!activeSet || !consumables?.length) return [];
  const mods = createModifierTable(collectActiveModifiers(parsed, catalog));
  const rawPres = Number(mods.getValue("melvorD:consumablePreservationChance"));
  const preservationPct = Number.isFinite(rawPres)
    ? Math.max(0, Math.min(MAX_CONSUMABLE_PRESERVATION_PCT, rawPres))
    : 0;
  const out: TrackedExpansionConsumable[] = [];
  for (const slot of activeSet.equipment ?? []) {
    if (slot.slot !== "melvorD:Consumable" || !slot.equipped || !slot.item) continue;
    if (!/^(melvorAoD|melvorTotH|melvorItA):/.test(slot.item)) continue;
    const entry = consumables.find((item) => item.id === slot.item);
    if (!entry) continue;
    out.push({
      itemId: slot.item,
      consumesOn: entry.consumesOn ?? [],
      modifiers: entry.modifiers,
      preservationPct,
      runtimeVerified: false,
    });
  }
  return out;
}
