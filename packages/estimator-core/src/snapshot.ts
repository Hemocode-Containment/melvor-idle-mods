import { applySmithingCape } from "./smithing-cost.ts";
import {
  BASE_GAME_MASTERY_CAP,
  BASE_PRESERVATION_CAP_PCT,
  DEFAULT_THIEVING_PERCEPTION,
  NUMBER_MULTIPLIER,
  SUMMONING_MARK_LEVELS,
  BLEED_GEAR,
  CONDITIONAL_GEAR,
  DOT_GEAR,
  FISHING_BASE_INTERVALS,
  miningGemChancePct,
  modifyInterval,
} from "./rates.ts";
import type {
  AstrologyConstellationSnapshot,
  AstrologyModSlotSnapshot,
  BaseItemSnapshot,
  CombatAuroraSpellSnapshot,
  CombatCatalogSnapshot,
  CombatCurseSpellSnapshot,
  CombatEquipmentItemSnapshot,
  CombatPrayerSnapshot,
  CombatSpellSnapshot,
  CombatGpBonuses,
  CompletionSnapshot,
  DropSourceSnapshot,
  DungeonSnapshot,
  MasteryActionSnapshot,
  ModEffectSpec,
  MonsterSnapshot,
  MonsterSpecialSummary,
  PassiveCombatModifiers,
  PetSnapshot,
  SkillSnapshot,
  SlayerAreaEffectSnapshot,
  SlayerCategorySnapshot,
  SpecialAttackSpec,
  StrongholdSnapshot,
  SummoningMarkDetail,
} from "./types.ts";

const BASE_NAMESPACES = new Set(["melvorD", "melvorF"]);
const SUPPORTED_GAMEMODES = new Set(["melvorD:Standard", "melvorF:Hardcore"]);

export function isBaseNamespace(ns: string | undefined): boolean {
  return ns !== undefined && BASE_NAMESPACES.has(ns);
}

function num(val: unknown, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function safeCall<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function parseModEffects(rawMods: unknown): ModEffectSpec[] {
  if (!Array.isArray(rawMods)) return [];
  const out: ModEffectSpec[] = [];
  for (const entry of rawMods) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as {
      modifier?: { id?: string };
      id?: string;
      value?: unknown;
      skill?: { id?: string };
      currency?: { id?: string };
      category?: { id?: string };
      action?: { id?: string };
      item?: { id?: string };
      damageType?: { id?: string };
      realm?: { id?: string };
      subcategory?: { id?: string };
      effectGroup?: { id?: string };
    };
    const modifierId = e.modifier?.id ?? e.id;
    if (!modifierId || typeof e.value !== "number" || !Number.isFinite(e.value)) continue;
    out.push({
      modifierId,
      value: e.value,
      ...(e.skill?.id ? { skillId: e.skill.id } : {}),
      ...(e.currency?.id ? { currencyId: e.currency.id } : {}),
      ...(e.category?.id ? { categoryId: e.category.id } : {}),
      ...(e.action?.id ? { actionId: e.action.id } : {}),
      ...(e.item?.id ? { itemId: e.item.id } : {}),
      ...(e.damageType?.id ? { damageTypeId: e.damageType.id } : {}),
      ...(e.realm?.id ? { realmId: e.realm.id } : {}),
      ...(e.subcategory?.id ? { subcategoryId: e.subcategory.id } : {}),
      ...(e.effectGroup?.id ? { effectGroupId: e.effectGroup.id } : {}),
    });
  }
  return out;
}

function inspectCombatEffectApplicator(
  eff: unknown,
  scaleProb = 1
): { stunChance: number; stunTurns: number; healPct: number } {
  let stunChance = 0;
  let stunTurns = 0;
  let healPct = 0;
  if (!eff || typeof eff !== "object") return { stunChance, stunTurns, healPct };
  const e = eff as {
    // v1.3 SingleCombatEffectApplicator / TableCombatEffectApplicator
    effect?: { id?: string; parameters?: Record<string, { default?: number }> };
    baseChance?: number;
    initialParams?: Record<string, number>;
    table?: { totalWeight?: number; drops?: Array<{ effect?: unknown; applicator?: unknown; weight?: number }> };
    // Legacy test fallback
    type?: string;
    chance?: number;
    turns?: number;
  };
  if (e.table && Array.isArray(e.table.drops)) {
    const tw = Math.max(1, num(e.table.totalWeight, e.table.drops.length));
    const baseP = Math.max(0, Math.min(1, num(e.baseChance, 100) / 100)) * scaleProb;
    for (const drop of e.table.drops) {
      const w = Math.max(0, num(drop.weight, 1)) / tw;
      const sub = inspectCombatEffectApplicator(drop.applicator ?? drop, baseP * w);
      stunChance = Math.max(stunChance, sub.stunChance);
      stunTurns = Math.max(stunTurns, sub.stunTurns);
      healPct += sub.healPct;
    }
    return { stunChance, stunTurns, healPct };
  }
  const effId = String(e.effect?.id ?? e.type ?? "");
  if (!effId) return { stunChance, stunTurns, healPct };
  const chancePct = Math.max(0, Math.min(100, num(e.baseChance ?? e.chance, 100))) * scaleProb;
  const turns = Math.max(
    1,
    num(
      e.initialParams?.turns ??
        e.initialParams?.stacks ??
        e.effect?.parameters?.turns?.default ??
        e.turns,
      1
    )
  );
  // Frostburn only slows the one it lands on and deals damage; it is modelled as a damage-over-time.
  if (effId.includes("Stun") || effId.includes("Sleep") || effId.includes("Freeze")) {
    stunChance = Math.max(stunChance, chancePct);
    stunTurns = Math.max(stunTurns, turns);
  } else if (effId.includes("Heal") || effId.includes("Regen")) {
    const pctParam = num(e.initialParams?.percent ?? e.initialParams?.amount ?? e.effect?.parameters?.percent?.default, 0);
    if (pctParam > 0) {
      healPct += (chancePct / 100) * pctParam;
    } else if (typeof e.type === "string" && typeof e.chance === "number") {
      // Legacy mock shape
      healPct += e.chance * scaleProb;
    }
  }
  return { stunChance, stunTurns, healPct };
}

function extractSpecialAttackSpecs(
  rawSpecs: unknown,
  overrideChances?: number[],
  forceChance?: number
): SpecialAttackSpec[] {
  if (!Array.isArray(rawSpecs)) return [];
  const out: SpecialAttackSpec[] = [];
  rawSpecs.forEach((raw, idx) => {
    if (!raw || typeof raw !== "object") return;
    const s = raw as {
      chance?: number;
      defaultChance?: number;
      attack?: {
        id?: string;
        defaultChance?: number;
        attackCount?: number;
        attackInterval?: number;
        cantMiss?: boolean;
        lifesteal?: number;
        isDragonbreath?: boolean;
        onhitEffects?: unknown[];
        prehitEffects?: unknown[];
        damage?: Array<{
          damageType?: string;
          minPercent?: number;
          maxPercent?: number;
          minRoll?: string;
          maxRoll?: string;
          fixedValue?: number;
          roll?: boolean;
          character?: string;
        }>;
      };
    };
    const atk = s.attack ?? (s as unknown as NonNullable<typeof s.attack>);
    if (!atk) return;
    const overrideCh = Array.isArray(overrideChances) && typeof overrideChances[idx] === "number"
      ? overrideChances[idx]
      : undefined;
    const chance = Math.max(
      0,
      forceChance ?? overrideCh ?? num(s.chance ?? s.defaultChance, num(atk.defaultChance, 0))
    );
    if (chance <= 0) return;
    let stunChance = 0;
    let stunTurns = 0;
    let healPct = 0;
    for (const eff of [...(atk.prehitEffects ?? []), ...(atk.onhitEffects ?? [])]) {
      const res = inspectCombatEffectApplicator(eff, 1);
      stunChance = Math.max(stunChance, res.stunChance);
      stunTurns = Math.max(stunTurns, res.stunTurns);
      healPct += res.healPct;
    }
    const damageEntries = (atk.damage ?? []).map((d) => ({
      kind: String(d?.maxRoll ?? d?.damageType ?? "Normal"),
      minPct: num(d?.minPercent, d?.minRoll ? 100 : 0),
      maxPct: num(d?.maxPercent, 100),
      fixedValue: num(d?.fixedValue, 0),
      roll: d?.roll !== false,
      character: String(d?.character ?? "Attacker"),
    }));
    // Melvor uses attackInterval === -1 to mean "inherit weapon attack interval"; preserve as 0 rather than clamping to 50ms.
    const rawInt = num(atk.attackInterval, -1);
    const attackIntervalMs = rawInt > 0 ? Math.max(50, rawInt) : 0;
    out.push({
      ...(atk.id ? { id: atk.id } : {}),
      chance,
      attackCount: Math.max(1, num(atk.attackCount, 1)),
      attackIntervalMs,
      cantMiss: Boolean(atk.cantMiss),
      lifestealPct: num(atk.lifesteal, 0),
      isDragonbreath: Boolean(atk.isDragonbreath),
      stunChance,
      stunTurns,
      healPct,
      damageEntries,
    });
  });
  return out;
}

function querySkillMod(gameObj: Game, key: string, skill: AnySkill): number {
  try {
    const mods = gameObj.modifiers as unknown as {
      getValue?: (id: string, query: unknown) => number;
    };
    // A class instance in game, a plain object in the web adapter (despite the typed class).
    let q: object | undefined = "modQuery" in skill && typeof skill.modQuery === "object" && skill.modQuery !== null
      ? skill.modQuery
      : undefined;
    // The live game's skill query names no realm, which hides realm-scoped mastery pool and Astrology
    // bonuses. The web adapter's plain query already names one.
    const realm = "defaultRealm" in gameObj ? gameObj.defaultRealm : undefined;
    if (realm && q && q.constructor !== Object) {
      // Same class the game builds action queries with: `new ModifierQuery({ skill, realm })`.
      const Query = q.constructor as new (scope: { skill: AnySkill; realm: unknown }) => object;
      q = new Query({ skill, realm });
    }
    if (typeof mods?.getValue === "function" && q !== undefined) {
      return num(mods.getValue(key, q));
    }
  } catch {
    // Fallback to 0 when modifier query is unavailable on mock objects.
  }
  return 0;
}

function readModifierNumber(mods: unknown, prop: string): number {
  if (!mods || typeof mods !== "object") return 0;
  return num((mods as Record<string, unknown>)[prop]);
}

function baseIntervalForLive(act: Record<string, unknown>, fallbackSkillBase = 0): number {
  const baseMin = num(act.baseMinInterval, 0);
  const baseMax = num(act.baseMaxInterval, 0);
  if (baseMin > 0 && baseMax > 0) return (baseMin + baseMax) / 2;
  const own = num(act.baseInterval, 0);
  return Math.max(0, own > 0 ? own : fallbackSkillBase);
}

/** A Fishing catch samples whole ticks between separately modified bounds. */
function readFishingInterval(
  gameObj: Game,
  skill: { getActionModifierQuery?: (action: unknown) => unknown },
  action: Record<string, unknown>,
  id: string
): MasteryActionSnapshot["fishingInterval"] {
  if (!SUPPORTED_GAMEMODES.has(gameObj.currentGamemode?.id ?? "") || !skill.getActionModifierQuery) return undefined;
  let minMs: number;
  let maxMs: number;
  if ("baseMinInterval" in action || "baseMaxInterval" in action) {
    minMs = num(action.baseMinInterval, NaN);
    maxMs = num(action.baseMaxInterval, NaN);
    if (!(minMs > 0 && maxMs >= minMs)) return undefined;
  } else {
    // The browser's raw action has the catalog mean, not its bounds. Do not
    // attach the static bounds to an action with a different captured mean.
    const bounds = FISHING_BASE_INTERVALS[id];
    if (!bounds || action.baseInterval !== (bounds[0] + bounds[1]) / 2) return undefined;
    [minMs, maxMs] = bounds;
  }

  const mods = gameObj.modifiers as unknown as { getValue?: (id: string, query: unknown) => number };
  if (typeof mods?.getValue !== "function") return undefined;
  return safeCall(() => {
    const query = skill.getActionModifierQuery!(action);
    if (query == null) return undefined;
    const modifierPct = mods.getValue!("melvorD:skillInterval", query);
    const flatMs = mods.getValue!("melvorD:flatSkillInterval", query);
    if (!Number.isFinite(modifierPct) || !Number.isFinite(flatMs)) return undefined;
    return { minMs, maxMs, modifierPct, flatMs };
  }, undefined);
}

/** A currency query also scoped to Normal damage (all base-game monsters), for resistance-based payouts. */
function normalResistanceQuery(gameObj: Game, currency: unknown, currencyQuery: object): object {
  const queryClass = currencyQuery.constructor;
  if (queryClass === Object || !("damageTypes" in gameObj)) return { ...currencyQuery, damageTypeId: "melvorD:Normal" };
  const damageTypes = gameObj.damageTypes as { getObjectByID?: (id: string) => unknown };
  // Same class the game builds its own scoped queries with.
  const Query = queryClass as new (scope: { currency: unknown; damageType: unknown }) => object;
  return new Query({ currency, damageType: damageTypes.getObjectByID?.("melvorD:Normal") });
}

/** Live combat GP modifiers, beyond the global GP% share. */
function readCombatGpBonuses(gameObj: Game): CombatGpBonuses {
  const gp = gameObj.gp as unknown as { modQuery?: unknown } | undefined;
  const mods = gameObj.modifiers as unknown as { getValue?: (id: string, q: unknown) => number } | undefined;
  const currencyQuery = gp?.modQuery;
  if (!currencyQuery || typeof mods?.getValue !== "function") return {};
  const resistanceQuery = normalResistanceQuery(gameObj, gp, currencyQuery as object);
  const read = (id: string, q: unknown = currencyQuery): number => num(safeCall(() => mods.getValue!(id, q), 0), 0);
  return {
    combatGainPct: read("melvorD:currencyGainFromCombat"),
    dropGainPct: read("melvorD:currencyGainFromMonsterDrops"),
    slayerDropGainPct: read("melvorD:currencyGainFromSlayerTaskMonsterDrops"),
    flatPerDrop: read("melvorD:flatCurrencyGainFromMonsterDrops"),
    flatPerReward: read("melvorD:flatCurrencyGain"),
    perHit: read("melvorD:flatCurrencyGainOnEnemyHit"),
    perHitPerCombatLevel: read("melvorD:flatCurrencyGainOnEnemyHitBasedOnCombatLevel"),
    perTaskHitPerResistance: read("melvorD:flatCurrencyGainOnHitOnSlayerTask", resistanceQuery),
    whenHitPerResistance: read("melvorD:flatCurrencyGainWhenHitBasedOnResistance", resistanceQuery),
    damagePct: read("melvorD:currencyGainPerDamageDealt"),
    meleeDamagePct: read("melvorD:currencyGainPerMeleeDamageDealt"),
    rangedDamagePct: read("melvorD:currencyGainPerRangedDamageDealt"),
    magicDamagePct: read("melvorD:currencyGainPerMagicDamageDealt"),
    magicTaskDamagePct: read("melvorD:currencyGainPerMagicDamageDealtOnSlayerTask"),
    summonDamagePct: read("melvorD:currencyGainBasedOnSummonDamage"),
    damagePctPerMillionGp: read("melvorD:currencyGainPerDamageDealtBasedOnCurrencyAmount"),
    minDamagePct: read("melvorD:minCurrencyMultiplierPerDamage"),
    maxDamagePct: read("melvorD:maxCurrencyMultiplierPerDamage"),
    lifestealPct: read("melvorD:currencyGainFromLifesteal"),
    regenPct: read("melvorD:currencyGainOnRegenBasedOnHPGained"),
    killEvasionPct: read("melvorD:currencyGainOnMonsterKillBasedOnEvasion"),
    killPerCombatLevel: read("melvorD:flatCurrencyGainOnMonsterKillBasedOnCombatLevel"),
  };
}

/** GP bonuses from current gear, pets and other live modifiers for one Agility obstacle. */
function readAgilityGpBonuses(
  skill: AnySkill,
  action: unknown,
  gameObj: Game | undefined
): Pick<MasteryActionSnapshot, "agilityGpGainPct" | "agilityFlatGp"> {
  const gp = gameObj?.gp as unknown as { modQuery?: unknown } | undefined;
  const mods = gameObj?.modifiers as unknown as { getValue?: (id: string, q: unknown) => number } | undefined;
  const agility = skill as unknown as {
    getCurrencyModifierQuery?: (currency: unknown, action: unknown) => unknown;
    getCurrencyModifier?: (currency: unknown, action: unknown) => number;
  };
  if (!gp?.modQuery || typeof mods?.getValue !== "function") return {};
  const query = agility.getCurrencyModifierQuery?.(gp, action);
  const read = (id: string, q: unknown): number => num(safeCall(() => mods.getValue!(id, q), 0), 0);
  const native = safeCall(() => agility.getCurrencyModifier?.(gp, action), undefined);
  if (native === undefined && !query) return {};
  // The native total includes obstacle-specific bonuses as well as the separately modeled global GP.
  const total = native ?? read("melvorD:currencyGain", query);
  return {
    agilityGpGainPct: total - read("melvorD:currencyGain", gp.modQuery),
    agilityFlatGp: read("melvorD:flatCurrencyGain", query ?? gp.modQuery),
  };
}

/** GP bonuses from current gear, pets and other live modifiers for one Thieving NPC. */
function readThievingGpBonuses(
  skill: AnySkill,
  action: unknown,
  gameObj: Game | undefined
): Pick<MasteryActionSnapshot, "thievingGpGainPct" | "thievingFlatGp" | "thievingFlatRewardGp" | "thievingMinGpPct"> {
  const gp = gameObj?.gp as unknown as { modQuery?: unknown } | undefined;
  const mods = gameObj?.modifiers as unknown as { getValue?: (id: string, q: unknown) => number } | undefined;
  const thieving = skill as unknown as { getCurrencyModifierQuery?: (currency: unknown, action: unknown) => unknown };
  if (!gp?.modQuery || typeof mods?.getValue !== "function" || !thieving.getCurrencyModifierQuery) return {};
  const query = thieving.getCurrencyModifierQuery(gp, action);
  const read = (id: string, q: unknown): number => num(safeCall(() => mods.getValue!(id, q), 0), 0);
  return {
    // The global share is already in `globalModifiers.currencyGainPct`.
    thievingGpGainPct: read("melvorD:currencyGain", query) - read("melvorD:currencyGain", gp.modQuery),
    // The client queries both Thieving-specific bonuses by currency alone. NPC mastery affects currencyGain.
    thievingFlatGp: read("melvorD:flatThievingCurrencyGain", gp.modQuery),
    thievingFlatRewardGp: read("melvorD:flatCurrencyGain", query),
    thievingMinGpPct: read("melvorD:minThievingCurrencyGain", gp.modQuery),
  };
}

/** Reads base-game selectable recipe alternatives, keeping inputs and output multipliers together. */
function readAlternativeCosts(
  action: Record<string, unknown>
): Pick<MasteryActionSnapshot, "alternativeCosts"> {
  const rawAlternatives = action.alternativeCosts;
  if (rawAlternatives === undefined) return {};
  const invalid: Pick<MasteryActionSnapshot, "alternativeCosts"> = { alternativeCosts: [] };
  if (!Array.isArray(rawAlternatives)) return invalid;
  if (!rawAlternatives.length) return {};
  const alternatives: NonNullable<MasteryActionSnapshot["alternativeCosts"]> = [];
  for (const rawAlt of rawAlternatives) {
    if (!rawAlt || typeof rawAlt !== "object") return invalid;
    const alt = rawAlt as { itemCosts?: unknown; quantityMultiplier?: unknown };
    if (!Array.isArray(alt.itemCosts) || !alt.itemCosts.length) return invalid;
    const itemCosts: Array<{ itemId: string; quantity: number }> = [];
    let baseOnly = true;
    for (const rawCost of alt.itemCosts) {
      const cost = rawCost as { item?: { id?: unknown }; itemId?: unknown; quantity?: unknown } | undefined;
      const itemId =
        typeof cost?.itemId === "string"
          ? cost.itemId
          : typeof cost?.item?.id === "string"
            ? cost.item.id
            : undefined;
      const rawQuantity = num(cost?.quantity, 0);
      if (!itemId || !(rawQuantity > 0)) return invalid;
      if (!itemId.startsWith("melvorD:") && !itemId.startsWith("melvorF:")) baseOnly = false;
      itemCosts.push({ itemId, quantity: Math.max(1, rawQuantity) });
    }
    if (!baseOnly) continue;
    const quantityMultiplier = num(alt.quantityMultiplier, 0);
    if (!(quantityMultiplier > 0)) return invalid;
    alternatives.push({ itemCosts, quantityMultiplier });
  }
  return alternatives.length ? { alternativeCosts: alternatives } : invalid;
}

type Recipe = Pick<MasteryActionSnapshot, "id" | "inputs" | "productQty" | "alternativeCosts">;

export function requiresAlternativeCost(action: Pick<Recipe, "id" | "alternativeCosts">): boolean {
  return action.alternativeCosts !== undefined || action.id === "melvorF:Arrow_Shafts";
}

/** One complete basket per choice. An absent or invalid shaft capture supplies no recipe. */
export function alternativeRecipes<T extends Recipe>(action: T): T[] {
  const variants: T[] = [];
  for (const option of action.alternativeCosts ?? []) {
    if (!option.itemCosts.length || !Number.isFinite(option.quantityMultiplier) || !(option.quantityMultiplier > 0) ||
        option.itemCosts.some((cost) => !cost.itemId || !Number.isFinite(cost.quantity) || !(cost.quantity > 0))) continue;
    const inputs = [...action.inputs];
    for (const cost of option.itemCosts) {
      const index = inputs.findIndex((input) => input.itemId === cost.itemId);
      if (index < 0) inputs.push(cost);
      else inputs[index] = { itemId: cost.itemId, quantity: inputs[index]!.quantity + cost.quantity };
    }
    variants.push({ ...action, inputs, productQty: action.productQty * option.quantityMultiplier });
  }
  return variants;
}

/** Reads undiscounted Summoning inputs separately from the current action's cost modifiers. */
function readSummoningCosts(
  action: Record<string, unknown>,
  skill: AnySkill,
  gameObj?: Game
): Pick<MasteryActionSnapshot, "nonShardOptions" | "currencyCosts" | "summoningCostModifiers"> {
  const result: Pick<MasteryActionSnapshot, "nonShardOptions" | "currencyCosts" | "summoningCostModifiers"> = {};
  const capturedOptions = action.nonShardOptions as MasteryActionSnapshot["nonShardOptions"];
  const liveOptions = action.nonShardItemCosts as Array<{ id: string; sellsFor?: { quantity?: number } }> | undefined;
  if (capturedOptions !== undefined) {
    result.nonShardOptions = capturedOptions.map(({ itemId, quantity }) => ({ itemId, quantity }));
  } else if (Array.isArray(liveOptions)) {
    const options: NonNullable<MasteryActionSnapshot["nonShardOptions"]> = [];
    for (const item of liveOptions) {
      const sale = item.sellsFor?.quantity;
      if (typeof sale !== "number" || !Number.isFinite(sale)) break;
      options.push({ itemId: item.id, quantity: Math.ceil(1000 / Math.max(20, sale)) });
    }
    if (options.length === liveOptions.length) result.nonShardOptions = options;
  }

  const currencyCosts = action.currencyCosts as Array<{ currency: { id: string }; quantity: number }> | undefined;
  if (Array.isArray(currencyCosts)) {
    result.currencyCosts = currencyCosts.map(({ currency, quantity }) => ({ currencyId: currency.id, quantity }));
  }

  const mods = gameObj?.modifiers as unknown as { getValue?: (id: string, query?: unknown) => number } | undefined;
  const summoning = skill as unknown as { getActionModifierQuery?: (recipe: unknown) => unknown };
  if (mods?.getValue && summoning.getActionModifierQuery) {
    const query = summoning.getActionModifierQuery(action);
    const read = (key: string, scope?: unknown): number => num(safeCall(() => mods.getValue!(`melvorD:${key}`, scope), 0));
    const tier = action.tier;
    const tierModifier = tier === 1 || tier === 2 || tier === 3 ? read(`flatTier${tier}SummoningShardCost`) : 0;
    const shardCostReductionPct = read("skillCostReduction", query);
    result.summoningCostModifiers = {
      shardCostReductionPct,
      nonShardCostReductionPct: shardCostReductionPct + read("nonShardSummoningCostReduction", query),
      flatShardCost: read("flatSummoningShardCost", query) + tierModifier,
      ...(action.id === "melvorF:Salamander" && read("disableSalamanderItemReduction") > 0
        ? { disableNonShardItemReduction: true }
        : {}),
    };
  }
  return result;
}

function extractMasteryActions(skill: AnySkill, gameObj?: Game): MasteryActionSnapshot[] {
  const swm = skill as unknown as {
    actions?: { allObjects?: Iterable<unknown> };
    actionMastery?: Map<unknown, { xp?: number; level?: number }>;
    getMasteryLevel?: (a: unknown) => number;
    itemChance?: number;
    getActionModifierQuery?: (a: unknown) => unknown;
    getUncappedCostReduction?: (a: unknown, item: unknown) => number;
    getFlatCostReduction?: (a: unknown, item: unknown) => number;
  };
  const actions: MasteryActionSnapshot[] = [];
  const rawActions = swm.actions?.allObjects;
  if (!rawActions) return actions;
  // Smithing, Fletching, Runecrafting, Herblore, Summoning, Mining, Thieving, and Crafting keep `baseInterval` on the skill;
  // Astrology keeps `baseInterval = 3000` on its constructor.
  let skillBaseInterval = num((skill as unknown as { baseInterval?: number }).baseInterval, 0);
  if (skillBaseInterval <= 0) {
    const ctorBase = num((skill.constructor as unknown as { baseInterval?: number } | undefined)?.baseInterval, 0);
    if (ctorBase > 0) skillBaseInterval = ctorBase;
    else if (skill.id === "melvorD:Astrology") skillBaseInterval = 3000;
  }
  const thievingItemChanceFrac =
    typeof swm.itemChance === "number" && Number.isFinite(swm.itemChance)
      ? Math.max(0, Math.min(1, swm.itemChance / 100))
      : 0.75;
  const gameSettings = gameObj && "settings" in gameObj && typeof gameObj.settings === "object" && gameObj.settings !== null
    ? gameObj.settings
    : undefined;
  const perfectCookingEnabled = gameSettings && "enablePerfectCooking" in gameSettings &&
    typeof gameSettings.enablePerfectCooking === "boolean" ? gameSettings.enablePerfectCooking : undefined;
  const cookingObj = (gameObj as unknown as {
    cooking?: {
      getRecipePerfectChance?: (r: unknown) => number;
      getRecipeSuccessChance?: (r: unknown) => number;
    };
  } | undefined)?.cooking;

  const smithing = skill.id === "melvorD:Smithing";

  for (const raw of rawActions) {
    const act = raw as Record<string, unknown>;
    if (act.hasMastery === false) continue;
    const ns = typeof act.namespace === "string" ? act.namespace : undefined;
    if (!isBaseNamespace(ns)) continue;
    const id = String(act.id ?? "");
    if (!id) continue;

    const masteryEntry = swm.actionMastery?.get?.(raw);
    const masteryLevel = Math.max(
      1,
      Math.min(
        BASE_GAME_MASTERY_CAP,
        num(masteryEntry?.level ?? swm.getMasteryLevel?.(raw), 1)
      )
    );
    const masteryXp = num(masteryEntry?.xp, 0);

    const product = act.product as { id?: string } | undefined;
    const inputs: Array<{ itemId: string; quantity: number }> = [];
    const itemCosts = act.itemCosts as Array<{ item?: { id?: string }; quantity?: number }> | undefined;
    if (Array.isArray(itemCosts)) {
      for (const cost of itemCosts) {
        if (cost?.item?.id) {
          inputs.push({ itemId: cost.item.id, quantity: Math.max(1, num(cost.quantity, 1)) });
        }
      }
    }
    const primaryItem = act.primaryItem as { id?: string } | undefined;
    if (primaryItem?.id) {
      inputs.push({ itemId: primaryItem.id, quantity: 1 });
    }
    const seedCost = act.seedCost as { item?: { id?: string }; quantity?: number } | undefined;
    if (seedCost?.item?.id) {
      inputs.push({ itemId: seedCost.item.id, quantity: Math.max(1, num(seedCost.quantity, 1)) });
    }
    const logItem = act.log as { id?: string } | undefined;
    if (logItem?.id) {
      inputs.push({ itemId: logItem.id, quantity: 1 });
    }

    const skillWithInterval = skill as unknown as {
      modifyInterval?: (interval: number, action?: unknown) => number;
    };
    const liveBaseInterval = baseIntervalForLive(act, skillBaseInterval);
    const fishingInterval = skill.id === "melvorD:Fishing" && gameObj
      ? readFishingInterval(gameObj, swm, act, id)
      : undefined;
    let currentIntervalMs: number | undefined;
    if (fishingInterval) {
      const { minMs, maxMs, modifierPct, flatMs } = fishingInterval;
      const halve = readModifierNumber(gameObj?.modifiers, "halveSkillInterval") > 0;
      currentIntervalMs = (modifyInterval(minMs, modifierPct, flatMs, halve) +
        modifyInterval(maxMs, modifierPct, flatMs, halve)) / 2;
    } else if (typeof skillWithInterval.modifyInterval === "function" && liveBaseInterval > 0) {
      try {
        const live = num(skillWithInterval.modifyInterval(liveBaseInterval, raw), 0);
        if (live > 0) currentIntervalMs = live;
      } catch {
        currentIntervalMs = undefined;
      }
    }
    const potionList = act.potions as Array<{ id?: string }> | undefined;
    const potionIds = Array.isArray(potionList)
      ? potionList.map((p) => p?.id).filter((id): id is string => typeof id === "string")
      : undefined;

    const baseMin = num(act.baseMinInterval, 0);
    const baseMax = num(act.baseMaxInterval, 0);
    const baseIntervalMs =
      baseMin > 0 && baseMax > 0
        ? (baseMin + baseMax) / 2
        : Math.max(250, liveBaseInterval || 3000);

    const currencyDrops = act.currencyDrops as Array<{ currency?: { id?: string }; quantity?: number }> | undefined;
    const maxCurrencyGp = Array.isArray(currencyDrops)
      ? currencyDrops.find((c) => c?.currency?.id === "melvorD:GP")?.quantity
      : undefined;
    let expectedLootGp: number | undefined;
    if (skill.id === "melvorD:Thieving") {
      let lootGp = 0;
      const lt = act.lootTable as { totalWeight?: number; drops?: Array<{ item?: { sellsFor?: { quantity?: number } }; weight?: number; minQuantity?: number; maxQuantity?: number }> } | undefined;
      if (lt && Array.isArray(lt.drops) && num(lt.totalWeight, 0) > 0) {
        const tw = num(lt.totalWeight, 1);
        for (const d of lt.drops) {
          const avgQty = (num(d.minQuantity, 1) + num(d.maxQuantity, 1)) / 2;
          const gpVal = num(d.item?.sellsFor?.quantity, 0);
          lootGp += (num(d.weight, 0) / tw) * avgQty * gpVal * thievingItemChanceFrac;
        }
      }
      expectedLootGp = lootGp;
    }
    const healsFor =
      skill.id === "melvorD:Cooking"
        ? num((product as { healsFor?: number } | undefined)?.healsFor, 0) || undefined
        : undefined;
    const perfectItem = act.perfectItem as { id?: string } | undefined;
    let perfectChancePct: number | undefined;
    let successChancePct: number | undefined;
    let cookingBaseSuccessPct: number | undefined;
    if (skill.id === "melvorD:Cooking") {
      const modifiers = gameObj?.modifiers as unknown as { getValue?: (id: string, query: unknown) => number } | undefined;
      if (swm.getActionModifierQuery && modifiers?.getValue) {
        const bonus = safeCall(() => modifiers.getValue!("melvorD:successfulCookChance", swm.getActionModifierQuery!(raw)), NaN);
        if (Number.isFinite(bonus)) cookingBaseSuccessPct = 70 + bonus - 0.6 * masteryLevel;
      }
      const livePerf = safeCall(() => cookingObj?.getRecipePerfectChance?.(raw), undefined);
      if (typeof livePerf === "number" && Number.isFinite(livePerf)) {
        perfectChancePct = Math.max(0, Math.min(100, livePerf));
      }
      const liveSucc = safeCall(() => cookingObj?.getRecipeSuccessChance?.(raw), undefined);
      if (typeof liveSucc === "number" && Number.isFinite(liveSucc)) {
        successChancePct = Math.max(0, Math.min(100, liveSucc));
      }
    }
    let smithingModifiers: MasteryActionSnapshot["smithingModifiers"];
    if (smithing) {
      const mods = gameObj?.modifiers as unknown as { getValue?: (id: string, query: unknown) => number } | undefined;
      const query = swm.getActionModifierQuery?.(raw);
      const read = (key: string) => safeCall(
        () => num(mods?.getValue?.(`melvorD:${key}`, query), readModifierNumber(gameObj?.modifiers, key)),
        readModifierNumber(gameObj?.modifiers, key)
      );
      const coalCostPct = read("smithingCoalCost");
      const flatCoalCost = read("flatSmithingCoalCost");
      const removeCoalCosts = read("removeSmithingCoalCosts") > 0;
      const skillCostReductionPct = read("skillCostReduction");
      // Live cost getters already include the coal reductions. Only the residual is unexplained.
      const itemCostModified = itemCosts?.some(({ item }) => {
        if (!item) return false;
        const coal = item.id === "melvorD:Coal_Ore";
        return safeCall(() => num(swm.getUncappedCostReduction?.(raw, item)), 0) !== (coal ? -coalCostPct : 0) ||
          safeCall(() => num(swm.getFlatCostReduction?.(raw, item)), 0) !== (coal ? -flatCoalCost : 0);
      }) ?? false;
      const additionalProductChancePct = read("additionalPrimaryProductChance");
      const usesCoal = inputs.some((input) => input.itemId === "melvorD:Coal_Ore");
      if (skillCostReductionPct || itemCostModified || additionalProductChancePct || (usesCoal && (coalCostPct || flatCoalCost || removeCoalCosts))) {
        smithingModifiers = {
          coalCostPct: usesCoal ? coalCostPct : 0,
          flatCoalCost: usesCoal ? flatCoalCost : 0,
          removeCoalCosts: usesCoal && removeCoalCosts,
          skillCostReductionPct,
          itemCostModified,
          additionalProductChancePct,
        };
        const level = "virtualLevel" in skill && typeof skill.virtualLevel === "number" ? skill.virtualLevel : skill.level;
        if (gameObj?.currentGamemode?.id === "melvorD:Standard" &&
            applySmithingCape(id, level, inputs, smithingModifiers)) smithingModifiers.pricedCape = true;
      }
    }
    const bonfireXpBonusPct =
      skill.id === "melvorD:Firemaking" && typeof act.bonfireXPBonus === "number"
        ? Math.max(0, num(act.bonfireXPBonus, 0))
        : undefined;

    actions.push({
      id,
      name: String(act.name ?? id),
      levelReq: Math.max(1, num(act.level, 1)),
      masteryLevel,
      masteryXp,
      capturedMasteryLevel: masteryLevel,
      baseIntervalMs,
      baseXp: Math.max(0, num(act.baseExperience, 0)),
      productId: product?.id,
      productQty: Math.max(1, num(act.baseQuantity, 1)),
      inputs,
      ...readAlternativeCosts(act),
      ...(smithingModifiers ? { smithingModifiers } : {}),
      ...(skill.id === "melvorD:Summoning" ? readSummoningCosts(act, skill, gameObj) : {}),
      category: typeof (act.category as { id?: string } | undefined)?.id === "string"
        ? (act.category as { id: string }).id
        : undefined,
      perception: typeof act.perception === "number" ? act.perception : undefined,
      respawnMs: typeof act.baseRespawnInterval === "number" ? act.baseRespawnInterval : undefined,
      growthMs: typeof act.baseInterval === "number" && skill.id === "melvorD:Farming"
        ? act.baseInterval
        : undefined,
      currentIntervalMs,
      ...(fishingInterval ? { fishingInterval } : {}),
      potionIds: potionIds && potionIds.length > 0 ? potionIds : undefined,
      ...(typeof maxCurrencyGp === "number" ? { maxCurrencyGp } : {}),
      ...(skill.id === "melvorD:Thieving" ? readThievingGpBonuses(skill, raw, gameObj) : {}),
      ...(skill.id === "melvorD:Agility" ? readAgilityGpBonuses(skill, raw, gameObj) : {}),
      ...(typeof expectedLootGp === "number" ? { expectedLootGp } : {}),
      ...(typeof act.giveGems === "boolean" ? { giveGems: act.giveGems } : {}),
      ...(typeof healsFor === "number" ? { healsFor } : {}),
      ...(perfectItem?.id ? { perfectProductId: perfectItem.id } : {}),
      ...(typeof perfectChancePct === "number" ? { perfectChancePct } : {}),
      ...(typeof successChancePct === "number" ? { successChancePct } : {}),
      ...(skill.id === "melvorD:Cooking" ? {
        cookingBaseSuccessPct,
        perfectCookingEnabled,
      } : {}),
      ...(typeof act.hasMastery === "boolean" ? { hasMastery: act.hasMastery } : {}),
      ...(seedCost?.item?.id ? { seedItemId: seedCost.item.id, seedCostQty: Math.max(1, num(seedCost.quantity, 1)) } : {}),
      ...(typeof act.tier === "number" ? { tier: act.tier } : {}),
      ...(typeof bonfireXpBonusPct === "number" ? { bonfireXpBonusPct } : {}),
    });
  }
  return actions;
}

/**
 * Live `masteryModifiedInterval` (ms) when the skill defines it as a constant (v1.3.1: Smithing
 * 1700, Fletching 1300, Crafting 1650, Runecrafting 1700, Herblore 1700, Summoning 4850).
 * Firemaking (`activeRecipe.baseInterval * 0.6`) and Cooking
 * (`getRecipeMasteryModifiedInterval(activeRecipe)`) derive it from the selected recipe, so the
 * getter is invoked on a receiver without an active recipe: a constant getter still returns its
 * value, a recipe-driven one reports absent and keeps the mod's per-action formula.
 */
function readActionIndependentMasteryIntervalMs(swm: object): number | undefined {
  return safeCall(() => {
    let desc: PropertyDescriptor | undefined;
    for (let owner: unknown = swm; owner && !desc; owner = Object.getPrototypeOf(owner)) {
      desc = Object.getOwnPropertyDescriptor(owner, "masteryModifiedInterval");
    }
    if (!desc) return undefined;
    if (typeof desc.get !== "function") {
      const value = desc.value as unknown;
      return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
    }
    let touchedActiveRecipe = false;
    const probe = Object.create(Object.getPrototypeOf(swm)) as Record<string, unknown>;
    for (const key of ["activeRecipe", "activeAction"]) {
      Object.defineProperty(probe, key, {
        configurable: true,
        get() {
          touchedActiveRecipe = true;
          return undefined;
        },
      });
    }
    const value = desc.get.call(probe) as unknown;
    if (touchedActiveRecipe || typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
    return value;
  }, undefined);
}

function buildSkillsSnapshot(gameObj: Game): Record<string, SkillSnapshot> {
  const result: Record<string, SkillSnapshot> = {};
  const allSkills = gameObj.skills?.allObjects ?? [];
  const defaultRealm = gameObj.defaultRealm;

  for (const skill of allSkills) {
    if (!isBaseNamespace(skill.namespace)) continue;
    const swm = skill as unknown as {
      hasMastery?: boolean;
      _masteryPoolXP?: Map<unknown, number>;
      getMasteryPoolCap?: (r: unknown) => number;
      getBaseMasteryPoolCap?: (r: unknown) => number;
      actions?: { allObjects?: unknown[] };
      getXPModifier?: (a?: unknown) => number;
      getMasteryXPModifier?: (a?: unknown) => number;
      getPercentageIntervalModifier?: (a?: unknown) => number;
      getFlatIntervalModifier?: (a?: unknown) => number;
      getTrueTotalMasteryActionsInRealm?: (r: unknown) => number;
      totalUnlockedMasteryActionsInRealm?: { get?: (r: unknown) => number | undefined };
      getTotalCurrentMasteryLevelInRealm?: (r: unknown) => number;
      realmMasteryUnlockLevels?: readonly number[];
      masteryTokenChance?: number;
      getMasteryLevel?: (a: unknown) => number;
    };
    const hasMastery = Boolean(swm.hasMastery);
    const masteryActions = hasMastery ? extractMasteryActions(skill, gameObj) : [];
    const sampleRawAction = swm.actions?.allObjects?.[0];
    const fallbackPoolCap = masteryActions.length * 500_000;
    const realmPoolCap =
      hasMastery && defaultRealm && typeof swm.getBaseMasteryPoolCap === "function"
        ? safeCall(() => num(swm.getBaseMasteryPoolCap!(defaultRealm), 0), 0)
        : 0;
    const basePoolCap = realmPoolCap > 0 ? realmPoolCap : fallbackPoolCap;
    const masteryPoolXp = hasMastery && defaultRealm ? num(swm._masteryPoolXP?.get?.(defaultRealm), 0) : 0;
    if ((skill.id === "melvorD:Summoning" || skill.id === "melvorD:Agility") && basePoolCap > 0) {
      for (const action of masteryActions) {
        action.capturedMasteryLevel = action.masteryLevel;
        action.capturedPoolPct = 100 * masteryPoolXp / basePoolCap;
      }
    }
    const effectivePoolCap =
      hasMastery && defaultRealm && typeof swm.getMasteryPoolCap === "function"
        ? safeCall(() => num(swm.getMasteryPoolCap!(defaultRealm), basePoolCap), basePoolCap)
        : basePoolCap;

    const realmTotalRaw =
      hasMastery && defaultRealm && typeof swm.getTrueTotalMasteryActionsInRealm === "function"
        ? safeCall(() => num(swm.getTrueTotalMasteryActionsInRealm!(defaultRealm), 0), 0)
        : 0;
    const realmTotalMasteryActions = Math.max(masteryActions.length, realmTotalRaw);
    const realmUnlockedRaw =
      hasMastery && defaultRealm ? num(swm.totalUnlockedMasteryActionsInRealm?.get?.(defaultRealm), 0) : 0;
    // Fallback counts unlocks at the PLAYER'S CURRENT level (clamped 1..99), never at 99, so a
    // low-level or mocked snapshot cannot inflate masteryFormulaCounts' U.
    const currentLevelGuard = Math.min(99, Math.max(1, num(skill.level, 1)));
    const realmUnlockedMasteryActions =
      realmUnlockedRaw > 0
        ? realmUnlockedRaw
        : masteryActions.reduce((n, a) => a.levelReq <= currentLevelGuard ? n + 1 : n, 0);
    const realmCurrentRaw =
      hasMastery && defaultRealm && typeof swm.getTotalCurrentMasteryLevelInRealm === "function"
        ? safeCall(() => num(swm.getTotalCurrentMasteryLevelInRealm!(defaultRealm), 0), 0)
        : 0;
    const realmCurrentMasteryLevels =
      realmCurrentRaw > 0 ? realmCurrentRaw : masteryActions.reduce((sum, a) => sum + a.masteryLevel, 0);
    const offItemChancePctForTokens = readModifierNumber(gameObj.modifiers, "offItemChance");
    const tokenChanceRaw = safeCall(
      () => (typeof swm.masteryTokenChance === "number" ? swm.masteryTokenChance : NaN),
      NaN
    );
    const masteryTokenChancePct =
      Number.isFinite(tokenChanceRaw) && tokenChanceRaw >= 0
        ? tokenChanceRaw
        : (realmUnlockedMasteryActions / 185) * (1 + offItemChancePctForTokens / 100);
    const masteryModifiedIntervalMs = readActionIndependentMasteryIntervalMs(swm);

    const presBonus = querySkillMod(gameObj, "melvorD:skillPreservationChance", skill);
    const presBypass = readModifierNumber(gameObj.modifiers, "bypassGlobalPreservationChance");
    const presCapMod = querySkillMod(gameObj, "melvorD:skillPreservationCap", skill);

    // Prefer skill-scoped `modQuery` over sampling `actions.allObjects[0]` so action-specific bonuses
    // (such as Woodcutting M99 -200ms on Normal Tree or Agility obstacle [0] -36%) do not leak skill-wide.
    const hasSkillModQuery =
      typeof (gameObj.modifiers as unknown as { getValue?: unknown })?.getValue === "function" &&
      (skill as unknown as { modQuery?: unknown }).modQuery !== undefined;
    const nonCombatGlobalXp = !skill.isCombat ? readModifierNumber(gameObj.modifiers, "nonCombatSkillXP") : 0;

    const xpModPct = hasSkillModQuery
      ? querySkillMod(gameObj, "melvorD:skillXP", skill) + nonCombatGlobalXp
      : typeof swm.getXPModifier === "function" && sampleRawAction !== undefined
        ? safeCall(
            () => num(swm.getXPModifier!(sampleRawAction), 0),
            querySkillMod(gameObj, "melvorD:skillXP", skill) + nonCombatGlobalXp
          )
        : querySkillMod(gameObj, "melvorD:skillXP", skill) + nonCombatGlobalXp;
    const masteryXpModPct = hasSkillModQuery
      ? querySkillMod(gameObj, "melvorD:masteryXP", skill)
      : hasMastery && typeof swm.getMasteryXPModifier === "function" && sampleRawAction !== undefined
        ? safeCall(
            () => num(swm.getMasteryXPModifier!(sampleRawAction), 0),
            querySkillMod(gameObj, "melvorD:masteryXP", skill)
          )
        : querySkillMod(gameObj, "melvorD:masteryXP", skill);
    let intervalModPct = hasSkillModQuery
      ? querySkillMod(gameObj, "melvorD:skillInterval", skill)
      : typeof swm.getPercentageIntervalModifier === "function" && sampleRawAction !== undefined
        ? safeCall(
            () => num(swm.getPercentageIntervalModifier!(sampleRawAction), 0),
            querySkillMod(gameObj, "melvorD:skillInterval", skill)
          )
        : querySkillMod(gameObj, "melvorD:skillInterval", skill);
    if (
      !hasSkillModQuery &&
      skill.id === "melvorD:Firemaking" &&
      typeof swm.getPercentageIntervalModifier === "function" &&
      sampleRawAction !== undefined
    ) {
      // Firemaking bakes -0.1% interval per mastery level into the per-log modifier; normalize it
      // so the simulator can apply the correct mastery level for each log.
      const sampleLevel = safeCall(() => num(swm.getMasteryLevel?.(sampleRawAction), 1), 1);
      intervalModPct += sampleLevel * 0.1;
    }
    const flatIntervalModMs = hasSkillModQuery
      ? querySkillMod(gameObj, "melvorD:flatSkillInterval", skill)
      : typeof swm.getFlatIntervalModifier === "function" && sampleRawAction !== undefined
        ? safeCall(
            () => num(swm.getFlatIntervalModifier!(sampleRawAction), 0),
            querySkillMod(gameObj, "melvorD:flatSkillInterval", skill)
          )
        : querySkillMod(gameObj, "melvorD:flatSkillInterval", skill);

    let cookingPassiveSlotsUnlocked: number | undefined;
    if (skill.id === "melvorD:Cooking") {
      const cats = (skill as unknown as {
        categories?: { allObjects?: Array<{ upgradeOwned?: boolean; upgradeRequired?: boolean }> };
      }).categories?.allObjects;
      if (Array.isArray(cats) && cats.length > 0) {
        const ownedCats = cats.filter((c) => !c.upgradeRequired || Boolean(c.upgradeOwned)).length;
        cookingPassiveSlotsUnlocked = Math.max(0, Math.min(2, ownedCats - 1));
      }
    }

    result[skill.id] = {
      id: skill.id,
      name: String(skill.name ?? skill.id),
      level: skill.id === "melvorD:Hitpoints" ? Math.max(1, num(skill.level, 1)) : currentLevelGuard,
      virtualLevel: Math.max(1, num((skill as unknown as { virtualLevel?: number }).virtualLevel ?? skill.level, 1)),
      xp: num(skill.xp, 0),
      unlocked: Boolean((skill as unknown as { isUnlocked?: boolean }).isUnlocked ?? true),
      isCombat: Boolean(skill.isCombat),
      hasMastery,
      masteryPoolXp,
      baseMasteryPoolCap: basePoolCap,
      effectiveMasteryPoolCap: Math.max(basePoolCap, effectivePoolCap),
      masteryActions,
      xpModPct,
      masteryXpModPct,
      intervalModPct,
      flatIntervalModMs,
      preservationPct: presBonus + presBypass,
      preservationCapPct: BASE_PRESERVATION_CAP_PCT + presCapMod,
      doublingPct:
        readModifierNumber(gameObj.modifiers, "globalItemDoublingChance") +
        querySkillMod(gameObj, "melvorD:skillItemDoublingChance", skill),
      flatPrimaryQty: querySkillMod(gameObj, "melvorD:flatBasePrimaryProductQuantity", skill),
      primaryQtyPct: querySkillMod(gameObj, "melvorD:basePrimaryProductQuantity", skill),
      petLocationChancePct: readModifierNumber(gameObj.modifiers, "skillPetLocationChance"),
      realmTotalMasteryActions,
      realmUnlockedMasteryActions,
      realmCurrentMasteryLevels,
      ...(swm.realmMasteryUnlockLevels ? { realmMasteryUnlockLevels: swm.realmMasteryUnlockLevels } : {}),
      masteryTokenChancePct,
      ...(masteryModifiedIntervalMs !== undefined ? { masteryModifiedIntervalMs } : {}),
      ...(hasMastery && typeof (swm as { getMasteryPoolBonusesInRealm?: (r: unknown) => Array<{ percent?: number; modifiers?: unknown }> }).getMasteryPoolBonusesInRealm === "function"
        ? {
            poolBonuses: safeCall(
              () =>
                (
                  (swm as { getMasteryPoolBonusesInRealm: (r: unknown) => Array<{ percent?: number; modifiers?: unknown }> }).getMasteryPoolBonusesInRealm(
                    defaultRealm
                  ) ?? []
                ).map((b) => ({
                  percent: num(b.percent, 0),
                  modifiers: parseModEffects(b.modifiers),
                })),
              []
            ),
          }
        : {}),
      ...(skill.id === "melvorD:Thieving"
        ? { baseStunIntervalMs: num((skill as unknown as { baseStunInterval?: number }).baseStunInterval, 3000) }
        : {}),
      ...(typeof cookingPassiveSlotsUnlocked === "number" ? { cookingPassiveSlotsUnlocked } : {}),
    };
  }
  return result;
}

function addItemSource(
  sourcesMap: Map<string, DropSourceSnapshot[]>,
  itemId: string | undefined,
  source: DropSourceSnapshot
): void {
  if (!itemId) return;
  let arr = sourcesMap.get(itemId);
  if (!arr) {
    arr = [];
    sourcesMap.set(itemId, arr);
  }
  arr.push(source);
}

function collectBaseItemSources(gameObj: Game): Map<string, DropSourceSnapshot[]> {
  const sources = new Map<string, DropSourceSnapshot[]>();

  for (const skill of gameObj.skills?.allObjects ?? []) {
    if (!isBaseNamespace(skill.namespace)) continue;
    const actions = (skill as unknown as { actions?: { allObjects?: Iterable<Record<string, unknown>> } }).actions?.allObjects;
    if (!actions) continue;
    for (const act of actions) {
      if (!isBaseNamespace(act.namespace as string | undefined)) continue;
      const actId = String(act.id ?? "");
      // Level and inputs alone cannot establish the prior finds and Cooking masteries needed to bake Lemon Cake.
      if (skill.id === "melvorD:Cooking" && actId === "melvorF:Lemon_Cake") continue;
      const actName = String(act.name ?? actId);
      const reqLevel = Math.max(1, num(act.level, 1));
      const inputs: Array<{ itemId: string; quantity: number }> = [];
      const itemCosts = act.itemCosts as Array<{ item?: { id?: string }; quantity?: number }> | undefined;
      if (Array.isArray(itemCosts)) {
        for (const c of itemCosts) {
          if (c?.item?.id) inputs.push({ itemId: c.item.id, quantity: Math.max(1, num(c.quantity, 1)) });
        }
      }
      if ((act.primaryItem as { id?: string } | undefined)?.id) {
        inputs.push({ itemId: (act.primaryItem as { id: string }).id, quantity: 1 });
      }
      const product = act.product;
      const productId = product && typeof product === "object" && "id" in product && typeof product.id === "string"
        ? product.id : undefined;
      if (productId) {
        const recipe = { id: actId, inputs, productQty: Math.max(1, num(act.baseQuantity, 1)), ...readAlternativeCosts(act) };
        const variants = requiresAlternativeCost(recipe) ? alternativeRecipes(recipe) : [recipe];
        for (const variant of variants) {
          addItemSource(sources, productId, {
            kind: "skill",
            sourceId: skill.id,
            sourceName: `${skill.name}: ${actName}`,
            probability: 1,
            quantity: variant.productQty,
            inputs: variant.inputs.length > 0 ? variant.inputs : undefined,
            requiresSkillId: skill.id,
            requiresLevel: reqLevel,
          });
        }
      }
      // Cooking Perfect food variant (static base probability here; live chance overlaid in buildItemsSnapshot)
      const perfectItem = act.perfectItem as { id?: string } | undefined;
      if (skill.id === "melvorD:Cooking" && perfectItem?.id) {
        addItemSource(sources, perfectItem.id, {
          kind: "skill",
          sourceId: skill.id,
          sourceName: `Cooking Perfect: ${actName}`,
          probability: 0.25,
          quantity: 1,
          inputs: inputs.length > 0 ? inputs : undefined,
          requiresSkillId: skill.id,
          requiresLevel: reqLevel,
        });
      }
      // Firemaking Ash / Coal outputs (primaryProducts & secondaryProducts). Live per-product
      // chance/quantity live on the skill-level `Map<Item, FiremakingProduct>` (chance is a
      // percentage); the legacy 1 / 0.4 literals stay as mock-only fallbacks.
      if (skill.id === "melvorD:Firemaking") {
        const fmLog = (act.log as { id?: string } | undefined)?.id;
        const fmInputs = fmLog ? [{ itemId: fmLog, quantity: 1 }] : undefined;
        const fmSkill = skill as unknown as {
          primaryProducts?: Map<{ id?: string }, { chance?: number; quantity?: number }>;
          secondaryProducts?: Map<{ id?: string }, { chance?: number; quantity?: number }>;
        };
        const pickProduct = (
          map: Map<{ id?: string }, { chance?: number; quantity?: number }> | undefined,
          id: string
        ): { probability: number; quantity: number } | undefined => {
          for (const [k, v] of map ?? []) {
            if (k?.id === id) {
              return { probability: Math.max(0.0001, num(v?.chance, 0) / 100), quantity: Math.max(1, num(v?.quantity, 1)) };
            }
          }
          return undefined;
        };
        for (const p of (act.primaryProducts as Array<{ id?: string; namespace?: string }> | undefined) ?? []) {
          if (!p?.id || !isBaseNamespace(p.namespace)) continue;
          const info = pickProduct(fmSkill.primaryProducts, p.id);
          addItemSource(sources, p.id, {
            kind: "skill",
            sourceId: skill.id,
            sourceName: `Firemaking: ${actName}`,
            probability: info?.probability ?? 1,
            quantity: info?.quantity ?? 1,
            inputs: fmInputs,
            requiresSkillId: skill.id,
            requiresLevel: reqLevel,
          });
        }
        for (const p of (act.secondaryProducts as Array<{ id?: string; namespace?: string }> | undefined) ?? []) {
          if (!p?.id || !isBaseNamespace(p.namespace)) continue;
          const info = pickProduct(fmSkill.secondaryProducts, p.id);
          addItemSource(sources, p.id, {
            kind: "skill",
            sourceId: skill.id,
            sourceName: `Firemaking secondary: ${actName}`,
            probability: info?.probability ?? 0.4,
            quantity: info?.quantity ?? 1,
            inputs: fmInputs,
            requiresSkillId: skill.id,
            requiresLevel: reqLevel,
          });
        }
      }
      // Alt Magic direct item productions (e.g. Blessed Offering -> Holy Dust)
      if (skill.id === "melvorD:Magic" || skill.id === "melvorD:AltMagic") {
        const prodObj = act.produces as { id?: string; namespace?: string } | string | undefined;
        if (prodObj && typeof prodObj === "object" && prodObj.id && isBaseNamespace(prodObj.namespace)) {
          addItemSource(sources, prodObj.id, {
            kind: "skill",
            sourceId: skill.id,
            sourceName: `Alt Magic: ${actName}`,
            probability: 1,
            quantity: Math.max(1, num(act.productionRatio, 1)),
            inputs: inputs.length > 0 ? inputs : undefined,
            requiresSkillId: "melvorD:Magic",
            requiresLevel: reqLevel,
          });
        }
      }
      // Herblore potion tiers I..IV. Live `randomHerblorePotionChance` is the per-brew chance a
      // uniformly random tier replaces the selected one (game source: rollPercentage →
      // getRandomArrayElement over all tiers), so a specific lower tier lands at value/100/4;
      // the 0.06 fallback assumes Herblore Potion IV (24% / 4 tiers).
      const randomTierPct = readModifierNumber(gameObj.modifiers, "randomHerblorePotionChance");
      const potions = act.potions as Array<{ id?: string }> | undefined;
      if (Array.isArray(potions)) {
        potions.forEach((p, idx) => {
          if (p?.id) {
            addItemSource(sources, p.id, {
              kind: "skill",
              sourceId: skill.id,
              sourceName: `${skill.name}: ${actName} (Tier ${idx + 1})`,
              probability: idx === 3 ? 1 : randomTierPct > 0 ? randomTierPct / 400 : 0.06,
              quantity: 1,
              inputs: inputs.length > 0 ? inputs : undefined,
              requiresSkillId: skill.id,
              requiresLevel: reqLevel,
            });
          }
        });
      }
      // Thieving NPC drops
      const thievItemChanceFrac = Math.max(
        0.01,
        Math.min(1, num((skill as unknown as { itemChance?: number }).itemChance, 75) / 100)
      );
      const lootTable = act.lootTable as { drops?: Array<{ item?: { id?: string }; weight?: number; minQuantity?: number; maxQuantity?: number }>; totalWeight?: number } | undefined;
      if (lootTable?.drops && num(lootTable.totalWeight, 0) > 0) {
        for (const d of lootTable.drops) {
          if (d?.item?.id) {
            addItemSource(sources, d.item.id, {
              kind: "skill",
              sourceId: skill.id,
              sourceName: `Thieving: ${actName}`,
              probability: thievItemChanceFrac * (num(d.weight, 1) / num(lootTable.totalWeight, 1)),
              quantity: (num(d.minQuantity, 1) + num(d.maxQuantity, 1)) / 2,
              requiresSkillId: skill.id,
              requiresLevel: reqLevel,
            });
          }
        }
      }
      const uniqueDrop = act.uniqueDrop as { item?: { id?: string }; quantity?: number } | undefined;
      if (uniqueDrop?.item?.id) {
        addItemSource(sources, uniqueDrop.item.id, {
          kind: "skill",
          sourceId: skill.id,
          sourceName: `Thieving Unique: ${actName}`,
          probability: 1 / Math.max(1, num(act.perception, DEFAULT_THIEVING_PERCEPTION) * 100),
          quantity: Math.max(1, num(uniqueDrop.quantity, 1)),
          requiresSkillId: skill.id,
          requiresLevel: reqLevel,
        });
      }
    }
  }

  // Alt Magic spells (game.altMagic.actions may be separate from game.skills)
  const altMagicActions = (gameObj as unknown as {
    altMagic?: {
      actions?: {
        allObjects?: Array<{
          id?: string;
          name?: string;
          namespace?: string;
          level?: number;
          produces?: { id?: string; namespace?: string } | string;
          productionRatio?: number;
          fixedItemCosts?: Array<{ item?: { id?: string }; quantity?: number }>;
          runesRequired?: Array<{ item?: { id?: string }; quantity?: number }>;
        }>;
      };
    };
  }).altMagic?.actions?.allObjects ?? [];
  for (const sp of altMagicActions) {
    if (!isBaseNamespace(sp.namespace)) continue;
    const prod = sp.produces;
    if (prod && typeof prod === "object" && prod.id && isBaseNamespace(prod.namespace)) {
      const inputs: Array<{ itemId: string; quantity: number }> = [];
      for (const c of [...(sp.fixedItemCosts ?? []), ...(sp.runesRequired ?? [])]) {
        if (c?.item?.id) inputs.push({ itemId: c.item.id, quantity: Math.max(1, num(c.quantity, 1)) });
      }
      addItemSource(sources, prod.id, {
        kind: "skill",
        sourceId: "melvorD:Magic",
        sourceName: `Alt Magic: ${String(sp.name ?? sp.id ?? "")}`,
        probability: 1,
        quantity: Math.max(1, num(sp.productionRatio, 1)),
        inputs: inputs.length > 0 ? inputs : undefined,
        requiresSkillId: "melvorD:Magic",
        requiresLevel: Math.max(1, num(sp.level, 1)),
      });
    }
  }

  // Astrology Stardust & Golden Stardust
  if (gameObj.items?.getObjectByID?.("melvorF:Stardust")) {
    addItemSource(sources, "melvorF:Stardust", {
      kind: "skill",
      sourceId: "melvorD:Astrology",
      sourceName: "Astrology: Studying constellations",
      probability: 0.05,
      quantity: 1,
      requiresSkillId: "melvorD:Astrology",
      requiresLevel: 1,
    });
  }
  if (gameObj.items?.getObjectByID?.("melvorF:Golden_Stardust")) {
    addItemSource(sources, "melvorF:Golden_Stardust", {
      kind: "skill",
      sourceId: "melvorD:Astrology",
      sourceName: "Astrology: Studying constellations",
      probability: 0.005,
      quantity: 1,
      requiresSkillId: "melvorD:Astrology",
      requiresLevel: 1,
    });
  }

  // Thieving generalRareItems (e.g. Bobby's Pocket, Chapeau Noir)
  const thievGeneralRares = (gameObj as unknown as {
    thieving?: {
      generalRareItems?: Array<{
        item?: { id?: string; namespace?: string };
        chance?: number;
        npcs?: Array<{ level?: number }>;
      }>;
    };
  }).thieving?.generalRareItems ?? [];
  for (const gr of thievGeneralRares) {
    if (!gr?.item?.id || !isBaseNamespace(gr.item.namespace)) continue;
    const minLvl = Array.isArray(gr.npcs) && gr.npcs.length > 0
      ? Math.min(...gr.npcs.map((n) => Math.max(1, num(n?.level, 1))))
      : 1;
    addItemSource(sources, gr.item.id, {
      kind: "skill",
      sourceId: "melvorD:Thieving",
      sourceName: "Thieving: General rare drop",
      probability: Math.max(1e-6, num(gr.chance, 0.01) / 100),
      quantity: 1,
      requiresSkillId: "melvorD:Thieving",
      requiresLevel: minLvl,
    });
  }

  // Monster drops & bones (respect CombatArea.dropsLoot / dropsBones for dungeon-only monsters)
  for (const monster of gameObj.monsters?.allObjects ?? []) {
    if (!isBaseNamespace(monster.namespace)) continue;
    const mArea = gameObj.monsterAreas?.get?.(monster) as unknown as { dropsLoot?: boolean; dropsBones?: boolean } | undefined;
    const allowLoot = mArea?.dropsLoot !== false;
    const allowBones = mArea?.dropsBones !== false;
    if (allowLoot) {
      const lootChance = Math.max(0, Math.min(1, num(monster.lootChance, 100) / 100));
      const totalW = Math.max(1, num(monster.lootTable?.totalWeight, 1));
      for (const drop of monster.lootTable?.drops ?? []) {
        if (drop?.item?.id) {
          const avgQty = (num(drop.minQuantity, 1) + num(drop.maxQuantity, 1)) / 2;
          addItemSource(sources, drop.item.id, {
            kind: "monster",
            sourceId: monster.id,
            sourceName: `Monster: ${monster.name}`,
            probability: lootChance * (num(drop.weight, 1) / totalW),
            quantity: avgQty,
          });
        }
      }
    }
    if (allowBones && monster.bones?.item?.id) {
      addItemSource(sources, monster.bones.item.id, {
        kind: "monster",
        sourceId: monster.id,
        sourceName: `Bones: ${monster.name}`,
        probability: 1,
        quantity: num(monster.bones.quantity, 1),
      });
    }
  }

  // Stronghold tier rewards (Standard / Augmented / Superior enhancement stones & gems)
  for (const sh of gameObj.strongholds?.allObjects ?? []) {
    if (!isBaseNamespace(sh.namespace)) continue;
    const shRaw = sh as unknown as {
      id: string;
      name?: string;
      tiers?: Record<string, { rewards?: { chance?: number; items?: Array<{ item?: { id?: string; namespace?: string }; quantity?: number }> } }>;
    };
    for (const tierName of ["Standard", "Augmented", "Superior"] as const) {
      const rw = shRaw.tiers?.[tierName]?.rewards;
      if (!rw?.items) continue;
      const prob = Math.max(0.001, Math.min(1, num(rw.chance, 100) / 100));
      for (const iq of rw.items) {
        if (!iq?.item?.id || !isBaseNamespace(iq.item.namespace)) continue;
        addItemSource(sources, iq.item.id, {
          kind: "stronghold",
          sourceId: shRaw.id,
          sourceName: `Stronghold (${tierName}): ${String(shRaw.name ?? shRaw.id)}`,
          probability: prob,
          quantity: Math.max(1, num(iq.quantity, 1)),
        });
      }
    }
  }

  // Dungeons
  for (const dungeon of gameObj.dungeons?.allObjects ?? []) {
    if (!isBaseNamespace(dungeon.namespace)) continue;
    for (const reward of dungeon.rewards ?? []) {
      addItemSource(sources, reward.id, {
        kind: "dungeon",
        sourceId: dungeon.id,
        sourceName: `Dungeon: ${dungeon.name}`,
        probability: 1,
        quantity: 1,
      });
    }
    if (dungeon.oneTimeReward?.id) {
      addItemSource(sources, dungeon.oneTimeReward.id, {
        kind: "dungeon",
        sourceId: dungeon.id,
        sourceName: `Dungeon First Clear: ${dungeon.name}`,
        probability: 1,
        quantity: 1,
      });
    }
    const eventRewards = (dungeon as unknown as { event?: { itemRewards?: Array<{ id?: string }> } }).event?.itemRewards;
    if (Array.isArray(eventRewards)) {
      for (const r of eventRewards) {
        addItemSource(sources, r?.id, {
          kind: "dungeon",
          sourceId: dungeon.id,
          sourceName: `Dungeon Event: ${dungeon.name}`,
          probability: 1,
          quantity: 1,
        });
      }
    }
  }

  // Openable containers (chests, nests, bags)
  for (const container of gameObj.items?.allObjects ?? []) {
    if (!isBaseNamespace(container.namespace)) continue;
    const dt = (container as unknown as { dropTable?: { drops?: Array<{ item?: { id?: string }; weight?: number; minQuantity?: number; maxQuantity?: number }>; totalWeight?: number } }).dropTable;
    if (!dt?.drops || num(dt.totalWeight, 0) <= 0) continue;
    const totalW = num(dt.totalWeight, 1);
    for (const drop of dt.drops) {
      if (drop?.item?.id) {
        addItemSource(sources, drop.item.id, {
          kind: "chest",
          sourceId: container.id,
          sourceName: `Open: ${container.name}`,
          probability: num(drop.weight, 1) / totalW,
          quantity: (num(drop.minQuantity, 1) + num(drop.maxQuantity, 1)) / 2,
          inputs: [{ itemId: container.id, quantity: 1 }],
        });
      }
    }
  }

  // Shop purchases (items and itemCharges)
  const shopWithCosts = gameObj.shop as unknown as {
    getPurchaseCosts?: (p: unknown, qty: number) => unknown;
    purchases?: { allObjects?: Game["shop"]["purchases"]["allObjects"] };
  } | undefined;
  for (const purchase of shopWithCosts?.purchases?.allObjects ?? []) {
    if (!isBaseNamespace(purchase.namespace)) continue;
    let gpCost = 0;
    let slayerCoinCost = 0;
    const itemCosts: Array<{ itemId: string; quantity: number }> = [];
    if (typeof shopWithCosts?.getPurchaseCosts === "function") {
      try {
        const liveCosts = extractCostsObj(shopWithCosts.getPurchaseCosts(purchase, 1));
        gpCost = liveCosts.gp;
        slayerCoinCost = liveCosts.sc;
        itemCosts.push(...liveCosts.items);
      } catch {
        // Fall back to static purchase.costs below.
      }
    }
    if (gpCost === 0 && slayerCoinCost === 0 && itemCosts.length === 0) {
      for (const c of purchase.costs?.currencies ?? []) {
        const cid = c.currency?.id;
        const rawC = c as unknown as { cost?: number; initial?: number };
        const amt = num(rawC.cost ?? rawC.initial, 0);
        if (cid === "melvorD:GP") gpCost += amt;
        else if (cid === "melvorD:SlayerCoins") slayerCoinCost += amt;
      }
      for (const ic of purchase.costs?.items ?? []) {
        if (ic?.item?.id) itemCosts.push({ itemId: ic.item.id, quantity: Math.max(1, num(ic.quantity, 1)) });
      }
    }
    let reqTasks: number | undefined;
    let reqBuildings: number | undefined;
    let reqSkillId: string | undefined;
    let reqSkillLevel: number | undefined;
    let reqDungeonId: string | undefined;
    let reqDungeonCount: number | undefined;
    let reqSlayerTasks: number | undefined;
    for (const req of purchase.purchaseRequirements ?? []) {
      const r = req as unknown as {
        type?: string;
        count?: number;
        level?: number;
        skill?: { id?: string };
        dungeon?: { id?: string };
      };
      if (r.type === "TownshipTask") reqTasks = Math.max(reqTasks ?? 0, num(r.count, 0));
      else if (r.type === "TownshipBuilding") reqBuildings = Math.max(reqBuildings ?? 0, num(r.count, 0));
      else if (r.type === "SkillLevel" && r.skill?.id) {
        reqSkillId = r.skill.id;
        reqSkillLevel = Math.max(reqSkillLevel ?? 1, num(r.level, 1));
      } else if (r.type === "DungeonCompletion" && r.dungeon?.id) {
        reqDungeonId = r.dungeon.id;
        reqDungeonCount = Math.max(reqDungeonCount ?? 1, num(r.count, 1));
      } else if (r.type === "SlayerTask") {
        reqSlayerTasks = Math.max(reqSlayerTasks ?? 0, num(r.count, 0));
      }
    }

    for (const iq of purchase.contains?.items ?? []) {
      addItemSource(sources, iq.item?.id, {
        kind: "shop",
        sourceId: purchase.id,
        sourceName: `Shop: ${purchase.name}`,
        probability: 1,
        quantity: Math.max(1, num(iq.quantity, 1)),
        gpCost: gpCost > 0 ? gpCost : undefined,
        slayerCoinCost: slayerCoinCost > 0 ? slayerCoinCost : undefined,
        inputs: itemCosts.length > 0 ? itemCosts : undefined,
        requiresSkillId: reqSkillId,
        requiresLevel: reqSkillLevel,
        requiresDungeonId: reqDungeonId,
        requiresDungeonCount: reqDungeonCount,
        requiresSlayerTasks: reqSlayerTasks,
        requiresTownshipTasks: reqTasks,
        requiresTownshipBuildings: reqBuildings,
      });
    }
    const charged = purchase.contains?.itemCharges;
    if (charged?.item?.id) {
      addItemSource(sources, charged.item.id, {
        kind: "shop",
        sourceId: purchase.id,
        sourceName: `Shop: ${purchase.name}`,
        probability: 1,
        quantity: 1,
        gpCost: gpCost > 0 ? gpCost : undefined,
        slayerCoinCost: slayerCoinCost > 0 ? slayerCoinCost : undefined,
      });
    }
  }

  // Bank item upgrades (v1.3 uses currencyCosts, upgradedQuantity, and isDowngrade)
  gameObj.bank?.itemUpgrades?.forEach?.((upgrades, baseItem) => {
    for (const up of upgrades) {
      const upObj = up as unknown as {
        upgradedItem?: { id?: string; namespace?: string };
        upgradedQuantity?: number;
        itemCosts?: Array<{ item?: { id?: string }; quantity?: number }>;
        currencyCosts?: Array<{ currency?: { id?: string }; quantity?: number }>;
        gpCost?: number;
        isDowngrade?: boolean;
      };
      if (upObj?.isDowngrade === true) continue;
      if (!upObj?.upgradedItem?.id || !isBaseNamespace(upObj.upgradedItem.namespace)) continue;
      const inputs = (upObj.itemCosts ?? [])
        .filter((c) => c?.item?.id)
        .map((c) => ({ itemId: c.item!.id!, quantity: Math.max(1, num(c.quantity, 1)) }));
      if (inputs.length === 0 && baseItem?.id) {
        inputs.push({ itemId: baseItem.id, quantity: 1 });
      }
      let upGpCost = 0;
      let upScCost = 0;
      if (Array.isArray(upObj.currencyCosts)) {
        for (const cc of upObj.currencyCosts) {
          const cid = cc?.currency?.id;
          if (cid === "melvorD:GP") upGpCost += num(cc.quantity, 0);
          else if (cid === "melvorD:SlayerCoins") upScCost += num(cc.quantity, 0);
        }
      } else if (typeof upObj.gpCost === "number") {
        upGpCost = num(upObj.gpCost, 0);
      }
      addItemSource(sources, upObj.upgradedItem.id, {
        kind: "upgrade",
        sourceId: baseItem?.id ?? upObj.upgradedItem.id,
        sourceName: `Upgrade from ${baseItem?.name ?? "item"}`,
        probability: 1,
        quantity: Math.max(1, num(upObj.upgradedQuantity, 1)),
        gpCost: upGpCost > 0 ? upGpCost : undefined,
        slayerCoinCost: upScCost > 0 ? upScCost : undefined,
        inputs,
      });
    }
  });

  // Special items: Clue Chasers Insignia, Signet halves, Rhaelyx pieces, Thieving area uniques,
  // Fishing specials & junk, Mining gems, Woodcutting Bird Nests, and Township Task item rewards.
  addItemSource(sources, "melvorD:Clue_Chasers_Insignia", {
    kind: "special",
    sourceId: "clue-chasers-puzzle",
    sourceName: "Bank Tab 0 slot arrangement",
    probability: 1,
    quantity: 1,
    inputs: [
      { itemId: "melvorD:Maple_Logs", quantity: 1 },
      { itemId: "melvorD:Redwood_Logs", quantity: 1 },
      { itemId: "melvorD:Raw_Swordfish", quantity: 1 },
      { itemId: "melvorD:Raw_Crab", quantity: 1 },
      { itemId: "melvorD:Herring", quantity: 1 },
      { itemId: "melvorD:Burnt_Cave_Fish", quantity: 1 },
    ],
  });

  // Global Skill.rareDrops (Signet Ring Half A, Circlet/Jewel of Rhaelyx, Mysterious Stone)
  let totalMasteryLevelsNow = 0;
  for (const sk of gameObj.skills?.allObjects ?? []) {
    if (!isBaseNamespace(sk.namespace)) continue;
    const swm = sk as unknown as { getTotalCurrentMasteryLevelInRealm?: (r: unknown) => number };
    if (typeof swm.getTotalCurrentMasteryLevelInRealm === "function" && gameObj.defaultRealm) {
      totalMasteryLevelsNow += Math.max(
        0,
        safeCall(() => num(swm.getTotalCurrentMasteryLevelInRealm!(gameObj.defaultRealm), 0), 0)
      );
    }
  }
  const effectiveTotalMastery = totalMasteryLevelsNow > 0 ? totalMasteryLevelsNow : 5000;
  for (const sk of gameObj.skills?.allObjects ?? []) {
    if (!isBaseNamespace(sk.namespace)) continue;
    const rareDrops = (sk as unknown as {
      rareDrops?: Array<{
        item?: { id?: string; namespace?: string };
        altItem?: { id?: string; namespace?: string };
        chance?: {
          type?: string;
          chance?: number;
          baseChance?: number;
          scalingFactor?: number;
          maxChance?: number;
        };
      }>;
    }).rareDrops;
    if (!Array.isArray(rareDrops)) continue;
    for (const rd of rareDrops) {
      const targetId = rd.altItem?.id ?? rd.item?.id;
      const targetNs = rd.altItem?.namespace ?? rd.item?.namespace;
      if (!targetId || !isBaseNamespace(targetNs)) continue;
      let probPct = targetId === "melvorD:Mysterious_Stone" ? 0.025 : 0.001;
      if (rd.chance?.type === "Fixed" && typeof rd.chance.chance === "number") {
        probPct = rd.chance.chance;
      } else if (rd.chance?.type === "LevelScaling") {
        probPct = Math.min(
          num(rd.chance.maxChance, 100),
          num(rd.chance.baseChance, 0) + num(rd.chance.scalingFactor, 0) * Math.max(1, num(sk.level, 1))
        );
      } else if (rd.chance?.type === "TotalMasteryScaling") {
        probPct = Math.min(
          num(rd.chance.maxChance, 100),
          num(rd.chance.baseChance, 0) + num(rd.chance.scalingFactor, 0) * effectiveTotalMastery
        );
      }
      addItemSource(sources, targetId, {
        kind: "special",
        sourceId: targetId,
        sourceName: `Skilling rare drop (${sk.name})`,
        probability: Math.max(1e-9, probPct / 100),
        quantity: 1,
        requiresSkillId: sk.id,
      });
    }
  }
  // Signet Ring Half (b) from combat with Gold Topaz Ring (combatLevel / 500_000)
  const baseMonstersForSignet = (gameObj.monsters?.allObjects ?? []).filter(
    (m) => isBaseNamespace(m.namespace) && !m.ignoreCompletion
  );
  const avgCombatLevel =
    baseMonstersForSignet.length > 0
      ? baseMonstersForSignet.reduce((s, m) => s + Math.max(1, num(m.combatLevel, 1)), 0) /
        baseMonstersForSignet.length
      : 100;
  addItemSource(sources, "melvorD:Signet_Ring_Half_B", {
    kind: "special",
    sourceId: "melvorD:Signet_Ring_Half_B",
    sourceName: "Combat rare drop (Gold Topaz Ring equipped)",
    probability: avgCombatLevel / 500_000,
    quantity: 1,
  });

  // Thieving Area unique drops (static base chance here; live areaUniqueChance overlaid in buildItemsSnapshot)
  const thievAreas = (gameObj as unknown as {
    thieving?: {
      baseAreaUniqueChance?: number;
      areas?: {
        allObjects?: Array<{
          namespace?: string;
          name?: string;
          uniqueDrops?: Array<{ item?: { id?: string }; quantity?: number; weight?: number; minQuantity?: number; maxQuantity?: number }>;
          npcs?: Array<{ id?: string; name?: string; level?: number }>;
        }>;
      };
    };
  }).thieving;
  const baseAreaUniqueFrac = Math.max(
    0.0001,
    num(thievAreas?.baseAreaUniqueChance, 0.2) / 100
  );
  for (const area of thievAreas?.areas?.allObjects ?? []) {
    if (!isBaseNamespace(area.namespace) || !Array.isArray(area.uniqueDrops) || area.uniqueDrops.length === 0) continue;
    const totalW = Math.max(
      1,
      area.uniqueDrops.reduce((s, d) => s + Math.max(1, num(d.weight, 1)), 0)
    );
    const lowestNpc = [...(area.npcs ?? [])].sort((a, b) => num(a.level, 1) - num(b.level, 1))[0];
    for (const d of area.uniqueDrops) {
      if (!d?.item?.id) continue;
      const qty =
        typeof d.quantity === "number"
          ? Math.max(1, num(d.quantity, 1))
          : (num(d.minQuantity, 1) + num(d.maxQuantity, 1)) / 2;
      addItemSource(sources, d.item.id, {
        kind: "skill",
        sourceId: "melvorD:Thieving",
        sourceName: `Thieving Area (${area.name ?? "Area"}): ${lowestNpc?.name ?? "NPC"}`,
        probability: baseAreaUniqueFrac * (Math.max(1, num(d.weight, 1)) / totalW),
        quantity: qty,
        requiresSkillId: "melvorD:Thieving",
        requiresLevel: Math.max(1, num(lowestNpc?.level, 1)),
      });
    }
  }

  // Fishing specialItemTables & junkItems (static base area chances here; live getAreaChances overlaid in buildItemsSnapshot)
  const fishObj = (gameObj as unknown as {
    fishing?: {
      areas?: { allObjects?: Array<{ namespace?: string; isSecret?: boolean; specialChance?: number; junkChance?: number; fish?: Array<{ level?: number }> }> };
      specialItemTables?: Map<unknown, { totalWeight?: number; drops?: Array<{ item?: { id?: string; namespace?: string }; weight?: number }> }>;
      junkItems?:
        | Array<{ id?: string; namespace?: string }>
        | Map<unknown, { totalWeight?: number; drops?: Array<{ item?: { id?: string; namespace?: string }; weight?: number }> }>;
    };
  }).fishing;
  let bestSpecialChancePct = 5;
  let bestJunkChancePct = 3;
  let minSpecialFishLevel = 15;
  const liveFishAreas = (fishObj?.areas?.allObjects ?? []).filter((a) => isBaseNamespace(a.namespace));
  if (liveFishAreas.length > 0) {
    bestSpecialChancePct = 0;
    bestJunkChancePct = 0;
    for (const area of liveFishAreas) {
      const sp = num(area.specialChance, 0);
      const jk = num(area.junkChance, 0);
      if (sp > bestSpecialChancePct) {
        bestSpecialChancePct = sp;
        const lvls = (area.fish ?? []).map((f) => num(f.level, 1)).filter((l) => l > 0);
        if (lvls.length > 0) minSpecialFishLevel = Math.min(...lvls);
      }
      if (jk > bestJunkChancePct) bestJunkChancePct = jk;
    }
    if (bestSpecialChancePct <= 0) bestSpecialChancePct = 5;
    if (bestJunkChancePct <= 0) bestJunkChancePct = 3;
  }
  fishObj?.specialItemTables?.forEach?.((tbl) => {
    const tot = Math.max(1, num(tbl?.totalWeight, 6722));
    for (const d of tbl?.drops ?? []) {
      if (!d?.item?.id || !isBaseNamespace(d.item.namespace)) continue;
      addItemSource(sources, d.item.id, {
        kind: "skill",
        sourceId: "melvorD:Fishing",
        sourceName: "Fishing: Special Table",
        probability: (bestSpecialChancePct / 100) * (Math.max(1, num(d.weight, 1)) / tot),
        quantity: 1,
        requiresSkillId: "melvorD:Fishing",
        requiresLevel: minSpecialFishLevel,
      });
    }
  });
  if (Array.isArray(fishObj?.junkItems)) {
    const baseJunk = fishObj.junkItems.filter((it) => it?.id && isBaseNamespace(it.namespace));
    const nJunk = Math.max(1, baseJunk.length);
    for (const it of baseJunk) {
      addItemSource(sources, it.id!, {
        kind: "skill",
        sourceId: "melvorD:Fishing",
        sourceName: "Fishing: Junk Table",
        probability: (bestJunkChancePct / 100) / nJunk,
        quantity: 1,
        requiresSkillId: "melvorD:Fishing",
      });
    }
  } else if (fishObj?.junkItems && typeof fishObj.junkItems.forEach === "function") {
    fishObj.junkItems.forEach((tbl) => {
      const drops = tbl?.drops ?? [];
      const tot = Math.max(1, num(tbl?.totalWeight, drops.length));
      for (const d of drops) {
        if (!d?.item?.id || !isBaseNamespace(d.item.namespace)) continue;
        addItemSource(sources, d.item.id, {
          kind: "skill",
          sourceId: "melvorD:Fishing",
          sourceName: "Fishing: Junk Table",
          probability: (bestJunkChancePct / 100) * (Math.max(1, num(d.weight, 1)) / tot),
          quantity: 1,
          requiresSkillId: "melvorD:Fishing",
        });
      }
    });
  }

  // Mining gem drops from live game.randomGemTable (base 1% gem chance here; live miningGemChance + offItemChance
  // overlaid in buildItemsSnapshot so we never call mining.getRockGemChance, which throws when no rock is active).
  const baseGemChanceFrac = 0.01;
  const gemTable = (gameObj as unknown as {
    randomGemTable?: { totalWeight?: number; drops?: Array<{ item?: { id?: string; namespace?: string }; weight?: number }> };
  }).randomGemTable;
  const gemTotal = Math.max(1, num(gemTable?.totalWeight, 40));
  const gemDrops = (gemTable?.drops ?? []).filter((d) => d?.item?.id && isBaseNamespace(d.item.namespace));
  const miningGemWeights: Array<[string, number]> =
    gemDrops.length > 0
      ? gemDrops.map((d) => [d.item!.id!, Math.max(1, num(d.weight, 1)) / gemTotal])
      : [
          ["melvorD:Topaz", 20 / 40],
          ["melvorD:Sapphire", 7 / 40],
          ["melvorD:Ruby", 7 / 40],
          ["melvorD:Emerald", 4 / 40],
          ["melvorD:Diamond", 2 / 40],
        ];
  for (const [gemId, weight] of miningGemWeights) {
    addItemSource(sources, gemId, {
      kind: "skill",
      sourceId: "melvorD:Mining",
      sourceName: "Mining: Gem drop",
      probability: baseGemChanceFrac * weight,
      quantity: 1,
      requiresSkillId: "melvorD:Mining",
    });
  }

  // Woodcutting random products (static base chance/quantity here; live getRandomProductInfo overlaid in buildItemsSnapshot)
  const wcObj = gameObj.woodcutting as unknown as {
    randomProducts?: Map<{ id?: string; namespace?: string }, { chance?: number; quantity?: number }>;
  } | undefined;
  const wcRand = wcObj?.randomProducts;
  if (wcRand && typeof wcRand.forEach === "function") {
    wcRand.forEach((prod, item) => {
      if (!item?.id || !isBaseNamespace(item.namespace)) return;
      const chPct = num(prod?.chance, 0.5);
      const qty = Math.max(1, num(prod?.quantity, 1));
      addItemSource(sources, item.id, {
        kind: "skill",
        sourceId: "melvorD:Woodcutting",
        sourceName: "Woodcutting: Random product",
        probability: Math.max(0.0001, chPct / 100),
        quantity: qty,
        requiresSkillId: "melvorD:Woodcutting",
      });
    });
  } else {
    addItemSource(sources, "melvorD:Bird_Nest", {
      kind: "skill",
      sourceId: "melvorD:Woodcutting",
      sourceName: "Woodcutting: Bird Nest",
      probability: 0.005,
      quantity: 1,
      requiresSkillId: "melvorD:Woodcutting",
    });
  }

  // Township Tasks item rewards
  const tsTasks = (gameObj.township as unknown as {
    tasks?: {
      tasks?: {
        allObjects?: Array<{
          id?: string;
          namespace?: string;
          rewards?: { items?: Array<{ item?: { id?: string; namespace?: string }; quantity?: number }> };
        }>;
      };
    };
  })?.tasks?.tasks?.allObjects ?? [];
  for (const task of tsTasks) {
    if (!isBaseNamespace(task.namespace) || !task.id) continue;
    for (const rw of task.rewards?.items ?? []) {
      if (!rw?.item?.id || !isBaseNamespace(rw.item.namespace)) continue;
      addItemSource(sources, rw.item.id, {
        kind: "townshipTask",
        sourceId: task.id,
        sourceName: `Township Task: ${task.id}`,
        probability: 1,
        quantity: Math.max(1, num(rw.quantity, 1)),
      });
    }
  }

  return sources;
}

interface StaticItemTemplate {
  id: string;
  name: string;
  sellsForGp: number;
  type: string;
  category: string;
  hasValidSlots: boolean;
  sources: DropSourceSnapshot[];
  modifiers: ModEffectSpec[];
  itemRef: Game["items"]["allObjects"][number];
}

/**
 * Live engine `numberMultiplier` (10 in v1.3.1). The game keeps it as a script-scoped binding, so
 * it is read by name and falls back to `NUMBER_MULTIPLIER` when absent (tests, partial mocks).
 */
function readLiveNumberMultiplier(): number {
  const raw = safeCall(() => (typeof numberMultiplier === "number" ? numberMultiplier : NaN), NaN);
  return Number.isFinite(raw) && raw > 0 ? raw : NUMBER_MULTIPLIER;
}

function calcStandardStat(effectiveLevel: number, bonus: number): number {
  return (Math.max(1, effectiveLevel) + 9) * (bonus + 64);
}

function calcStandardMaxHit(baseLevel: number, strengthBonus: number, numberMultiplier: number): number {
  const effectiveLevel = Math.max(1, baseLevel) + 9;
  return Math.max(
    10,
    Math.floor(
      numberMultiplier *
        (1.3 + effectiveLevel / 10 + strengthBonus / 80 + (effectiveLevel * strengthBonus) / 640)
    )
  );
}

interface RawEquipStat {
  key?: string;
  value?: number;
  damageType?: { id?: string };
}

interface RawModEntry {
  modifier?: { id?: string };
  value?: number;
  damageType?: { id?: string };
}

function readRawEquipStatMap(stats: readonly RawEquipStat[] | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!Array.isArray(stats)) return out;
  for (const s of stats) {
    if (!s?.key) continue;
    if (s.key === "resistance" && s.damageType?.id && s.damageType.id !== "melvorD:Normal") continue;
    out[s.key] = (out[s.key] ?? 0) + num(s.value, 0);
  }
  return out;
}

function readRawModMap(mods: readonly RawModEntry[] | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!Array.isArray(mods)) return out;
  for (const m of mods) {
    const id = m?.modifier?.id;
    if (!id) continue;
    if (
      (id === "melvorD:flatResistance" || id === "melvorD:resistance" ||
        id === "melvorD:flatMaxHitpoints" || id === "melvorD:maxHitpoints") &&
      m.damageType?.id && m.damageType.id !== "melvorD:Normal"
    ) {
      continue;
    }
    out[id] = (out[id] ?? 0) + num(m.value, 0);
  }
  return out;
}

function extractModSum(rawMods: Record<string, number>, shortOrFullId: string): number {
  if (rawMods[shortOrFullId] !== undefined) return rawMods[shortOrFullId]!;
  const prefixed = `melvorD:${shortOrFullId}`;
  return rawMods[prefixed] ?? 0;
}

function summarizeWeaponSpecialMultiplier(specials: unknown, overrideChances?: number[]): number {
  if (!Array.isArray(specials) || specials.length === 0) return 1;
  let totalChancePct = 0;
  let weightedSpecMult = 0;
  specials.forEach((rawSpec, idx) => {
    const atk = rawSpec as {
      defaultChance?: number;
      attackCount?: number;
      cantMiss?: boolean;
      damage?: Array<{ maxRoll?: string; maxPercent?: number; minRoll?: string; minPercent?: number; roll?: boolean }>;
    };
    const overrideCh = Array.isArray(overrideChances) && typeof overrideChances[idx] === "number"
      ? overrideChances[idx]
      : undefined;
    const ch = Math.max(0, Math.min(100, num(overrideCh ?? atk.defaultChance, 0)));
    if (ch <= 0) return;
    const count = Math.max(1, num(atk.attackCount, 1));
    const dmgArr = Array.isArray(atk.damage) ? atk.damage : [];
    let relSum = 0;
    if (dmgArr.length === 0) {
      relSum = count;
    } else if (dmgArr.length >= count) {
      for (const d of dmgArr) {
        relSum += estimateSpecialHitRelative(d);
      }
    } else {
      relSum = count * estimateSpecialHitRelative(dmgArr[0]!);
    }
    const cantMissBoost = atk.cantMiss ? 1.15 : 1;
    const boundedChance = Math.min(ch, Math.max(0, 100 - totalChancePct));
    totalChancePct += boundedChance;
    weightedSpecMult += (boundedChance / 100) * Math.max(0.5, relSum * cantMissBoost);
  });
  const normalFrac = Math.max(0, 1 - totalChancePct / 100);
  return Math.max(1, normalFrac + weightedSpecMult);
}

function estimateSpecialHitRelative(d: {
  maxRoll?: string;
  maxPercent?: number;
  minRoll?: string;
  minPercent?: number;
  roll?: boolean;
}): number {
  const maxPct = num(d.maxPercent, 100) / 100;
  const minPct = d.minRoll ? num(d.minPercent, 100) / 100 : maxPct;
  const avgFactor = d.roll === false ? maxPct * 1.45 : (minPct + maxPct) / 2;
  if (d.maxRoll === "Fixed") return maxPct * 1.35;
  if (d.maxRoll === "FixedPlusMaxHit50") return maxPct * 1.2 + 0.5;
  if (d.maxRoll === "MaxHitScaledByHP") return avgFactor * 0.65;
  return Math.max(0.1, avgFactor);
}

function summarizeMonsterSpecials(
  specials: unknown,
  baseMaxHit: number,
  monsterMaxHp: number,
  numberMultiplier: number
): MonsterSpecialSummary | undefined {
  if (!Array.isArray(specials) || specials.length === 0) return undefined;
  let totalChancePct = 0;
  let weightedMult = 0;
  let peakRawHit = baseMaxHit;
  let hasDragonbreath = false;
  let healPerTurnPct = 0;
  let playerSkipRatio = 0;

  for (const rawEntry of specials) {
    const entry = rawEntry as {
      chance?: number;
      defaultChance?: number;
      attack?: {
        defaultChance?: number;
        attackCount?: number;
        cantMiss?: boolean;
        isDragonbreath?: boolean;
        stunChance?: number;
        stunTurns?: number;
        sleepChance?: number;
        sleepTurns?: number;
        lifesteal?: number;
        prehitEffects?: unknown[];
        onhitEffects?: unknown[];
        damage?: Array<{
          maxRoll?: string;
          maxPercent?: number;
          minRoll?: string;
          minPercent?: number;
          roll?: boolean;
          character?: string;
        }>;
      };
    };
    const atk = entry.attack ?? (entry as unknown as typeof entry.attack);
    if (!atk) continue;
    const chance = Math.max(0, Math.min(100, num(entry.chance ?? entry.defaultChance ?? atk.defaultChance, 0)));
    if (chance <= 0) continue;
    if (atk.isDragonbreath) hasDragonbreath = true;
    const count = Math.max(1, num(atk.attackCount, 1));
    const dmgArr = Array.isArray(atk.damage) ? atk.damage : [];

    let expectedHitRatio = 0;
    let turnPeak = 0;
    const sampleHit = (d: NonNullable<typeof atk.damage>[number]): { ratio: number; maxDmg: number } => {
      const maxPct = num(d.maxPercent, 100) / 100;
      const minPct = d.minRoll ? num(d.minPercent, 100) / 100 : maxPct;
      if (d.maxRoll === "Fixed") {
        const val = maxPct * numberMultiplier;
        return { ratio: val / Math.max(1, baseMaxHit * 0.5), maxDmg: val };
      }
      if (d.maxRoll === "MaxHP") {
        const val = monsterMaxHp * maxPct;
        return { ratio: val / Math.max(1, baseMaxHit * 0.5), maxDmg: val };
      }
      if (d.maxRoll === "TargetMaxHP") {
        // Heuristic: the 1000-HP baseline and 1.5 ratio have no reference/typing basis (they
        // only feed the idle-safety peak estimate); revisit if a live spot-check disagrees.
        return { ratio: 1.5 * maxPct, maxDmg: 1000 * maxPct };
      }
      const avgRatio = d.roll === false ? maxPct * 1.9 : minPct + maxPct;
      return { ratio: Math.max(0.1, avgRatio), maxDmg: baseMaxHit * maxPct };
    };

    if (dmgArr.length === 0) {
      expectedHitRatio = 0;
    } else if (dmgArr.length >= count) {
      for (const d of dmgArr) {
        const h = sampleHit(d);
        expectedHitRatio += h.ratio;
        turnPeak = Math.max(turnPeak, d.roll === false ? h.maxDmg : h.maxDmg * Math.min(count, 2));
      }
    } else {
      const h = sampleHit(dmgArr[0]!);
      expectedHitRatio = h.ratio * count;
      turnPeak = h.maxDmg * Math.min(count, 2);
    }

    const cantMissBoost = atk.cantMiss ? 1.25 : 1;
    let v13StunPct = 0;
    let v13StunTurns = 0;
    let v13HealPct = 0;
    for (const eff of [...(atk.prehitEffects ?? []), ...(atk.onhitEffects ?? [])]) {
      const res = inspectCombatEffectApplicator(eff, 1);
      v13StunPct = Math.max(v13StunPct, res.stunChance);
      v13StunTurns = Math.max(v13StunTurns, res.stunTurns);
      v13HealPct += res.healPct;
    }
    const stunP = Math.max(v13StunPct, num(atk.stunChance, 0), num(atk.sleepChance, 0)) / 100;
    const stunTurns = Math.max(v13StunTurns, num(atk.stunTurns, 0), num(atk.sleepTurns, 0));
    const stunFactor = stunP > 0 ? 1 + stunP * 0.3 : 1;
    if (turnPeak * stunFactor > peakRawHit) {
      peakRawHit = Math.ceil(turnPeak * stunFactor);
    }
    const bounded = Math.min(chance, Math.max(0, 100 - totalChancePct));
    totalChancePct += bounded;
    const prob = bounded / 100;
    weightedMult += prob * expectedHitRatio * cantMissBoost;
    playerSkipRatio += prob * stunP * Math.max(1, stunTurns) * 0.65;
    if (num(atk.lifesteal, 0) > 0) {
      healPerTurnPct += prob * (num(atk.lifesteal, 0) / 100) * 0.05;
    }
    if (v13HealPct > 0) {
      healPerTurnPct += prob * (v13HealPct / 100);
    }
  }

  const normalFrac = Math.max(0, 1 - totalChancePct / 100);
  return {
    expectedDamageMultiplier: Math.max(0.5, normalFrac + weightedMult),
    peakRawHit: Math.max(baseMaxHit, peakRawHit),
    hasDragonbreath,
    healPerTurnPct: Math.min(0.25, healPerTurnPct),
    playerSkipRatio: Math.min(0.5, playerSkipRatio),
  };
}

function buildStaticCombatCatalog(gameObj: Game): Omit<CombatCatalogSnapshot, "ownedEquipmentIds"> {
  const equipment: Record<string, CombatEquipmentItemSnapshot> = {};
  const eqObjects = gameObj.items?.equipment?.allObjects ?? [];
  for (const item of eqObjects) {
    if (!isBaseNamespace(item.namespace) || item.ignoreCompletion) continue;
    const raw = item as unknown as {
      id: string;
      name?: string;
      attackType?: "melee" | "ranged" | "magic";
      ammoTypeRequired?: number;
      ammoType?: number;
      validSlots?: Array<{ id?: string }>;
      occupiesSlots?: Array<{ id?: string }>;
      occupies?: Array<{ id?: string }>;
      cantEquipWith?: Array<{ id?: string }>;
      equipmentStats?: RawEquipStat[];
      modifiers?: RawModEntry[];
      specialAttacks?: unknown[];
      overrideSpecialChances?: number[];
      providedRunes?: Array<{ item?: { id?: string }; quantity?: number }>;
      equipRequirements?: Array<{ type?: string; level?: number; count?: number; skill?: { id?: string }; dungeon?: { id?: string } }>;
    };
    const validSlots = (raw.validSlots ?? []).map((s) => s.id).filter((id): id is string => Boolean(id));
    // Melvor v1.3 uses `occupiesSlots`; fall back to legacy `occupies` for older mock shapes.
    const occupiesSlots = (raw.occupiesSlots ?? raw.occupies ?? []).map((s) => s.id).filter((id): id is string => Boolean(id));
    const cantEquipWith = (raw.cantEquipWith ?? []).map((it) => it?.id).filter((id): id is string => Boolean(id));
    const eq = readRawEquipStatMap(raw.equipmentStats);
    const md = readRawModMap(raw.modifiers);
    const skillReqs: Array<{ skillId: string; level: number }> = [];
    let dungeonReqId: string | undefined;
    let dungeonReqCount: number | undefined;
    for (const r of raw.equipRequirements ?? []) {
      if (r.type === "SkillLevel" && r.skill?.id) {
        skillReqs.push({ skillId: r.skill.id, level: num(r.level, 1) });
      } else if ((r.type === "DungeonCompletion" || r.type === "Completion") && r.dungeon?.id) {
        dungeonReqId = r.dungeon.id;
        dungeonReqCount = Math.max(1, num(r.count, 1));
      }
    }
    const specSpecs = extractSpecialAttackSpecs(raw.specialAttacks, raw.overrideSpecialChances);
    const flatResistancePct = extractModSum(md, "flatResistance");

    equipment[raw.id] = {
      id: raw.id,
      name: String(raw.name ?? raw.id),
      validSlots,
      occupiesSlots,
      attackType: raw.attackType,
      ammoTypeRequired: typeof raw.ammoTypeRequired === "number" ? raw.ammoTypeRequired : undefined,
      ammoType: typeof raw.ammoType === "number" ? raw.ammoType : undefined,
      is2H: occupiesSlots.includes("melvorD:Shield"),
      attackSpeedMs: num(eq.attackSpeed, 4000),
      stabAttackBonus: num(eq.stabAttackBonus, 0),
      slashAttackBonus: num(eq.slashAttackBonus, 0),
      blockAttackBonus: num(eq.blockAttackBonus, 0),
      meleeStrengthBonus: num(eq.meleeStrengthBonus, 0),
      rangedAttackBonus: num(eq.rangedAttackBonus, 0),
      rangedStrengthBonus: num(eq.rangedStrengthBonus, 0),
      magicAttackBonus: num(eq.magicAttackBonus, 0),
      magicDamageBonus: num(eq.magicDamageBonus, 0),
      meleeDefenceBonus: num(eq.meleeDefenceBonus, 0),
      rangedDefenceBonus: num(eq.rangedDefenceBonus, 0),
      magicDefenceBonus: num(eq.magicDefenceBonus, 0),
      damageReductionPct: num(eq.resistance, 0) + flatResistancePct,
      ...(flatResistancePct !== 0 ? { flatResistancePct } : {}),
      ...(extractModSum(md, "evasion") !== 0 ? { evasionPct: extractModSum(md, "evasion") } : {}),
      ...(extractModSum(md, "meleeEvasion") !== 0 ? { meleeEvasionPct: extractModSum(md, "meleeEvasion") } : {}),
      ...(extractModSum(md, "rangedEvasion") !== 0 ? { rangedEvasionPct: extractModSum(md, "rangedEvasion") } : {}),
      ...(extractModSum(md, "magicEvasion") !== 0 ? { magicEvasionPct: extractModSum(md, "magicEvasion") } : {}),
      ...(extractModSum(md, "damageDealtToBosses") !== 0
        ? { damageDealtToBossesPct: extractModSum(md, "damageDealtToBosses") }
        : {}),
      ...(extractModSum(md, "flatMaxHitpoints") !== 0
        ? { flatMaxHitpoints: extractModSum(md, "flatMaxHitpoints") }
        : {}),
      ...(extractModSum(md, "maxHitpoints") !== 0
        ? { maxHitpointsPct: extractModSum(md, "maxHitpoints") }
        : {}),
      ...(cantEquipWith.length > 0 ? { cantEquipWith } : {}),
      accuracyRatingPct: extractModSum(md, "accuracyRating"),
      meleeAccuracyPct: extractModSum(md, "meleeAccuracyRating"),
      rangedAccuracyPct: extractModSum(md, "rangedAccuracyRating"),
      magicAccuracyPct: extractModSum(md, "magicAccuracyRating"),
      maxHitPct: extractModSum(md, "maxHit") + extractModSum(md, "damageDealtToAllMonsters"),
      meleeMaxHitPct: extractModSum(md, "meleeMaxHit"),
      rangedMaxHitPct: extractModSum(md, "rangedMaxHit"),
      magicMaxHitPct: extractModSum(md, "magicMaxHit"),
      flatMagicMaxHit: extractModSum(md, "flatMagicMaxHit"),
      flatMinHit: extractModSum(md, "flatMinHit") + extractModSum(md, "flatMagicMinHit"),
      minHitFromMaxPct: extractModSum(md, "minHitBasedOnMaxHit"),
      attackIntervalPct: extractModSum(md, "attackInterval"),
      flatAttackIntervalMs: extractModSum(md, "flatAttackInterval"),
      lifestealPct: extractModSum(md, "lifesteal") + extractModSum(md, "magicLifesteal"),
      runePreservationPct: extractModSum(md, "runePreservationChance"),
      ammoPreservationPct: extractModSum(md, "ammoPreservationChance"),
      prayerPointPreservationPct: extractModSum(md, "prayerPointPreservationChance"),
      doubleRuneProvision: extractModSum(md, "doubleRuneProvision") > 0,
      dragonBreathReductionPct: Math.max(0, -extractModSum(md, "dragonBreathDamage")),
      bypassSlayerItems: extractModSum(md, "bypassSlayerItems") > 0,
      slayerAreaNegation: extractModSum(md, "flatSlayerAreaEffectNegation"),
      damageToSlayerTasksPct: extractModSum(md, "damageDealtToSlayerTasks"),
      damageToMonstersInAreaPct: extractModSum(md, "damageDealtToMonstersInArea"),
      specialDamageMultiplier: summarizeWeaponSpecialMultiplier(raw.specialAttacks, raw.overrideSpecialChances),
      ...(specSpecs.length > 0 ? { specialAttacks: specSpecs } : {}),
      providedRunes: (raw.providedRunes ?? []).map((r) => r.item?.id).filter((id): id is string => Boolean(id)),
      ...(() => {
        const prq = (raw.providedRunes ?? [])
          .filter((r) => Boolean(r?.item?.id))
          .map((r) => ({ itemId: r.item!.id!, quantity: Math.max(1, num(r.quantity, 1)) }));
        return prq.length > 0 ? { providedRuneQuantities: prq } : {};
      })(),
      skillReqs,
      dungeonReqId,
      ...(dungeonReqCount ? { dungeonReqCount } : {}),
    };
  }

  const spells: CombatSpellSnapshot[] = [];
  const rawSpells = (gameObj as unknown as { attackSpells?: { allObjects?: Array<Record<string, unknown>> } }).attackSpells?.allObjects ?? [];
  for (const sp of rawSpells) {
    if (!isBaseNamespace(sp.namespace as string | undefined)) continue;
    const runes = Array.isArray(sp.runesRequired)
      ? (sp.runesRequired as Array<{ item?: { id?: string }; quantity?: number }>)
          .filter((r) => r.item?.id)
          .map((r) => ({ itemId: r.item!.id!, quantity: Math.max(1, num(r.quantity, 1)) }))
      : [];
    const spellbook = sp.spellbook as {
      allowDamageModifiers?: boolean;
      requirements?: Array<{ type?: string; dungeon?: { id?: string }; count?: number }>;
    } | undefined;
    const reqItem = (sp.requiredItem as { id?: string } | undefined)?.id;
    let requiresDungeonId: string | undefined;
    let requiresDungeonCount: number | undefined;
    const spReqs = [
      ...((sp.requirements as Array<{ type?: string; dungeon?: { id?: string }; count?: number }> | undefined) ?? []),
      ...(spellbook?.requirements ?? []),
    ];
    for (const r of spReqs) {
      if (r.type === "DungeonCompletion" && r.dungeon?.id) {
        requiresDungeonId = r.dungeon.id;
        requiresDungeonCount = Math.max(requiresDungeonCount ?? 1, num(r.count, 1));
      }
    }
    const spellSpec = sp.specialAttack ? extractSpecialAttackSpecs([sp.specialAttack], undefined, 100)[0] : undefined;
    spells.push({
      id: String(sp.id ?? ""),
      name: String(sp.name ?? sp.id ?? ""),
      level: Math.max(1, num(sp.level, 1)),
      maxHit: num(sp.maxHit, 1),
      allowDamageModifiers: Boolean(spellbook?.allowDamageModifiers ?? true),
      requiredItemId: reqItem,
      ...(requiresDungeonId ? { requiresDungeonId, requiresDungeonCount } : {}),
      ...(spellSpec ? { specialAttack: spellSpec } : {}),
      runesPerCast: runes,
    });
  }
  spells.sort((a, b) => a.level - b.level || a.maxHit - b.maxHit);

  const curses: CombatCurseSpellSnapshot[] = [];
  const rawCurses = (gameObj as unknown as { curseSpells?: { allObjects?: Array<Record<string, unknown>> } }).curseSpells?.allObjects ?? [];
  for (const cu of rawCurses) {
    if (!isBaseNamespace(cu.namespace as string | undefined)) continue;
    const runes = Array.isArray(cu.runesRequired)
      ? (cu.runesRequired as Array<{ item?: { id?: string }; quantity?: number }>)
          .filter((r) => r.item?.id)
          .map((r) => ({ itemId: r.item!.id!, quantity: Math.max(1, num(r.quantity, 1)) }))
      : [];
    const cuEffect = cu.effect as
      | { modifiers?: unknown; stats?: { modifiers?: unknown }; statGroups?: Record<string, { modifiers?: unknown } | undefined> }
      | undefined;
    // v1.3.1 curses hold their debuff in `effect.statGroups.<group>.modifiers` (Blinding I:
    // accuracyRating -5); `effect.modifiers` / `effect.stats.modifiers` cover older shapes.
    const statGroupMods = Object.values(cuEffect?.statGroups ?? {}).flatMap((group) =>
      Array.isArray(group?.modifiers) ? group.modifiers : []
    );
    const effMods =
      statGroupMods.length > 0
        ? parseModEffects(statGroupMods)
        : parseModEffects(cuEffect?.modifiers ?? cuEffect?.stats?.modifiers);
    let damageTakenPct = 0;
    let evasionReductionPct = 0;
    let accuracyReductionPct = 0;
    for (const m of effMods) {
      if (m.modifierId === "melvorD:damageTaken") damageTakenPct += m.value;
      else if (m.modifierId === "melvorD:evasion") evasionReductionPct += -m.value;
      else if (m.modifierId === "melvorD:accuracyRating") accuracyReductionPct += -m.value;
    }
    curses.push({
      id: String(cu.id ?? ""),
      name: String(cu.name ?? cu.id ?? ""),
      level: Math.max(1, num(cu.level, 1)),
      damageTakenPct,
      evasionReductionPct,
      accuracyReductionPct,
      runesPerCast: runes,
    });
  }

  const auroras: CombatAuroraSpellSnapshot[] = [];
  const rawAuroras = (gameObj as unknown as { auroraSpells?: { allObjects?: Array<Record<string, unknown>> } }).auroraSpells?.allObjects ?? [];
  for (const au of rawAuroras) {
    if (!isBaseNamespace(au.namespace as string | undefined)) continue;
    const runes = Array.isArray(au.runesRequired)
      ? (au.runesRequired as Array<{ item?: { id?: string }; quantity?: number }>)
          .filter((r) => r.item?.id)
          .map((r) => ({ itemId: r.item!.id!, quantity: Math.max(1, num(r.quantity, 1)) }))
      : [];
    auroras.push({
      id: String(au.id ?? ""),
      name: String(au.name ?? au.id ?? ""),
      level: Math.max(1, num(au.level, 1)),
      modifiers: parseModEffects((au.stats as { modifiers?: unknown } | undefined)?.modifiers),
      runesPerCast: runes,
    });
  }

  const itemSynergies: Array<{ itemIds: string[]; modifiers: ModEffectSpec[] }> = [];
  const rawItemSynergies = (gameObj as unknown as {
    itemSynergies?: Iterable<{ items?: Array<{ id?: string; namespace?: string }>; playerModifiers?: unknown }>;
  }).itemSynergies;
  if (rawItemSynergies) {
    for (const syn of rawItemSynergies) {
      const ids = (syn.items ?? [])
        .filter((it) => Boolean(it?.id) && isBaseNamespace(it.namespace))
        .map((it) => it.id!);
      const mods = parseModEffects(syn.playerModifiers);
      if (ids.length >= 2 && mods.length > 0) {
        itemSynergies.push({ itemIds: ids, modifiers: mods });
      }
    }
  }

  const prayers: CombatPrayerSnapshot[] = [];
  const rawPrayers = (gameObj as unknown as { prayers?: { allObjects?: Array<Record<string, unknown>> } }).prayers?.allObjects ?? [];
  for (const pr of rawPrayers) {
    if (!isBaseNamespace(pr.namespace as string | undefined)) continue;
    const md = readRawModMap((pr.stats as { modifiers?: RawModEntry[] } | undefined)?.modifiers);
    const meleeProt = extractModSum(md, "meleeProtection");
    const rangedProt = extractModSum(md, "rangedProtection");
    const magicProt = extractModSum(md, "magicProtection");
    let protectFromStyle: "melee" | "ranged" | "magic" | undefined;
    let protectChancePct: number | undefined;
    if (meleeProt > 0) {
      protectFromStyle = "melee";
      protectChancePct = meleeProt;
    } else if (rangedProt > 0) {
      protectFromStyle = "ranged";
      protectChancePct = rangedProt;
    } else if (magicProt > 0) {
      protectFromStyle = "magic";
      protectChancePct = magicProt;
    }
    const maxHpPct = extractModSum(md, "maxHitpoints");
    const dmgPct = extractModSum(md, "damageDealtToAllMonsters") + extractModSum(md, "damageDealt");
    prayers.push({
      id: String(pr.id ?? ""),
      name: String(pr.name ?? pr.id ?? ""),
      level: Math.max(1, num(pr.level, 1)),
      pointsPerPlayer: num(pr.pointsPerPlayer, 0),
      pointsPerEnemy: num(pr.pointsPerEnemy, 0),
      pointsPerRegen: num(pr.pointsPerRegen, 0),
      accuracyPct: extractModSum(md, "accuracyRating"),
      meleeAccuracyPct: extractModSum(md, "meleeAccuracyRating"),
      rangedAccuracyPct: extractModSum(md, "rangedAccuracyRating"),
      magicAccuracyPct: extractModSum(md, "magicAccuracyRating"),
      meleeMaxHitPct: extractModSum(md, "meleeMaxHit"),
      rangedMaxHitPct: extractModSum(md, "rangedMaxHit"),
      magicMaxHitPct: extractModSum(md, "magicMaxHit"),
      minHitFromMaxPct: extractModSum(md, "minHitBasedOnMaxHit"),
      damageReductionPct: extractModSum(md, "flatResistance"),
      evasionPct: extractModSum(md, "evasion"),
      meleeEvasionPct: extractModSum(md, "meleeEvasion"),
      rangedEvasionPct: extractModSum(md, "rangedEvasion"),
      magicEvasionPct: extractModSum(md, "magicEvasion"),
      ...(protectFromStyle ? { protectFromStyle, protectChancePct } : {}),
      ...(maxHpPct !== 0 ? { maxHitpointsPct: maxHpPct } : {}),
      ...(dmgPct !== 0 ? { damageDealtPct: dmgPct } : {}),
    });
  }

  const slayerCategories: SlayerCategorySnapshot[] = [];
  const cats = (gameObj.combat as unknown as {
    slayerTask?: {
      categories?: {
        allObjects?: Array<{
          id?: string;
          name?: string;
          namespace?: string;
          level?: number;
          currencyRewards?: Array<{ currency?: { id?: string }; percent?: number }>;
          getMonsterFilter?: () => (m: Game["monsters"]["allObjects"][number]) => boolean;
        }>;
      };
    };
  })?.slayerTask?.categories?.allObjects ?? [];
  for (const cat of cats) {
    if (!isBaseNamespace(cat.namespace) || !cat.id) continue;
    // A missing or throwing getMonsterFilter must NOT widen the pool to every canSlayer monster:
    // record the category as unavailable with an empty pool instead.
    let filter: ((m: (typeof gameObj.monsters)["allObjects"][number]) => boolean) | undefined;
    let filterUnavailable = false;
    if (typeof cat.getMonsterFilter === "function") {
      filter = safeCall(() => cat.getMonsterFilter!(), undefined);
      filterUnavailable = filter === undefined;
    } else {
      filterUnavailable = true;
    }
    const scReward = cat.currencyRewards?.find((r) => r.currency?.id === "melvorD:SlayerCoins")?.percent ?? 10;
    const monsterIds: string[] = [];
    if (!filterUnavailable) {
      for (const m of gameObj.monsters?.allObjects ?? []) {
        if (!isBaseNamespace(m.namespace) || m.ignoreCompletion || !m.canSlayer) continue;
        let member = false;
        try {
          member = filter!(m);
        } catch {
          member = false;
        }
        if (member) monsterIds.push(m.id);
      }
    }
    slayerCategories.push({
      id: cat.id,
      name: String(cat.name ?? cat.id),
      levelReq: Math.max(1, num(cat.level, 1)),
      currencyPercent: scReward,
      monsterIds,
      ...(filterUnavailable ? { filterUnavailable: true } : {}),
    });
  }

  // Live attack styles: each `experienceGain` entry names a skill and its damage-to-XP ratio.
  const liveAttackStyles =
    (gameObj as unknown as {
      attackStyles?: { allObjects?: Iterable<{ experienceGain?: Array<{ skill?: { id?: string }; ratio?: number }> }> };
    }).attackStyles?.allObjects ?? [];
  const attackStyleXpRatios: Record<string, number> = {};
  for (const style of liveAttackStyles) {
    for (const gain of style.experienceGain ?? []) {
      const skillId = gain.skill?.id;
      const ratio = gain.ratio;
      if (typeof skillId !== "string" || typeof ratio !== "number" || !Number.isFinite(ratio) || ratio <= 0) continue;
      attackStyleXpRatios[skillId] = Math.max(attackStyleXpRatios[skillId] ?? 0, ratio);
    }
  }

  return {
    equipment,
    spells,
    ...(curses.length > 0 ? { curses } : {}),
    ...(auroras.length > 0 ? { auroras } : {}),
    ...(Object.keys(attackStyleXpRatios).length > 0 ? { attackStyleXpRatios } : {}),
    ...(itemSynergies.length > 0 ? { itemSynergies } : {}),
    prayers,
    slayerCategories,
  };
}

interface StaticMonsterTemplate {
  base: Omit<MonsterSnapshot, "killCount">;
  monsterRef: Game["monsters"]["allObjects"][number];
}

interface StaticDungeonTemplate {
  base: Omit<DungeonSnapshot, "completions">;
  dungeonRef: Game["dungeons"]["allObjects"][number];
}

interface StaticPetTemplate {
  base: Omit<PetSnapshot, "unlocked">;
  petRef: Game["pets"]["allObjects"][number];
}

interface StaticAgilityObstacleTemplate {
  base: Omit<NonNullable<CompletionSnapshot["agilityCatalog"]>["obstacles"][number], "liveGpCost" | "liveScCost" | "liveItemCosts">;
  fallbackGpCost: number;
  fallbackScCost: number;
  fallbackItemCosts: Array<{ itemId: string; quantity: number }>;
  obsRef: unknown;
}

interface StaticAgilityPillarTemplate {
  base: Omit<NonNullable<CompletionSnapshot["agilityCatalog"]>["pillars"][number], "liveGpCost" | "liveItemCosts">;
  fallbackGpCost: number;
  fallbackItemCosts: Array<{ itemId: string; quantity: number }>;
  pillarRef: unknown;
}

interface StaticTownshipData {
  townHallMaxUpgrades: number;
  rawTownHallGpCost: number;
  housingBuildings: NonNullable<NonNullable<CompletionSnapshot["townshipCatalog"]>["housingBuildings"]>;
  tasks: Array<{
    id: string;
    taskRef: unknown;
    itemGoals: Array<{ itemId: string; quantity: number }>;
    monsterGoals?: Array<{ monsterId: string; quantity: number }>;
    skillXpGoals?: Array<{ skillId: string; quantity: number }>;
  }>;
}

export interface StaticBaseCatalog {
  items: StaticItemTemplate[];
  monsters: StaticMonsterTemplate[];
  dungeons: StaticDungeonTemplate[];
  strongholds: Record<string, StrongholdSnapshot>;
  pets: StaticPetTemplate[];
  combatCatalog: Omit<CombatCatalogSnapshot, "ownedEquipmentIds">;
  skillCatalog: CompletionSnapshot["skillCatalog"];
  agilityObstacles: StaticAgilityObstacleTemplate[];
  agilityPillars: StaticAgilityPillarTemplate[];
  potionCatalog: CompletionSnapshot["potionCatalog"];
  synergyCatalog: CompletionSnapshot["synergyCatalog"];
  shopCatalog: CompletionSnapshot["shopCatalog"];
  farmingCatalog: CompletionSnapshot["farmingCatalog"];
  townshipStatic: StaticTownshipData;
}

const STATIC_CATALOG_CACHE = new WeakMap<object, StaticBaseCatalog>();

/**
 * Clears the cached Base Game static catalog for `gameObj` so reloaded or patched game data is re-indexed.
 */
export function invalidateStaticCatalogCache(gameObj?: Game): void {
  if (gameObj && typeof gameObj === "object") {
    STATIC_CATALOG_CACHE.delete(gameObj);
  }
  lastStaticCatalogCacheHit = false;
}

function extractCostsObj(costs: unknown): { gp: number; sc: number; items: Array<{ itemId: string; quantity: number }> } {
  const c = costs as {
    getCurrencyQuantityArray?: () => Array<{ currency?: { id?: string }; quantity?: number }>;
    getItemQuantityArray?: () => Array<{ item?: { id?: string }; quantity?: number }>;
    _currencies?: Map<{ id?: string }, number>;
    _items?: Map<{ id?: string }, number>;
  } | undefined;
  let gp = 0;
  let sc = 0;
  const items: Array<{ itemId: string; quantity: number }> = [];
  if (typeof c?.getCurrencyQuantityArray === "function") {
    for (const cur of c.getCurrencyQuantityArray()) {
      if (cur?.currency?.id === "melvorD:GP") gp += num(cur.quantity, 0);
      else if (cur?.currency?.id === "melvorD:SlayerCoins") sc += num(cur.quantity, 0);
    }
  } else if (c?._currencies) {
    c._currencies.forEach((v, k) => {
      if (k?.id === "melvorD:GP") gp += num(v, 0);
      else if (k?.id === "melvorD:SlayerCoins") sc += num(v, 0);
    });
  }
  if (typeof c?.getItemQuantityArray === "function") {
    for (const it of c.getItemQuantityArray()) {
      if (it?.item?.id) items.push({ itemId: it.item.id, quantity: Math.max(1, num(it.quantity, 1)) });
    }
  } else if (c?._items) {
    c._items.forEach((v, k) => {
      if (k?.id) items.push({ itemId: k.id, quantity: Math.max(1, num(v, 1)) });
    });
  }
  return { gp, sc, items };
}

export function buildStaticBaseCatalog(gameObj: Game): StaticBaseCatalog {
  const multiplier = readLiveNumberMultiplier();
  const sourcesMap = collectBaseItemSources(gameObj);
  const items: StaticItemTemplate[] = [];
  for (const item of gameObj.items?.allObjects ?? []) {
    if (!isBaseNamespace(item.namespace) || item.ignoreCompletion) continue;
    const sellsFor = num((item.sellsFor as { quantity?: number } | undefined)?.quantity, 0);
    const parsedMods = parseModEffects((item as unknown as { modifiers?: unknown }).modifiers);
    items.push({
      id: item.id,
      name: String(item.name ?? item.id),
      sellsForGp: sellsFor,
      type: String(item.type ?? ""),
      category: String(item.category ?? ""),
      hasValidSlots: "validSlots" in item,
      sources: sourcesMap.get(item.id) ?? [],
      modifiers: parsedMods,
      itemRef: item,
    });
  }

  const monsterDungeon = new Map<string, string>();
  const monsterStronghold = new Map<string, string>();
  const dungeons: StaticDungeonTemplate[] = [];
  const dungeonPets = new Map<string, { id: string; weight: number }>();
  const slayerPets = new Map<string, { id: string; weight: number }>();
  const strongholdPets = new Map<string, { id: string; weight: number }>();
  const monsterPets = new Map<string, { id: string; weight: number }>();

  for (const dungeon of gameObj.dungeons?.allObjects ?? []) {
    if (!isBaseNamespace(dungeon.namespace)) continue;
    const monsterIds = (dungeon.monsters ?? []).map((m) => m.id);
    for (const mid of monsterIds) {
      if (!monsterDungeon.has(mid)) monsterDungeon.set(mid, dungeon.id);
    }
    const petObj = dungeon.pet as { pet?: { id?: string }; weight?: number } | undefined;
    if (petObj?.pet?.id) {
      dungeonPets.set(petObj.pet.id, { id: dungeon.id, weight: num(petObj.weight, 350) });
    }
    dungeons.push({
      dungeonRef: dungeon,
      base: {
        id: dungeon.id,
        name: String(dungeon.name ?? dungeon.id),
        monsterIds,
        rewardChestId: dungeon.rewards?.[0]?.id,
        oneTimeRewardId: dungeon.oneTimeReward?.id,
        petId: petObj?.pet?.id,
        fixedPetClears: Boolean((dungeon as unknown as { fixedPetClears?: boolean }).fixedPetClears),
        isGatekeeper:
          dungeon.id === "melvorF:Into_the_Mist" ||
          dungeon.id === "melvorF:Impending_Darkness" ||
          dungeon.id.endsWith("_God_Dungeon"),
      },
    });
  }

  const strongholds: Record<string, StrongholdSnapshot> = {};
  for (const sh of gameObj.strongholds?.allObjects ?? []) {
    if (!isBaseNamespace(sh.namespace)) continue;
    const shRaw = sh as unknown as {
      id: string;
      name?: string;
      monsters?: Array<{ id: string }>;
      pet?: { pet?: { id?: string }; weight?: number };
      tiers?: {
        Standard?: { requiredItems?: Array<{ id?: string }> };
        Augmented?: { requiredItems?: Array<{ id?: string }> };
        Superior?: {
          requiredItems?: Array<{ id?: string }>;
          passives?: Array<{ id?: string; modifiers?: unknown }>;
        };
      };
    };
    const mIds = (shRaw.monsters ?? []).map((m) => m.id);
    for (const mid of mIds) {
      if (!monsterStronghold.has(mid)) monsterStronghold.set(mid, sh.id);
    }
    const sp = shRaw.pet;
    if (sp?.pet?.id) {
      strongholdPets.set(sp.pet.id, { id: sh.id, weight: num(sp.weight, 250) });
    }
    let superiorDamageBonusPct = 25;
    for (const p of shRaw.tiers?.Superior?.passives ?? []) {
      const m = p?.id?.match(/StrongholdDamageModifier(\d+)/);
      if (m) superiorDamageBonusPct = Math.max(superiorDamageBonusPct, Number(m[1]));
    }
    const tierRequiredItems = {
      standard: (shRaw.tiers?.Standard?.requiredItems ?? []).map((it) => it?.id).filter((id): id is string => Boolean(id)),
      augmented: (shRaw.tiers?.Augmented?.requiredItems ?? []).map((it) => it?.id).filter((id): id is string => Boolean(id)),
      superior: (shRaw.tiers?.Superior?.requiredItems ?? []).map((it) => it?.id).filter((id): id is string => Boolean(id)),
    };
    const superiorPassives = (shRaw.tiers?.Superior?.passives ?? []).flatMap((p) => parseModEffects(p?.modifiers));
    strongholds[sh.id] = {
      id: sh.id,
      name: String(shRaw.name ?? sh.id),
      monsterIds: mIds,
      petId: sp?.pet?.id,
      superiorDamageBonusPct,
      tierRequiredItems,
      ...(superiorPassives.length > 0 ? { superiorPassives } : {}),
    };
  }

  for (const a of gameObj.slayerAreas?.allObjects ?? []) {
    if (isBaseNamespace(a.namespace) && a.pet?.pet?.id) {
      slayerPets.set(a.pet.pet.id, { id: a.id, weight: num(a.pet.weight, 7500) });
    }
  }

  // Coins come from the area, not only the monster: in a dungeon only the last monster pays.
  const coinDropMonsterIds = new Set<string>();
  const strongholdRegistry = "strongholds" in gameObj ? gameObj.strongholds : undefined;
  for (const registry of [gameObj.combatAreas, gameObj.slayerAreas, strongholdRegistry]) {
    // Narrowed from the live registry shape shared by all three area kinds.
    const areaRegistry = registry as
      | { allObjects?: Array<{ dropsCurrency?: boolean; monsters?: Array<{ id?: string }> }> }
      | undefined;
    for (const area of areaRegistry?.allObjects ?? []) {
      if (area.dropsCurrency === false) continue;
      for (const m of area.monsters ?? []) if (m.id) coinDropMonsterIds.add(m.id);
    }
  }

  for (const dungeon of gameObj.dungeons?.allObjects ?? []) {
    const last = dungeon.monsters?.at(-1)?.id;
    if (last) coinDropMonsterIds.add(last);
  }

  const monsters: StaticMonsterTemplate[] = [];
  for (const monster of gameObj.monsters?.allObjects ?? []) {
    if (!isBaseNamespace(monster.namespace) || monster.ignoreCompletion) continue;
    if (monster.pet?.pet?.id) {
      monsterPets.set(monster.pet.pet.id, { id: monster.id, weight: num(monster.pet.kills, 1) });
    }
    const area = gameObj.monsterAreas?.get?.(monster);
    // Melvor v1.3 SlayerArea uses `slayerLevelRequired` (fall back to `slayerLevel` for older mocks).
    const isSlayerArea = area !== undefined && ("slayerLevelRequired" in area || "slayerLevel" in area);
    const slayerAreaRaw = area as unknown as {
      id?: string;
      slayerLevelRequired?: number;
      slayerLevel?: number;
      areaEffect?: {
        target?: string;
        magnitude?: number;
        modifiers?: RawModEntry[];
        applicator?: { baseChance?: number; effect?: { id?: string; parameters?: Record<string, { default?: number }> }; initialParams?: Record<string, number> };
      } | boolean;
      areaEffectMagnitude?: number;
      areaEffectDescription?: string;
      entryRequirements?: Array<{
        type?: string;
        item?: { id?: string };
        dungeon?: { id?: string };
        purchase?: { id?: string };
      }>;
    } | undefined;
    const slayerLevelReq = isSlayerArea
      ? num(slayerAreaRaw?.slayerLevelRequired ?? slayerAreaRaw?.slayerLevel, 0)
      : 0;
    let slayerAreaItemReq: string | undefined;
    let slayerAreaRequiresDungeonId: string | undefined;
    let slayerAreaRequiresShopId: string | undefined;
    for (const r of slayerAreaRaw?.entryRequirements ?? []) {
      if (r.type === "SlayerItem" && r.item?.id) slayerAreaItemReq = r.item.id;
      else if (r.type === "DungeonCompletion" && r.dungeon?.id) slayerAreaRequiresDungeonId = r.dungeon.id;
      else if (r.type === "ShopPurchase" && r.purchase?.id) slayerAreaRequiresShopId = r.purchase.id;
    }

    let slayerAreaEffect: SlayerAreaEffectSnapshot | undefined;
    if (isSlayerArea && slayerAreaRaw?.areaEffect) {
      const aeObj = typeof slayerAreaRaw.areaEffect === "object" ? slayerAreaRaw.areaEffect : undefined;
      const mag = num(aeObj?.magnitude ?? slayerAreaRaw.areaEffectMagnitude, 0);
      const areaMods = readRawModMap(aeObj?.modifiers);
      const scaleMod = (k: string): number => {
        const rawV = extractModSum(areaMods, k);
        // In v1.3 areaEffect.modifiers values already carry magnitude when abs(rawV) > 1 or unit-scaled when abs(rawV) === 1.
        if (rawV === 0) return 0;
        return Math.abs(rawV) === 1 && mag > 0 ? rawV * mag : rawV;
      };
      let enemyHealEveryNTurns: { turns: number; pct: number } | undefined;
      if (aeObj?.target === "Enemy" && aeObj.applicator) {
        const pct = num(aeObj.applicator.initialParams?.percent ?? aeObj.applicator.effect?.parameters?.percent?.default, mag);
        const turns = Math.max(1, num(aeObj.applicator.initialParams?.turns ?? aeObj.applicator.effect?.parameters?.turns?.default, 2));
        if (pct > 0) enemyHealEveryNTurns = { turns, pct };
      } else if (slayerAreaRaw.id === "melvorF:High_Lands" && mag > 0) {
        enemyHealEveryNTurns = { turns: 5, pct: mag };
      } else if (slayerAreaRaw.id === "melvorF:UnhallowedWasteland" && mag > 0) {
        enemyHealEveryNTurns = { turns: 2, pct: mag };
      }
      slayerAreaEffect = {
        accuracyPct: scaleMod("accuracyRating"),
        evasionPct: scaleMod("evasion"),
        magicEvasionIfNotMagicPct: scaleMod("magicEvasion"),
        attackIntervalPct: scaleMod("attackInterval"),
        prayerCostPct: scaleMod("prayerPointCost"),
        autoEatEfficiencyPct: scaleMod("autoEatEfficiency"),
        hpRegenPct: scaleMod("hitpointRegeneration"),
        ...(enemyHealEveryNTurns ? { enemyHealEveryNTurns } : {}),
      };
    }

    const levels = monster.levels as {
      Hitpoints?: number;
      Attack?: number;
      Strength?: number;
      Defence?: number;
      Ranged?: number;
      Magic?: number;
    } | undefined;
    const hp = Math.max(10, num(levels?.Hitpoints, 10) * multiplier);
    const rawEqStats = (monster as unknown as { equipmentStats?: RawEquipStat[] }).equipmentStats;
    const eqMap = readRawEquipStatMap(rawEqStats);
    const hasRealEqStats = Array.isArray(rawEqStats);
    const attackType = (monster.attackType ?? "melee") as "melee" | "ranged" | "magic" | "random";

    const atkIntervalMs = hasRealEqStats
      ? Math.max(250, num(eqMap.attackSpeed, 4000))
      : 4000;
    const drPct = hasRealEqStats
      ? Math.max(0, Math.min(95, num(eqMap.resistance, 0)))
      : (monster.isBoss ? 15 : 0);

    const defLvl = Math.max(1, num(levels?.Defence, 1));
    const magLvl = Math.max(1, num(levels?.Magic, 1));
    const evasionMelee = hasRealEqStats
      ? calcStandardStat(defLvl, num(eqMap.meleeDefenceBonus, 0))
      : Math.max(100, defLvl * 35);
    const evasionRanged = hasRealEqStats
      ? calcStandardStat(defLvl, num(eqMap.rangedDefenceBonus, 0))
      : Math.max(100, defLvl * 35);
    const evasionMagic = hasRealEqStats
      ? calcStandardStat(Math.floor(defLvl * 0.3 + magLvl * 0.7), num(eqMap.magicDefenceBonus, 0))
      : Math.max(100, defLvl * 35);

    let accuracy: number;
    if (hasRealEqStats) {
      if (attackType === "magic") {
        accuracy = calcStandardStat(magLvl, num(eqMap.magicAttackBonus, 0));
      } else if (attackType === "ranged") {
        accuracy = calcStandardStat(Math.max(1, num(levels?.Ranged, 1)), num(eqMap.rangedAttackBonus, 0));
      } else {
        const meleeAccBonus = Math.max(
          num(eqMap.stabAttackBonus, 0),
          num(eqMap.slashAttackBonus, 0),
          num(eqMap.blockAttackBonus, 0)
        );
        accuracy = calcStandardStat(Math.max(1, num(levels?.Attack, 1)), meleeAccBonus);
      }
    } else {
      accuracy = Math.max(100, num(levels?.Attack, 1) * 35);
    }

    const spell = (monster as unknown as {
      selectedSpell?: { maxHit?: number; spellbook?: { allowDamageModifiers?: boolean } };
    }).selectedSpell;
    let maxHit: number;
    if (hasRealEqStats) {
      if (attackType === "magic" && spell && typeof spell.maxHit === "number") {
        const allowMods = spell.spellbook?.allowDamageModifiers ?? true;
        maxHit = allowMods
          ? Math.max(
              10,
              Math.floor(
                multiplier *
                  spell.maxHit *
                  (1 + num(eqMap.magicDamageBonus, 0) / 100) *
                  (1 + (magLvl + 1) / 200)
              )
            )
          : Math.max(10, Math.round(multiplier * spell.maxHit));
      } else if (attackType === "ranged") {
        maxHit = calcStandardMaxHit(num(levels?.Ranged, 1), num(eqMap.rangedStrengthBonus, 0), multiplier);
      } else {
        maxHit = calcStandardMaxHit(num(levels?.Strength, 1), num(eqMap.meleeStrengthBonus, 0), multiplier);
      }
    } else {
      maxHit = Math.max(10, Math.round(num(monster.combatLevel, 10) * 1.8));
    }

    const specialSummary = summarizeMonsterSpecials(
      (monster as unknown as { specialAttacks?: unknown }).specialAttacks,
      maxHit,
      hp,
      multiplier
    );
    const specialAttacks = extractSpecialAttackSpecs(
      (monster as unknown as { specialAttacks?: unknown }).specialAttacks
    );
    const totalLootW = Math.max(1, num(monster.lootTable?.totalWeight, 1));
    const lootChance = Math.max(0, Math.min(1, num(monster.lootChance, 100) / 100));
    // The mod typings omit the min/max coin shape the live game uses.
    const currencyDrops = ("currencyDrops" in monster ? monster.currencyDrops : undefined) as
      | Array<{ currency?: { id?: string }; min?: number; max?: number }>
      | undefined;
    const coinDrop = currencyDrops?.find((c) => c.currency?.id === "melvorD:GP");
    const monsterPassives = (
      (monster as unknown as { passives?: Array<{ modifiers?: unknown }> }).passives ?? []
    ).flatMap((p) => parseModEffects(p?.modifiers));
    let minHit = 1;
    for (const pm of monsterPassives) {
      if (pm.modifierId === "melvorD:flatMinHit") minHit = Math.max(minHit, 1 + pm.value);
    }

    monsters.push({
      monsterRef: monster,
      base: {
        id: monster.id,
        name: String(monster.name ?? monster.id),
        combatLevel: num(monster.combatLevel, 1),
        isBoss: Boolean(monster.isBoss),
        canSlayer: Boolean(monster.canSlayer),
        maxHitpoints: hp,
        attackType,
        maxHit,
        magicLevel: magLvl,
        minHit,
        ...(monsterPassives.length > 0 ? { passives: monsterPassives } : {}),
        ...(specialAttacks.length > 0 ? { specialAttacks } : {}),
        attackIntervalMs: atkIntervalMs,
        evasionMelee,
        evasionRanged,
        evasionMagic,
        accuracy,
        damageReductionPct: drPct,
        slayerLevelReq,
        inSlayerArea: isSlayerArea,
        ...(slayerAreaRaw?.id && isSlayerArea ? { slayerAreaId: slayerAreaRaw.id } : {}),
        ...(slayerAreaItemReq ? { slayerAreaItemReq } : {}),
        ...(slayerAreaRequiresDungeonId ? { slayerAreaRequiresDungeonId } : {}),
        ...(slayerAreaRequiresShopId ? { slayerAreaRequiresShopId } : {}),
        ...(slayerAreaEffect ? { slayerAreaEffect } : {}),
        dungeonId: monsterDungeon.get(monster.id),
        strongholdId: monsterStronghold.get(monster.id),
        ...(specialSummary ? { specialSummary } : {}),
        ...(coinDrop && coinDropMonsterIds.has(monster.id)
          ? { gpDrop: { min: num(coinDrop.min, 0), max: num(coinDrop.max, 0) } }
          : {}),
        dropItems: (monster.lootTable?.drops ?? [])
          .filter((d) => d?.item?.id)
          .map((d) => ({
            itemId: d.item!.id!,
            probability: lootChance * (num(d.weight, 1) / totalLootW),
            quantity: (num(d.minQuantity, 1) + num(d.maxQuantity, 1)) / 2,
          })),
      },
    });
  }

  const tsShopPets = new Map<string, { buildings: number; level: number }>();
  for (const p of gameObj.shop?.purchases?.allObjects ?? []) {
    if (!isBaseNamespace(p.namespace)) continue;
    const containsPet = (p as unknown as { contains?: { pet?: { id?: string } } }).contains?.pet;
    if (containsPet?.id || ["Marcy", "Roger", "Ace", "Layla", "MisterFuzzbutt", "OctaviusLepidus"].includes(p.localID)) {
      let buildings = 1;
      let level = 35;
      for (const req of p.purchaseRequirements ?? []) {
        const r = req as unknown as { type?: string; count?: number; level?: number };
        if (r.type === "TownshipBuilding") buildings = num(r.count, buildings);
        if (r.type === "SkillLevel") level = num(r.level, level);
      }
      const petKey = containsPet?.id ?? p.id;
      tsShopPets.set(petKey, { buildings, level });
    }
  }

  const pets: StaticPetTemplate[] = [];
  for (const pet of gameObj.pets?.allObjects ?? []) {
    if (!isBaseNamespace(pet.namespace) || pet.ignoreCompletion) continue;
    let sourceKind: PetSnapshot["sourceKind"] = "skill";
    let sourceId: string | undefined;
    let weight: number | undefined;
    let reqBuildings: number | undefined;

    if (pet.id === "melvorD:Ty") {
      sourceKind = "mastery";
    } else if (pet.id === "melvorF:Saki") {
      sourceKind = "mastery120";
    } else if (pet.id === "melvorF:Mark") {
      sourceKind = "summoningMark4";
    } else if (pet.id === "melvorF:B") {
      sourceKind = "townshipTick";
    } else if (tsShopPets.has(pet.id)) {
      sourceKind = "townshipShop";
      const info = tsShopPets.get(pet.id)!;
      reqBuildings = info.buildings;
    } else if (dungeonPets.has(pet.id)) {
      sourceKind = "dungeon";
      const d = dungeonPets.get(pet.id)!;
      sourceId = d.id;
      weight = d.weight;
    } else if (slayerPets.has(pet.id)) {
      sourceKind = "slayerArea";
      const a = slayerPets.get(pet.id)!;
      sourceId = a.id;
      weight = a.weight;
    } else if (strongholdPets.has(pet.id)) {
      sourceKind = "stronghold";
      const s = strongholdPets.get(pet.id)!;
      sourceId = s.id;
      weight = s.weight;
    } else if (monsterPets.has(pet.id)) {
      sourceKind = "monster";
      const m = monsterPets.get(pet.id)!;
      sourceId = m.id;
      weight = m.weight;
    }

    pets.push({
      petRef: pet,
      base: {
        id: pet.id,
        name: String(pet.name ?? pet.id),
        acquiredBy: String(pet.acquiredBy ?? ""),
        sourceKind,
        skillId: pet.skill?.id,
        sourceId,
        weight,
        scaleWithMasteryPool: Boolean(pet.scaleChanceWithMasteryPool),
        requiresTownshipBuildings: reqBuildings,
      },
    });
  }

  const combatCatalog = buildStaticCombatCatalog(gameObj);

  const defaultRealm = gameObj.defaultRealm;
  const fishAreas = ((gameObj.fishing as unknown as {
    areas?: {
      allObjects?: Array<{
        id?: string;
        namespace?: string;
        name?: string;
        isSecret?: boolean;
        fishChance?: number;
        junkChance?: number;
        specialChance?: number;
        requiredItem?: { id?: string };
        fish?: Array<{ id?: string }>;
      }>;
    };
  })?.areas?.allObjects ?? [])
    .filter((a) => isBaseNamespace(a.namespace))
    .map((a) => ({
      id: a.id ?? "",
      name: String(a.name ?? a.id ?? ""),
      isSecret: Boolean(a.isSecret),
      fishChance: num(a.fishChance, 0),
      junkChance: num(a.junkChance, 0),
      specialChance: num(a.specialChance, 0),
      fishIds: (a.fish ?? []).map((f) => f?.id).filter((id): id is string => Boolean(id)),
      ...(a.requiredItem?.id ? { requiredItemId: a.requiredItem.id } : {}),
    }));
  const fishSpecTbl = (gameObj.fishing as unknown as { specialItemTables?: Map<unknown, { totalWeight?: number; drops?: Array<{ item?: { id?: string; namespace?: string }; weight?: number }> }> })?.specialItemTables?.get?.(defaultRealm);
  const fishSpecTot = Math.max(1, num(fishSpecTbl?.totalWeight, 6722));
  const fishingSpecialWeights = (fishSpecTbl?.drops ?? [])
    .filter((d) => d?.item?.id && isBaseNamespace(d.item.namespace))
    .map((d) => ({ itemId: d.item!.id!, weight: Math.max(1, num(d.weight, 1)), totalWeight: fishSpecTot }));

  const gemTbl = (gameObj as unknown as { randomGemTable?: { totalWeight?: number; drops?: Array<{ item?: { id?: string; namespace?: string }; weight?: number }> } })?.randomGemTable;
  const gemTot = Math.max(1, num(gemTbl?.totalWeight, 40));
  const miningGemWeights = (gemTbl?.drops ?? [])
    .filter((d) => d?.item?.id && isBaseNamespace(d.item.namespace))
    .map((d) => ({ itemId: d.item!.id!, weight: Math.max(1, num(d.weight, 1)), totalWeight: gemTot }));

  const liveHerbloreTiers = (
    (gameObj.herblore?.constructor as unknown as { tierMasteryLevels?: number[] } | undefined)?.tierMasteryLevels
  );
  const liveSummoningMarkLevels = (
    (gameObj.summoning?.constructor as unknown as { markLevels?: number[] } | undefined)?.markLevels
  );
  const skillCatalog: CompletionSnapshot["skillCatalog"] = {
    fishingAreas: fishAreas,
    fishingSpecialWeights,
    miningGemWeights,
    herbloreTierMasteryLevels:
      Array.isArray(liveHerbloreTiers) && liveHerbloreTiers.length > 0 ? [...liveHerbloreTiers] : [1, 20, 50, 90],
    summoningMarkLevels:
      Array.isArray(liveSummoningMarkLevels) && liveSummoningMarkLevels.length > 0
        ? [...liveSummoningMarkLevels]
        : [...SUMMONING_MARK_LEVELS],
  };

  const agObj = gameObj.agility as unknown as {
    actions?: {
      allObjects?: Array<{
        id?: string;
        namespace?: string;
        name?: string;
        category?: number;
        level?: number;
        baseInterval?: number;
        baseExperience?: number;
        currencyRewards?: Array<{ currency?: { id?: string }; quantity?: number }>;
        skillRequirements?: Array<{ type?: string; skill?: { id?: string }; level?: number }>;
        modifiers?: unknown;
      }>;
    };
    pillars?: { allObjects?: Array<{ id?: string; namespace?: string; name?: string; slot?: { level?: number }; modifiers?: unknown }> };
    getObstacleBuildCosts?: (o: unknown) => unknown;
    getPillarBuildCosts?: (p: unknown) => unknown;
  } | undefined;
  const agilityObstacles: StaticAgilityObstacleTemplate[] = (agObj?.actions?.allObjects ?? [])
    .filter((o) => isBaseNamespace(o.namespace))
    .map((o) => {
      const costs = extractCostsObj(agObj?.getObstacleBuildCosts?.(o));
      const skillReqs = (o.skillRequirements ?? [])
        .filter((r) => (!r.type || r.type === "SkillLevel") && Boolean(r.skill?.id))
        .map((r) => ({ skillId: r.skill!.id!, level: Math.max(1, num(r.level, 1)) }));
      const scReward = num(o.currencyRewards?.find((c) => c.currency?.id === "melvorD:SlayerCoins")?.quantity, 0);
      return {
        obsRef: o,
        fallbackGpCost: costs.gp,
        fallbackScCost: costs.sc,
        fallbackItemCosts: costs.items,
        base: {
          id: o.id ?? "",
          name: String(o.name ?? o.id ?? ""),
          category: num(o.category, 0),
          level: Math.max(1, num(o.level, 1)),
          baseIntervalMs: Math.max(250, num(o.baseInterval, 3000)),
          baseXp: Math.max(0, num(o.baseExperience, 0)),
          gpReward: num(o.currencyRewards?.find((c) => c.currency?.id === "melvorD:GP")?.quantity, 0),
          ...(scReward > 0 ? { scReward } : {}),
          ...(skillReqs.length > 0 ? { skillReqs } : {}),
          modifiers: parseModEffects(o.modifiers),
        },
      };
    });
  const agilityPillars: StaticAgilityPillarTemplate[] = (agObj?.pillars?.allObjects ?? [])
    .filter((p) => isBaseNamespace(p.namespace))
    .map((p) => {
      const costs = extractCostsObj(agObj?.getPillarBuildCosts?.(p));
      return {
        pillarRef: p,
        fallbackGpCost: costs.gp,
        fallbackItemCosts: costs.items,
        base: {
          id: p.id ?? "",
          name: String(p.name ?? p.id ?? ""),
          level: Math.max(1, num(p.slot?.level, 99)),
          modifiers: parseModEffects(p.modifiers),
        },
      };
    });

  const potionCatalog: CompletionSnapshot["potionCatalog"] = (
    (gameObj.herblore as unknown as {
      actions?: {
        allObjects?: Array<{
          id?: string;
          namespace?: string;
          name?: string;
          level?: number;
          itemCosts?: Array<{ item?: { id?: string }; quantity?: number }>;
          potions?: Array<{ id?: string; tier?: number; charges?: number; action?: { id?: string }; stats?: { modifiers?: unknown } }>;
        }>;
      };
    })?.actions?.allObjects ?? []
  )
    .filter((a) => isBaseNamespace(a.namespace))
    .map((a) => ({
      actionId: a.id ?? "",
      name: String(a.name ?? a.id ?? ""),
      targetSkillId: a.potions?.[0]?.action?.id,
      levelReq: Math.max(1, num(a.level, 1)),
      itemCosts: (a.itemCosts ?? [])
        .filter((ic) => ic?.item?.id)
        .map((ic) => ({ itemId: ic.item!.id!, quantity: Math.max(1, num(ic.quantity, 1)) })),
      tiers: (a.potions ?? [])
        .filter((p) => p?.id)
        .map((p, idx) => ({
          itemId: p.id!,
          tier: num(p.tier, idx),
          charges: Math.max(1, num(p.charges, 1)),
          modifiers: parseModEffects(p.stats?.modifiers),
        })),
    }));

  const synergyCatalog: CompletionSnapshot["synergyCatalog"] = (
    (gameObj.summoning as unknown as {
      synergies?: Array<{
        summons?: Array<{ id?: string; namespace?: string; tier?: number; level?: number; skills?: Array<{ id?: string }> }>;
        modifiers?: unknown;
      }>;
    })?.synergies ?? []
  )
    .filter((s) => s.summons?.[0]?.id && s.summons?.[1]?.id && isBaseNamespace(s.summons[0].namespace) && isBaseNamespace(s.summons[1].namespace))
    .map((s) => {
      const a = s.summons![0]!;
      const b = s.summons![1]!;
      const skillIds = [...new Set([...(a.skills ?? []), ...(b.skills ?? [])].map((sk) => sk?.id).filter((id): id is string => Boolean(id)))];
      return {
        key: [a.id!, b.id!].sort().join("|"),
        familiarAId: a.id!,
        familiarBId: b.id!,
        tierA: num(a.tier, 1),
        tierB: num(b.tier, 1),
        levelA: Math.max(1, num(a.level, 1)),
        levelB: Math.max(1, num(b.level, 1)),
        skillIds,
        modifiers: parseModEffects(s.modifiers),
      };
    });

  const shopApi = gameObj.shop as unknown as {
    getPurchaseCosts?: (p: unknown, qty: number) => unknown;
    upgradesPurchased?: Map<unknown, number>;
    purchases?: { allObjects?: Game["shop"]["purchases"]["allObjects"] };
  } | undefined;
  const shopCatalog: CompletionSnapshot["shopCatalog"] = (shopApi?.purchases?.allObjects ?? [])
    .filter((p) => isBaseNamespace(p.namespace))
    .map((p) => {
      const c = (p as unknown as {
        defaultBuyLimit?: number;
        costs?: { currencies?: Array<{ currency?: { id?: string }; cost?: number; initial?: number }>; items?: Array<{ item?: { id?: string }; quantity?: number }> };
        contains?: { items?: Array<{ item?: { id?: string; modifiers?: unknown } }>; pet?: { id?: string }; stats?: { modifiers?: unknown } };
        purchaseRequirements?: Array<{ type?: string; count?: number; level?: number; skill?: { id?: string }; dungeon?: { id?: string } }>;
      });
      let gpCost = 0;
      let scCost = 0;
      let itemCosts: Array<{ itemId: string; quantity: number }> = [];
      if (typeof shopApi?.getPurchaseCosts === "function") {
        try {
          const liveC = extractCostsObj(shopApi.getPurchaseCosts(p, 1));
          gpCost = liveC.gp;
          scCost = liveC.sc;
          itemCosts = liveC.items;
        } catch {
          // Fallback to static costs below.
        }
      }
      if (gpCost === 0 && scCost === 0 && itemCosts.length === 0) {
        const gpEntry = c.costs?.currencies?.find((x) => x.currency?.id === "melvorD:GP");
        const scEntry = c.costs?.currencies?.find((x) => x.currency?.id === "melvorD:SlayerCoins");
        gpCost = num(gpEntry?.cost ?? gpEntry?.initial, 0);
        scCost = num(scEntry?.cost ?? scEntry?.initial, 0);
        itemCosts = (c.costs?.items ?? [])
          .filter((ic) => ic?.item?.id)
          .map((ic) => ({ itemId: ic.item!.id!, quantity: Math.max(1, num(ic.quantity, 1)) }));
      }
      let requiresSkillId: string | undefined;
      let requiresSkillLevel: number | undefined;
      let requiresDungeonId: string | undefined;
      let requiresDungeonCount: number | undefined;
      let requiresTownshipTasks: number | undefined;
      let requiresTownshipBuildings: number | undefined;
      let requiresSlayerTasks: number | undefined;
      for (const r of c.purchaseRequirements ?? []) {
        if (r.type === "SkillLevel" && r.skill?.id) {
          requiresSkillId = r.skill.id;
          requiresSkillLevel = Math.max(requiresSkillLevel ?? 1, num(r.level, 1));
        } else if (r.type === "DungeonCompletion" && r.dungeon?.id) {
          requiresDungeonId = r.dungeon.id;
          requiresDungeonCount = Math.max(requiresDungeonCount ?? 1, num(r.count, 1));
        } else if (r.type === "TownshipTask") {
          requiresTownshipTasks = Math.max(requiresTownshipTasks ?? 0, num(r.count, 0));
        } else if (r.type === "TownshipBuilding") {
          requiresTownshipBuildings = Math.max(requiresTownshipBuildings ?? 0, num(r.count, 0));
        } else if (r.type === "SlayerTask") {
          requiresSlayerTasks = Math.max(requiresSlayerTasks ?? 0, num(r.count, 0));
        }
      }
      const itemMods = (c.contains?.items ?? []).flatMap((x) => parseModEffects(x?.item?.modifiers));
      const timesBought = num(shopApi?.upgradesPurchased?.get?.(p), 0);
      return {
        id: p.id,
        name: String(p.name ?? p.id),
        gpCost,
        scCost,
        itemCosts,
        containsItemIds: (c.contains?.items ?? []).map((x) => x?.item?.id).filter((id): id is string => Boolean(id)),
        ...(c.contains?.pet?.id ? { containsPetId: c.contains.pet.id } : {}),
        modifiers: [...parseModEffects(c.contains?.stats?.modifiers), ...itemMods],
        ...(typeof c.defaultBuyLimit === "number" ? { buyLimit: c.defaultBuyLimit } : {}),
        ...(timesBought > 0 ? { timesBought } : {}),
        ...(requiresSkillId ? { requiresSkillId, requiresSkillLevel } : {}),
        ...(requiresDungeonId ? { requiresDungeonId, requiresDungeonCount } : {}),
        ...(requiresTownshipTasks ? { requiresTownshipTasks } : {}),
        ...(requiresTownshipBuildings ? { requiresTownshipBuildings } : {}),
        ...(requiresSlayerTasks ? { requiresSlayerTasks } : {}),
      };
    });

  const farmObj = gameObj.farming as unknown as {
    plots?: { allObjects?: Array<{ category?: { id?: string }; level?: number }> };
    categories?: { allObjects?: Array<{ id?: string; masteryXPDivider?: number; returnSeeds?: boolean; scaleXPWithQuantity?: boolean; harvestMultiplier?: number }> };
    composts?: { allObjects?: Array<{ id?: string; compostValue?: number; harvestBonus?: number; disableSeedRefund?: boolean }> };
  } | undefined;
  const plotUnlockLevels = { allotment: [] as number[], herb: [] as number[], tree: [] as number[] };
  for (const pl of farmObj?.plots?.allObjects ?? []) {
    const cid = pl.category?.id;
    const lvl = Math.max(1, num(pl.level, 1));
    if (cid === "melvorD:Allotment") plotUnlockLevels.allotment.push(lvl);
    else if (cid === "melvorD:Herb") plotUnlockLevels.herb.push(lvl);
    else if (cid === "melvorD:Tree") plotUnlockLevels.tree.push(lvl);
  }
  const farmCats: NonNullable<CompletionSnapshot["farmingCatalog"]>["categories"] = {};
  for (const cat of farmObj?.categories?.allObjects ?? []) {
    if (!cat?.id) continue;
    farmCats[cat.id] = {
      masteryXPDivider: Math.max(1, num(cat.masteryXPDivider, 3)),
      returnSeeds: Boolean(cat.returnSeeds),
      scaleXPWithQuantity: Boolean(cat.scaleXPWithQuantity),
      harvestMultiplier: Math.max(1, num(cat.harvestMultiplier, 2)),
    };
  }
  const farmingCatalog: CompletionSnapshot["farmingCatalog"] = {
    plotUnlockLevels,
    categories: farmCats,
    composts: (farmObj?.composts?.allObjects ?? [])
      .filter((c) => Boolean(c?.id))
      .map((c) => ({
        id: c.id!,
        compostValue: num(c.compostValue, 0),
        harvestBonus: num(c.harvestBonus, 0),
        disableSeedRefund: Boolean(c.disableSeedRefund),
      })),
  };

  const tsObj = gameObj.township as unknown as {
    buildings?: {
      allObjects?: Array<{
        id?: string;
        namespace?: string;
        tier?: number;
        maxUpgrades?: number;
        biomes?: unknown[];
        provides?: Map<unknown, { population?: number }>;
        costs?: Map<unknown, Array<{ resource?: { id?: string }; quantity?: number }>>;
      }>;
      getObjectByID?: (id: string) => {
        maxUpgrades?: number;
        costs?: Map<unknown, Array<{ resource?: { id?: string }; quantity?: number }>>;
      } | undefined;
    };
    tasks?: {
      tasks?: {
        allObjects?: Array<{
          id?: string;
          namespace?: string;
          goals?: { itemGoals?: Array<{ item?: { id?: string }; quantity?: number }> };
        }>;
      };
    };
  } | undefined;
  const hallDef = tsObj?.buildings?.getObjectByID?.("melvorF:Town_Hall");
  let rawTownHallGpCost = 100_000_000;
  hallDef?.costs?.forEach?.((resList) => {
    for (const r of resList ?? []) {
      if (r?.resource?.id === "melvorF:GP" && typeof r.quantity === "number") {
        rawTownHallGpCost = Math.max(0, r.quantity);
        break;
      }
    }
  });
  const housingBuildings: StaticTownshipData["housingBuildings"] = [];
  for (const b of tsObj?.buildings?.allObjects ?? []) {
    if (!isBaseNamespace(b.namespace) || !b.id) continue;
    let popPerBuilding = 0;
    b.provides?.forEach?.((prov) => {
      if (typeof prov?.population === "number" && prov.population > popPerBuilding) {
        popPerBuilding = prov.population;
      }
    });
    if (popPerBuilding > 0) {
      housingBuildings.push({
        id: b.id,
        tier: Math.max(1, num(b.tier, 1)),
        maxUpgrades: Math.max(1, num(b.maxUpgrades, 1)),
        popPerBuilding,
        biomeCount: Math.max(1, b.biomes?.length ?? 1),
      });
    }
  }
  const townshipTasks: StaticTownshipData["tasks"] = (tsObj?.tasks?.tasks?.allObjects ?? [])
    .filter((t) => isBaseNamespace(t.namespace) && Boolean(t.id))
    .map((t) => {
      const rawGoals = t.goals as {
        itemGoals?: Array<{ item?: { id?: string }; quantity?: number }>;
        allGoals?: Array<{
          monster?: { id?: string };
          skill?: { id?: string };
          quantity?: number;
        }>;
      } | undefined;
      const monsterGoals: Array<{ monsterId: string; quantity: number }> = [];
      const skillXpGoals: Array<{ skillId: string; quantity: number }> = [];
      for (const g of rawGoals?.allGoals ?? []) {
        if (g?.monster?.id) {
          monsterGoals.push({ monsterId: g.monster.id, quantity: Math.max(1, num(g.quantity, 1)) });
        } else if (g?.skill?.id) {
          skillXpGoals.push({ skillId: g.skill.id, quantity: Math.max(1, num(g.quantity, 1)) });
        }
      }
      return {
        id: t.id!,
        taskRef: t,
        itemGoals: (rawGoals?.itemGoals ?? [])
          .filter((g) => Boolean(g?.item?.id))
          .map((g) => ({ itemId: g.item!.id!, quantity: Math.max(1, num(g.quantity, 1)) })),
        ...(monsterGoals.length > 0 ? { monsterGoals } : {}),
        ...(skillXpGoals.length > 0 ? { skillXpGoals } : {}),
      };
    });
  const townshipStatic: StaticTownshipData = {
    townHallMaxUpgrades: Math.max(1, num(hallDef?.maxUpgrades, 8)),
    rawTownHallGpCost,
    housingBuildings,
    tasks: townshipTasks,
  };

  return {
    items,
    monsters,
    dungeons,
    strongholds,
    pets,
    combatCatalog,
    skillCatalog,
    agilityObstacles,
    agilityPillars,
    potionCatalog,
    synergyCatalog,
    shopCatalog,
    farmingCatalog,
    townshipStatic,
  };
}

let lastStaticCatalogCacheHit = false;

export function wasLastStaticCatalogCacheHit(): boolean {
  return lastStaticCatalogCacheHit;
}

export function warmStaticCatalogCache(gameObj: Game): void {
  getStaticBaseCatalog(gameObj);
}

function getStaticBaseCatalog(gameObj: Game): StaticBaseCatalog {
  let cached = STATIC_CATALOG_CACHE.get(gameObj);
  if (cached) {
    lastStaticCatalogCacheHit = true;
    return cached;
  }
  lastStaticCatalogCacheHit = false;
  cached = buildStaticBaseCatalog(gameObj);
  STATIC_CATALOG_CACHE.set(gameObj, cached);
  return cached;
}

function collectAllEquippedSetItemIds(gameObj: Game): {
  anySetEquippedIds: Set<string>;
  activeSetEquippedItems: EquipmentItem[];
} {
  const anySetEquippedIds = new Set<string>();
  const activeSetEquippedItems: EquipmentItem[] = [];
  const player = gameObj.combat?.player;

  for (const eq of player?.equipment?.equippedArray ?? []) {
    if (!eq || eq.isEmpty || !eq.item?.id) continue;
    anySetEquippedIds.add(eq.item.id);
    // Include Passive-slot items (providesStats === false) so their modifiers are subtracted from passiveModifiers;
    // skip secondary slots occupied by a 2H weapon (`occupiedBy !== undefined`) to avoid double subtraction.
    if (eq.occupiedBy === undefined) activeSetEquippedItems.push(eq.item);
  }
  for (const set of player?.equipmentSets ?? []) {
    for (const eq of set?.equipment?.equippedArray ?? []) {
      if (!eq || eq.isEmpty || !eq.item?.id) continue;
      anySetEquippedIds.add(eq.item.id);
    }
  }
  return { anySetEquippedIds, activeSetEquippedItems };
}

function getBaseAgilityCourse(gameObj: Game): {
  builtObstacles?: Map<unknown, { id?: string }>;
  builtPillars?: Map<unknown, { id?: string }>;
} | undefined {
  const ag = gameObj.agility as unknown as {
    courses?: Map<unknown, { builtObstacles?: Map<unknown, { id?: string }>; builtPillars?: Map<unknown, { id?: string }> }>;
    activeCourse?: { builtObstacles?: Map<unknown, { id?: string }>; builtPillars?: Map<unknown, { id?: string }> };
  } | undefined;
  if (!ag) return undefined;
  const byRealm = gameObj.defaultRealm ? safeCall(() => ag.courses?.get?.(gameObj.defaultRealm), undefined) : undefined;
  if (byRealm) return byRealm;
  return safeCall(() => ag.activeCourse, undefined);
}

function buildItemsSnapshot(
  gameObj: Game,
  catalog: StaticBaseCatalog,
  anySetEquippedIds: Set<string>,
  activeSetEquippedItems: readonly EquipmentItem[],
  skills: Record<string, SkillSnapshot>
): { items: Record<string, BaseItemSnapshot>; ownedEquipmentIds: string[] } {
  const items: Record<string, BaseItemSnapshot> = {};
  const ownedEquipmentIds: string[] = [];

  // Dynamic drop-rate overlays computed per snapshot so the static catalog stays pure and never calls
  // active-action getters (such as mining.getRockGemChance, which reads this.activeRock).
  const miningGemBonus = readModifierNumber(gameObj.modifiers, "miningGemChance");
  const offItemPct = readModifierNumber(gameObj.modifiers, "offItemChance");
  const liveMiningGemMult = miningGemChancePct(miningGemBonus, offItemPct);

  const thievObj = gameObj.thieving as unknown as {
    baseAreaUniqueChance?: number;
    areaUniqueChance?: number;
  } | undefined;
  const baseThievAreaPct = Math.max(0.01, num(thievObj?.baseAreaUniqueChance, 0.2));
  const liveThievAreaPct = safeCall(() => num(thievObj?.areaUniqueChance, baseThievAreaPct), baseThievAreaPct);
  const liveThievAreaMult = liveThievAreaPct > 0 ? liveThievAreaPct / baseThievAreaPct : 1;

  let liveFishSpecialMult = 1;
  let liveFishJunkMult = 1;
  const fishObj = (gameObj as unknown as {
    fishing?: {
      areas?: { allObjects?: Array<{ namespace?: string; specialChance?: number; junkChance?: number }> };
      getAreaChances?: (area: unknown) => { special?: number; junk?: number } | undefined;
    };
  }).fishing;
  if (typeof fishObj?.getAreaChances === "function") {
    let baseSpec = 0;
    let liveSpec = 0;
    let baseJunk = 0;
    let liveJunk = 0;
    for (const area of fishObj.areas?.allObjects ?? []) {
      if (!isBaseNamespace(area.namespace)) continue;
      const bsp = num(area.specialChance, 0);
      const bjk = num(area.junkChance, 0);
      const ch = safeCall(() => fishObj.getAreaChances!(area), undefined);
      const lsp = num(ch?.special ?? bsp, 0);
      const ljk = num(ch?.junk ?? bjk, 0);
      if (bsp > baseSpec) baseSpec = bsp;
      if (lsp > liveSpec) liveSpec = lsp;
      if (bjk > baseJunk) baseJunk = bjk;
      if (ljk > liveJunk) liveJunk = ljk;
    }
    if (baseSpec > 0 && liveSpec > 0) liveFishSpecialMult = liveSpec / baseSpec;
    if (baseJunk > 0 && liveJunk > 0) liveFishJunkMult = liveJunk / baseJunk;
  }

  const wcLiveProducts = new Map<string, { prob: number; qty: number }>();
  const wcObj = gameObj.woodcutting as unknown as {
    randomProducts?: Map<{ id?: string; namespace?: string }, { chance?: number; quantity?: number }>;
    getRandomProductInfo?: (item: unknown) => { chance?: number; quantity?: number } | undefined;
  } | undefined;
  if (typeof wcObj?.getRandomProductInfo === "function" && typeof wcObj.randomProducts?.forEach === "function") {
    wcObj.randomProducts.forEach((prod, item) => {
      if (!item?.id || !isBaseNamespace(item.namespace)) return;
      const info = safeCall(() => wcObj.getRandomProductInfo!(item), undefined);
      if (!info) return;
      const chPct = num(info.chance ?? prod?.chance, 0.5);
      const qty = Math.max(1, num(info.quantity ?? prod?.quantity, 1));
      wcLiveProducts.set(item.id, { prob: Math.max(0.0001, Math.min(1, chPct / 100)), qty });
    });
  }

  // Item acquisition also considers static skill sources independently of current methods.
  let modifiedSmithingProducts: Map<string, MasteryActionSnapshot> | undefined;
  for (const act of skills["melvorD:Smithing"]?.masteryActions ?? []) {
    if (act.smithingModifiers && act.productId) (modifiedSmithingProducts ??= new Map()).set(act.productId, act);
  }

  const cookingProbByItem = new Map<string, number>();
  for (const act of skills["melvorD:Cooking"]?.masteryActions ?? []) {
    if (act.successChancePct === undefined) continue;
    const success = act.successChancePct / 100;
    const perfect = act.perfectProductId && act.perfectCookingEnabled !== false ? (act.perfectChancePct ?? 0) / 100 : 0;
    if (act.productId) cookingProbByItem.set(act.productId, success * (1 - perfect));
    if (act.perfectProductId) cookingProbByItem.set(act.perfectProductId, success * perfect);
  }

  for (const tpl of catalog.items) {
    const findCount = num(gameObj.stats?.itemFindCount?.(tpl.itemRef), 0);
    const bankQty = num(gameObj.bank?.getQty?.(tpl.itemRef), 0);
    const equipped =
      anySetEquippedIds.has(tpl.id) ||
      (tpl.hasValidSlots &&
        Boolean(gameObj.combat?.player?.equipment?.checkForItem?.(tpl.itemRef as unknown as EquipmentItem)));

    if ((bankQty > 0 || equipped) && catalog.combatCatalog.equipment[tpl.id]) {
      ownedEquipmentIds.push(tpl.id);
    }

    let sources = tpl.sources;
    // The shipped web catalog predates the split into individual log baskets.
    if (tpl.id === "melvorF:Arrow_Shafts") {
      const action = skills["melvorD:Fletching"]?.masteryActions.find((act) => act.productId === tpl.id);
      const source = sources.find((entry) => entry.kind === "skill" && entry.sourceId === "melvorD:Fletching");
      sources = sources.filter((entry) => entry.kind !== "skill" || entry.sourceId !== "melvorD:Fletching");
      if (source && action) {
        sources = [...sources, ...alternativeRecipes(action).map((recipe) => ({
          ...source, inputs: recipe.inputs, quantity: recipe.productQty,
        }))];
      }
    }
    const smithing = modifiedSmithingProducts?.get(tpl.id);
    if (smithing) {
      sources = smithing.smithingModifiers?.pricedCape
        ? sources.map((source) => source.kind === "skill" && source.sourceId === "melvorD:Smithing"
          ? { ...source, inputs: smithing.inputs } : source)
        : sources.filter((source) => source.kind !== "skill" || source.sourceId !== "melvorD:Smithing");
    }
    const hasDynamicSource =
      sources.length > 0 &&
      sources.some(
        (s) =>
          s.sourceName === "Mining: Gem drop" ||
          s.sourceName === "Fishing: Special Table" ||
          s.sourceName === "Fishing: Junk Table" ||
          s.sourceName === "Woodcutting: Random product" ||
          s.sourceName.startsWith("Thieving Area (") ||
          s.sourceId === "melvorD:Cooking"
      );
    if (hasDynamicSource) {
      sources = sources.map((s) => {
        if (s.sourceName === "Mining: Gem drop") {
          return { ...s, probability: s.probability * liveMiningGemMult };
        }
        if (s.sourceName.startsWith("Thieving Area (")) {
          return { ...s, probability: Math.max(1e-6, Math.min(1, s.probability * liveThievAreaMult)) };
        }
        if (s.sourceName === "Fishing: Special Table") {
          return { ...s, probability: Math.max(1e-6, Math.min(1, s.probability * liveFishSpecialMult)) };
        }
        if (s.sourceName === "Fishing: Junk Table") {
          return { ...s, probability: Math.max(1e-6, Math.min(1, s.probability * liveFishJunkMult)) };
        }
        if (s.sourceName === "Woodcutting: Random product") {
          const liveWc = wcLiveProducts.get(tpl.id);
          return liveWc ? { ...s, probability: liveWc.prob, quantity: liveWc.qty } : s;
        }
        if (s.sourceId === "melvorD:Cooking") {
          return { ...s, probability: cookingProbByItem.get(tpl.id) ?? 0 };
        }
        return s;
      });
    }

    items[tpl.id] = {
      id: tpl.id,
      name: tpl.name,
      discovered: findCount > 0,
      bankQty,
      equipped,
      ...(anySetEquippedIds.has(tpl.id) && !activeSetEquippedItems.some((item) => item.id === tpl.id)
        ? { inactiveSetOnly: true }
        : {}),
      sellsForGp: tpl.sellsForGp,
      type: tpl.type,
      category: tpl.category,
      sources,
      ...(tpl.modifiers.length > 0 ? { modifiers: tpl.modifiers } : {}),
    };
  }
  return { items, ownedEquipmentIds };
}

function computePassiveCombatModifiers(
  gameObj: Game,
  activeSetItems: readonly EquipmentItem[]
): PassiveCombatModifiers {
  const gm = gameObj.modifiers as unknown as Record<string, unknown> | undefined;
  const gVal = (key: string, query?: unknown): number => {
    try {
      const fn = (gm as { getValue?: (id: string, q: unknown) => number } | undefined)?.getValue;
      if (typeof fn === "function" && query !== undefined) return num(fn.call(gm, key, query), 0);
    } catch {
      // Fallback to direct property lookup below.
    }
    const shortKey = key.replace(/^melvor[DF]:/, "");
    return num(gm?.[shortKey] ?? gm?.[key], 0);
  };
  const eqSub: Record<string, number> = {};
  const addSubMods = (rawMods: readonly RawModEntry[] | undefined, mult = 1, retain?: string): void => {
    for (const [k, v] of Object.entries(readRawModMap(rawMods))) {
      if (k !== retain) eqSub[k] = (eqSub[k] ?? 0) + v * mult;
    }
  };
  // Subtract equipped items (including Passive slot), active prayers, active combat potion,
  // active summoning synergy, active aurora spell, and currently active Slayer area debuffs.
  const liveConditions = gameObj.combat?.activeConditionalModifiers;
  const subtractLiveConditions = (conditions: readonly ConditionalModifier[] | undefined): void => {
    if (!liveConditions || !conditions) return;
    // The manager keys by condition identity, including inactive entries and non-gear sources.
    for (const condition of conditions) {
      const active = liveConditions.get(condition);
      if (active?.isActive) addSubMods(condition.modifiers, active.mult);
    }
  };
  const styleNow = gameObj.combat?.player?.attackType;
  for (const item of activeSetItems) {
    // The loadout does not re-equip the active familiars or reapply their lifesteal.
    addSubMods(item.modifiers, 1, item.id === "melvorF:Summoning_Familiar_Wolf" ? "melvorD:lifesteal" : undefined);
    if (liveConditions) {
      subtractLiveConditions(item.conditionalModifiers);
      continue;
    }
    // The save adapter reconstructs Normal damage and player style, but not HP or target conditions.
    const bonus = CONDITIONAL_GEAR[item.id];
    if (bonus && bonus.maxHitPct === undefined && (!bonus.style || bonus.style === styleNow)) {
      eqSub["melvorD:flatAttackInterval"] = (eqSub["melvorD:flatAttackInterval"] ?? 0) + (bonus.flatAttackIntervalMs ?? 0);
      eqSub["melvorD:lifesteal"] = (eqSub["melvorD:lifesteal"] ?? 0) + (bonus.lifestealPct ?? 0);
      eqSub["melvorD:flatResistance"] = (eqSub["melvorD:flatResistance"] ?? 0) + (bonus.damageReductionPct ?? 0);
      eqSub["melvorD:bleedLifesteal"] = (eqSub["melvorD:bleedLifesteal"] ?? 0) + (BLEED_GEAR[item.id]?.lifestealPct ?? 0);
    }
  }
  const playerRaw = gameObj.combat?.player as unknown as {
    activePrayers?: Iterable<{ stats?: { modifiers?: RawModEntry[] } }>;
    activeSummoningSynergy?: { modifiers?: RawModEntry[] };
    spellSelection?: { aurora?: { stats?: { modifiers?: RawModEntry[] } } };
  } | undefined;
  if (playerRaw?.activePrayers) {
    for (const pr of playerRaw.activePrayers) addSubMods(pr?.stats?.modifiers);
  }
  if (playerRaw?.activeSummoningSynergy?.modifiers) {
    // Keep the selected Wolf + Unicorn bonus, just as for Wolf's direct lifesteal above.
    addSubMods(playerRaw.activeSummoningSynergy.modifiers, 1, "melvorD:bleedLifesteal");
  }
  if (playerRaw?.spellSelection?.aurora?.stats?.modifiers) {
    addSubMods(playerRaw.spellSelection.aurora.stats.modifiers);
  }
  for (const syn of gameObj.combat?.player?.activeItemSynergies ?? []) {
    addSubMods(syn.playerModifiers);
    subtractLiveConditions(syn.conditionalModifiers);
  }
  const activeCombatPotion = (gameObj.potions as unknown as {
    activePotions?: Map<{ id?: string }, { item?: { stats?: { modifiers?: RawModEntry[] } } }>;
  } | undefined)?.activePotions;
  activeCombatPotion?.forEach?.((ap, action) => {
    if (action?.id === "melvorD:Combat") addSubMods(ap?.item?.stats?.modifiers);
  });
  const selectedArea = (gameObj.combat as unknown as {
    selectedArea?: { areaEffect?: { target?: string; magnitude?: number; modifiers?: RawModEntry[] } };
  } | undefined)?.selectedArea;
  if (selectedArea?.areaEffect?.target === "Player" && selectedArea.areaEffect.modifiers) {
    const mag = num(selectedArea.areaEffect.magnitude, 0);
    const areaMd = readRawModMap(selectedArea.areaEffect.modifiers);
    for (const [k, v] of Object.entries(areaMd)) {
      const scaled = Math.abs(v) === 1 && mag > 0 ? v * mag : v;
      eqSub[k] = (eqSub[k] ?? 0) + scaled;
    }
  }

  const sub = (fullId: string, propName: string): number =>
    readModifierNumber(gameObj.modifiers, propName) - (eqSub[fullId] ?? 0);

  // Melvor v1.3 flat DR modifier is `melvorD:flatResistance` (equipment `resistance` stats are NOT in `game.modifiers`).
  const normalDamageQuery = (gameObj.normalDamage as unknown as { modQuery?: unknown } | undefined)?.modQuery;
  const liveFlatRes = normalDamageQuery
    ? gVal("melvorD:flatResistance", normalDamageQuery)
    : readModifierNumber(gameObj.modifiers, "flatResistance") || readModifierNumber(gameObj.modifiers, "resistance");

  const scQuery = (gameObj.slayerCoins as unknown as { modQuery?: unknown } | undefined)?.modQuery;
  const slayerAreaCategory = (gameObj.slayerAreas?.allObjects?.[0] as unknown as { category?: { modQuery?: unknown }; modQuery?: unknown } | undefined);
  const slayerAreaQuery = slayerAreaCategory?.modQuery ?? slayerAreaCategory?.category?.modQuery;
  const rawSlayerAreaDmg = slayerAreaQuery
    ? gVal("melvorD:damageDealtToMonstersInArea", slayerAreaQuery)
    : readModifierNumber(gameObj.modifiers, "damageDealtToMonstersInArea");

  const scResistanceQuery = scQuery
    ? normalResistanceQuery(gameObj, gameObj.slayerCoins, scQuery as object)
    : undefined;

  return {
    ...(scQuery
      ? {
          slayerCoinGainPct: gVal("melvorD:currencyGain", scQuery),
          slayerCoinLifestealPct: gVal("melvorD:currencyGainFromLifesteal", scQuery),
          slayerCoinMagicTaskDamagePct: gVal("melvorD:currencyGainPerMagicDamageDealtOnSlayerTask", scQuery),
          slayerCoinPerTaskHitPerResistance: gVal("melvorD:flatCurrencyGainOnHitOnSlayerTask", scResistanceQuery),
        }
      : {}),
    accuracyPct: sub("melvorD:accuracyRating", "accuracyRating"),
    meleeAccuracyPct: sub("melvorD:meleeAccuracyRating", "meleeAccuracyRating"),
    rangedAccuracyPct: sub("melvorD:rangedAccuracyRating", "rangedAccuracyRating"),
    magicAccuracyPct: sub("melvorD:magicAccuracyRating", "magicAccuracyRating"),
    damageDealtPct:
      sub("melvorD:damageDealtToAllMonsters", "damageDealtToAllMonsters") +
      sub("melvorD:maxHit", "maxHit") +
      sub("melvorD:damageDealt", "damageDealt"),
    meleeMaxHitPct: sub("melvorD:meleeMaxHit", "meleeMaxHit"),
    rangedMaxHitPct: sub("melvorD:rangedMaxHit", "rangedMaxHit"),
    magicMaxHitPct: sub("melvorD:magicMaxHit", "magicMaxHit"),
    attackIntervalPct: sub("melvorD:attackInterval", "attackInterval"),
    flatAttackIntervalMs: sub("melvorD:flatAttackInterval", "flatAttackInterval"),
    damageReductionPct: Math.max(0, liveFlatRes - (eqSub["melvorD:flatResistance"] ?? 0)),
    evasionPct: sub("melvorD:evasion", "evasion"),
    meleeEvasionPct: sub("melvorD:meleeEvasion", "meleeEvasion"),
    rangedEvasionPct: sub("melvorD:rangedEvasion", "rangedEvasion"),
    magicEvasionPct: sub("melvorD:magicEvasion", "magicEvasion"),
    minHitFromMaxPct: sub("melvorD:minHitBasedOnMaxHit", "minHitBasedOnMaxHit"),
    flatMinHit: sub("melvorD:flatMinHit", "flatMinHit"),
    lifestealPct: sub("melvorD:lifesteal", "lifesteal"),
    bleedLifestealPct: sub("melvorD:bleedLifesteal", "bleedLifesteal"),
    runePreservationPct: sub("melvorD:runePreservationChance", "runePreservationChance"),
    ammoPreservationPct: sub("melvorD:ammoPreservationChance", "ammoPreservationChance"),
    prayerPointPreservationPct: sub("melvorD:prayerPointPreservationChance", "prayerPointPreservationChance"),
    slayerAreaDamagePct: rawSlayerAreaDmg - (eqSub["melvorD:damageDealtToMonstersInArea"] ?? 0),
    slayerTaskCurrencyPct: scQuery
      ? gVal("melvorD:currencyGainFromSlayerTasks", scQuery)
      : readModifierNumber(gameObj.modifiers, "currencyGainFromSlayerTasks"),
    flatSlayerTaskCurrencyMelee: scQuery
      ? gVal("melvorD:flatCurrencyGainFromMeleeSlayerTasksBasedOnCombatLevel", scQuery)
      : readModifierNumber(gameObj.modifiers, "flatCurrencyGainFromMeleeSlayerTasksBasedOnCombatLevel"),
    flatSlayerTaskCurrencyRanged: scQuery
      ? gVal("melvorD:flatCurrencyGainFromRangedSlayerTasksBasedOnCombatLevel", scQuery)
      : readModifierNumber(gameObj.modifiers, "flatCurrencyGainFromRangedSlayerTasksBasedOnCombatLevel"),
    flatSlayerTaskCurrencyMagic: scQuery
      ? gVal("melvorD:flatCurrencyGainFromMagicSlayerTasksBasedOnCombatLevel", scQuery)
      : readModifierNumber(gameObj.modifiers, "flatCurrencyGainFromMagicSlayerTasksBasedOnCombatLevel"),
    slayerAreaNegation: sub("melvorD:flatSlayerAreaEffectNegation", "flatSlayerAreaEffectNegation"),
    hasSlayerBypass: sub("melvorD:bypassSlayerItems", "bypassSlayerItems") > 0,
    damageDealtToBossesPct: sub("melvorD:damageDealtToBosses", "damageDealtToBosses"),
    flatMaxHitpoints: sub("melvorD:flatMaxHitpoints", "flatMaxHitpoints"),
    maxHitpointsPct: normalDamageQuery
      ? gVal("melvorD:maxHitpoints", normalDamageQuery) - (eqSub["melvorD:maxHitpoints"] ?? 0)
      : sub("melvorD:maxHitpoints", "maxHitpoints"),
    foodHealingValuePct: sub("melvorD:foodHealingValue", "foodHealingValue"),
    autoEatHPLimitPct: sub("melvorD:autoEatHPLimit", "autoEatHPLimit"),
    flatReflectDamage: sub("melvorD:flatReflectDamage", "flatReflectDamage"),
    reflectDamagePct: sub("melvorD:reflectDamage", "reflectDamage"),
  };
}

function buildMonstersAndDungeons(
  gameObj: Game,
  catalog: StaticBaseCatalog
): {
  monsters: Record<string, MonsterSnapshot>;
  dungeons: Record<string, DungeonSnapshot>;
} {
  const monsters: Record<string, MonsterSnapshot> = {};
  const dungeons: Record<string, DungeonSnapshot> = {};

  for (const tpl of catalog.dungeons) {
    dungeons[tpl.base.id] = {
      ...tpl.base,
      completions: num(gameObj.combat?.getDungeonCompleteCount?.(tpl.dungeonRef), 0),
    };
  }

  for (const tpl of catalog.monsters) {
    monsters[tpl.base.id] = {
      ...tpl.base,
      killCount: num(gameObj.stats?.monsterKillCount?.(tpl.monsterRef), 0),
    };
  }

  return { monsters, dungeons };
}

function buildPetsSnapshot(
  gameObj: Game,
  catalog: StaticBaseCatalog
): Record<string, PetSnapshot> {
  const result: Record<string, PetSnapshot> = {};
  for (const tpl of catalog.pets) {
    result[tpl.base.id] = {
      ...tpl.base,
      unlocked: Boolean(gameObj.petManager?.isPetUnlocked?.(tpl.petRef)),
    };
  }
  return result;
}

/**
 * Captures a read-only `CompletionSnapshot` from live `game` state for Base Game completion estimation.
 */
export function captureCompletionSnapshot(
  gameObj: Game,
  catalogOverride?: StaticBaseCatalog
): CompletionSnapshot {
  const gmId = String(gameObj.currentGamemode?.id ?? "melvorD:Standard");
  const gmName = String(gameObj.currentGamemode?.name ?? "Standard");
  const isHardcore = Boolean(gameObj.currentGamemode?.isPermaDeath);
  const isSupportedMode = SUPPORTED_GAMEMODES.has(gmId);
  const unsupportedReason = isSupportedMode
    ? undefined
    : `${gmName} mode uses special progression rules (estimates currently reflect Standard/Hardcore mechanics).`;

  const hasExpansionsActive = ["melvorTotH", "melvorAoD", "melvorItA"].some((ns) =>
    Boolean(gameObj.registeredNamespaces?.hasNamespace?.(ns))
  );

  const catalog = catalogOverride ?? getStaticBaseCatalog(gameObj);
  const { anySetEquippedIds, activeSetEquippedItems } = collectAllEquippedSetItemIds(gameObj);
  const skills = buildSkillsSnapshot(gameObj);
  const { items, ownedEquipmentIds } = buildItemsSnapshot(gameObj, catalog, anySetEquippedIds, activeSetEquippedItems, skills);
  const { monsters, dungeons } = buildMonstersAndDungeons(gameObj, catalog);
  const pets = buildPetsSnapshot(gameObj, catalog);
  const passiveModifiers = computePassiveCombatModifiers(gameObj, activeSetEquippedItems);
  const dragonId = "melvorF:Summoning_Familiar_Dragon";
  const dragonBurnChancePct = activeSetEquippedItems.some((item) => item.id === dragonId)
    ? DOT_GEAR[dragonId]?.burnPerAttack
    : undefined;

  const player = gameObj.combat?.player;
  const pStats = player?.stats;
  const liveNumberMultiplier = readLiveNumberMultiplier();
  const maxHp = Math.max(liveNumberMultiplier, num(pStats?.maxHitpoints, 100));
  const autoEatThresholdPct = readModifierNumber(gameObj.modifiers, "autoEatThreshold");
  const autoEatEfficiencyPct = readModifierNumber(gameObj.modifiers, "autoEatEfficiency");
  const autoEatHPLimitPct = readModifierNumber(gameObj.modifiers, "autoEatHPLimit");
  const rawFoodSlots = (player as unknown as { food?: { slots?: unknown } } | undefined)?.food?.slots;
  const equippedFood: Array<{ itemId: string; quantity: number }> = [];
  if (Array.isArray(rawFoodSlots)) {
    for (const slot of rawFoodSlots) {
      const rec = slot as { item?: { id?: unknown }; itemId?: unknown; quantity?: unknown } | undefined;
      const itemId = typeof rec?.item?.id === "string"
        ? rec.item.id
        : typeof rec?.itemId === "string"
          ? rec.itemId
          : undefined;
      const quantity = num(rec?.quantity, 0);
      if (itemId && itemId !== "melvorD:Empty_Food" && quantity > 0) {
        equippedFood.push({ itemId, quantity });
      }
    }
  }
  const drPct = typeof pStats?.getResistance === "function" && gameObj.normalDamage
    ? safeCall(() => num(pStats.getResistance!(gameObj.normalDamage), 0), 0)
    : 0;

  const shopPurchasedIds: string[] = [];
  gameObj.shop?.upgradesPurchased?.forEach?.((count, purchase) => {
    if (count > 0 && purchase?.id) shopPurchasedIds.push(purchase.id);
  });

  const agilityBuiltObstacleIds: string[] = [];
  const builtSlots: Record<string, number> = {};
  let agilityBuiltPillarId: string | undefined;
  const course = getBaseAgilityCourse(gameObj);
  course?.builtObstacles?.forEach?.((obs, slot) => {
    if (!obs?.id) return;
    agilityBuiltObstacleIds.push(obs.id);
    if (typeof slot === "number") builtSlots[obs.id] = slot;
  });
  course?.builtPillars?.forEach?.((pillar) => {
    if (pillar?.id) agilityBuiltPillarId = pillar.id;
  });

  const astrologyPurchasedLevels: Record<string, number> = {};
  const astrologyConstellations: AstrologyConstellationSnapshot[] = [];
  const astSkill = gameObj.astrology as unknown as {
    actionMastery?: Map<unknown, { level?: number }>;
    getRandomItemChance?: (item: unknown) => number;
    getRandomItemQuantity?: (item: unknown, action: unknown) => number;
    getItemModifierQuery?: (item: unknown) => unknown;
    getDoublingChance?: (action: unknown) => number;
    actions?: {
      allObjects?: Array<{
        id: string;
        name?: string;
        level?: number;
        namespace?: string;
        skills?: Array<{ id?: string }>;
        standardModifiers?: Array<{
          timesBought?: number;
          maxCount?: number;
          costs?: Array<{ quantity?: number }>;
          unlockRequirements?: Array<{ level?: number }>;
          stats?: {
            describePlain?: () => string;
            modifiers?: Array<{ modifier?: { id?: string }; value?: number; skill?: { id?: string }; currency?: { id?: string }; category?: { id?: string }; action?: { id?: string }; item?: { id?: string } }>;
          };
        }>;
        uniqueModifiers?: Array<{
          timesBought?: number;
          maxCount?: number;
          costs?: Array<{ quantity?: number }>;
          unlockRequirements?: Array<{ level?: number }>;
          stats?: {
            describePlain?: () => string;
            modifiers?: Array<{ modifier?: { id?: string }; value?: number; skill?: { id?: string }; currency?: { id?: string }; category?: { id?: string }; action?: { id?: string }; item?: { id?: string } }>;
          };
        }>;
      }>;
    };
  } | undefined;
  let refConstellation: unknown;
  for (const constellation of astSkill?.actions?.allObjects ?? []) {
    if (!isBaseNamespace(constellation.namespace)) continue;
    if (!refConstellation) refConstellation = constellation;
    let totalBought = 0;
    const slots: AstrologyModSlotSnapshot[] = [];
    const readSlots = (
      list: NonNullable<typeof constellation.standardModifiers>,
      kind: "standard" | "unique"
    ): void => {
      list.forEach((mod, index) => {
        const bought = num(mod.timesBought, 0);
        totalBought += bought;
        const reqs = (mod.unlockRequirements ?? []).map((r) => num(r.level, 1));
        const rawDesc = safeCall(() => mod.stats?.describePlain?.(), undefined);
        const description =
          typeof rawDesc === "string" && rawDesc.trim().length > 0 ? rawDesc.trim() : undefined;
        slots.push({
          kind,
          index,
          bought,
          maxCount: Math.max(bought, num(mod.maxCount, kind === "standard" ? 8 : 5)),
          unlockMasteryLevel: reqs.length > 0 ? Math.max(...reqs) : 1,
          costs: (mod.costs ?? []).map((c) => Math.max(0, num(c.quantity, 0))),
          ...(description ? { description } : {}),
          effects: (mod.stats?.modifiers ?? [])
            .filter((mv) => typeof mv.modifier?.id === "string")
            .map((mv) => ({
              modifierId: mv.modifier!.id!,
              valuePerRank: num(mv.value, 0),
              skillId: mv.skill?.id,
              currencyId: mv.currency?.id,
              categoryId: mv.category?.id,
              actionId: mv.action?.id,
              itemId: mv.item?.id,
            })),
        });
      });
    };
    readSlots(constellation.standardModifiers ?? [], "standard");
    readSlots(constellation.uniqueModifiers ?? [], "unique");
    astrologyPurchasedLevels[constellation.id] = totalBought;
    astrologyConstellations.push({
      id: constellation.id,
      name: String(constellation.name ?? constellation.id),
      levelReq: Math.max(1, num(constellation.level, 1)),
      masteryLevel: Math.max(1, num(astSkill?.actionMastery?.get?.(constellation)?.level, 1)),
      skillIds: (constellation.skills ?? [])
        .map((sk) => sk?.id)
        .filter((id): id is string => typeof id === "string"),
      slots,
    });
  }

  let stardustPerAction = 0.05;
  let goldenStardustPerAction = 0.005;
  const gmForAstro = gameObj.modifiers as unknown as { getValue?: (id: string, q: unknown) => number } | undefined;
  const expectedAstrologyQty = (item: unknown): number => {
    // Live Melvor `astrology.getRandomItemQuantity` rolls `rollPercentage(doublingChance)` randomly;
    // compute the deterministic expected quantity whenever `getItemModifierQuery` is available.
    const itemQuery =
      typeof astSkill?.getItemModifierQuery === "function"
        ? safeCall(() => astSkill.getItemModifierQuery!(item), undefined)
        : undefined;
    if (itemQuery !== undefined) {
      const flatExtra =
        typeof gmForAstro?.getValue === "function"
          ? Math.max(0, safeCall(() => num(gmForAstro.getValue!("melvorD:flatBaseRandomProductQuantity", itemQuery), 0), 0))
          : 0;
      const doublingPct =
        refConstellation && typeof astSkill?.getDoublingChance === "function"
          ? Math.max(0, Math.min(100, safeCall(() => num(astSkill.getDoublingChance!(refConstellation), 0), 0)))
          : Math.max(0, Math.min(100, skills["melvorD:Astrology"]?.doublingPct ?? 0));
      return Math.max(1, (1 + flatExtra) * (1 + doublingPct / 100));
    }
    if (refConstellation && typeof astSkill?.getRandomItemQuantity === "function") {
      return Math.max(1, safeCall(() => num(astSkill.getRandomItemQuantity!(item, refConstellation), 1), 1));
    }
    return 1;
  };
  if (typeof astSkill?.getRandomItemChance === "function") {
    const stdItem = gameObj.items.getObjectByID("melvorF:Stardust");
    const goldItem = gameObj.items.getObjectByID("melvorF:Golden_Stardust");
    if (stdItem) {
      const ch = Math.max(0, safeCall(() => num(astSkill.getRandomItemChance!(stdItem), 0), 0));
      stardustPerAction = (ch / 100) * expectedAstrologyQty(stdItem);
    }
    if (goldItem) {
      const ch = Math.max(0, safeCall(() => num(astSkill.getRandomItemChance!(goldItem), 0), 0));
      goldenStardustPerAction = (ch / 100) * expectedAstrologyQty(goldItem);
    }
  }

  const summoningMarkCounts: Record<string, number> = {};
  const summoningMarks: SummoningMarkDetail[] = [];
  for (const mark of gameObj.summoning?.actions?.allObjects ?? []) {
    if (!isBaseNamespace(mark.namespace)) continue;
    const rawMark = mark as unknown as {
      id: string;
      tier?: number;
      level?: number;
      skills?: Array<{ id?: string }>;
      product?: Game["items"]["allObjects"][number];
    };
    const count = num(gameObj.summoning?.getMarkCount?.(mark), 0);
    summoningMarkCounts[mark.id] = count;
    const tabletDiscovered = Boolean(rawMark.product && num(gameObj.stats?.itemFindCount?.(rawMark.product), 0) > 0);
    summoningMarks.push({
      id: mark.id,
      tier: Math.max(0, num(rawMark.tier, 1)),
      count,
      skillIds: (rawMark.skills ?? []).map((s) => s?.id).filter((id): id is string => Boolean(id)),
      levelReq: Math.max(1, num(rawMark.level, 1)),
      tabletDiscovered,
    });
  }

  const unlockedSummoningSynergies: string[] = [];
  const synList = (gameObj.summoning as unknown as {
    synergies?: Array<{ summons?: Array<{ id?: string; namespace?: string }> }>;
    isSynergyUnlocked?: (s: unknown) => boolean;
  } | undefined)?.synergies ?? [];
  for (const syn of synList) {
    const s1 = syn.summons?.[0];
    const s2 = syn.summons?.[1];
    if (!s1?.id || !s2?.id) continue;
    if (!isBaseNamespace(s1.namespace) || !isBaseNamespace(s2.namespace)) continue;
    if (gameObj.summoning?.isSynergyUnlocked?.(syn as never)) {
      unlockedSummoningSynergies.push([s1.id, s2.id].sort().join("|"));
    }
  }

  const activePotions: Record<string, { itemId: string; charges: number }> = {};
  (gameObj.potions as unknown as {
    activePotions?: Map<{ id?: string }, { item?: { id?: string }; charges?: number }>;
  } | undefined)?.activePotions?.forEach?.((ap, action) => {
    if (action?.id && ap?.item?.id) {
      activePotions[action.id] = {
        itemId: ap.item.id,
        charges: Math.max(0, num(ap.charges, 0)),
      };
    }
  });

  let activeSummoningSynergyKey: string | undefined;
  try {
    const pObj = gameObj.combat?.player as unknown as {
      activeSummoningSynergy?: { summons?: Array<{ id?: string }> };
      getCurrentSynergy?: () => { summons?: Array<{ id?: string }> } | undefined;
    } | undefined;
    const syn = pObj?.activeSummoningSynergy ?? pObj?.getCurrentSynergy?.();
    const a = syn?.summons?.[0]?.id;
    const b = syn?.summons?.[1]?.id;
    if (a && b) activeSummoningSynergyKey = [a, b].sort().join("|");
  } catch {
    activeSummoningSynergyKey = undefined;
  }

  const cookingGlove = activeSetEquippedItems.find((item) => item.id === "melvorD:Cooking_Gloves");
  const chargeRegistry = (gameObj as unknown as {
    itemCharges?: { getCharges?: (item: EquipmentItem) => number };
  }).itemCharges;
  const cookingGloveCharges = cookingGlove && chargeRegistry?.getCharges
    ? Math.max(0, num(safeCall(() => chargeRegistry.getCharges!(cookingGlove), 0), 0))
    : undefined;
  const activeCookingTablets: Record<string, number> = {};
  if (activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig") {
    for (const equipped of player?.equipment?.equippedArray ?? []) {
      const item = equipped.item;
      if (equipped.occupiedBy === undefined && item &&
        (item.id === "melvorF:Summoning_Familiar_Pig" || item.id === "melvorF:Summoning_Familiar_Mole")) {
        const quantity = "quantity" in equipped ? equipped.quantity : 0;
        activeCookingTablets[item.id] = Math.max(0, num(quantity, 0));
      }
    }
  }

  const fishingSecretAreaUnlocked = Boolean(
    (gameObj.fishing as unknown as { secretAreaUnlocked?: boolean } | undefined)?.secretAreaUnlocked
  );

  const tsRaw = gameObj.township as unknown as {
    currentPopulation?: number;
    currentEducation?: number;
    currentHappiness?: number;
    taxRate?: number;
    baseXPRate?: number;
    /** Probability of a Township pet per 3,600 s passive tick (`1 / (oneDayInTicks * 5)`). */
    chanceForPet?: number;
    savedClock?: CompletionSnapshot["townshipSavedClock"];
    totalBuildings?: number;
    townData?: { population?: number; health?: number };
    getGPGainRate?: () => number;
    countNumberOfBuildings?: (b: unknown) => number;
    buildings?: {
      allObjects?: Array<{ namespace?: string }>;
      getObjectByID?: (id: string) => unknown;
    };
    tasks?: {
      tasksCompleted?: number;
      getTasksCompletedInRealm?: (realm: unknown) => number;
    };
  } | undefined;
  const tsTasksCompleted =
    typeof tsRaw?.tasks?.getTasksCompletedInRealm === "function" && gameObj.defaultRealm
      ? safeCall(() => num(tsRaw.tasks!.getTasksCompletedInRealm!(gameObj.defaultRealm), 0), num(tsRaw?.tasks?.tasksCompleted, 0))
      : num(tsRaw?.tasks?.tasksCompleted, 0);
  let tsBuildingCount = 0;
  if (typeof tsRaw?.countNumberOfBuildings === "function" && Array.isArray(tsRaw.buildings?.allObjects)) {
    for (const b of tsRaw.buildings.allObjects) {
      if (!isBaseNamespace(b.namespace)) continue;
      tsBuildingCount += Math.max(0, safeCall(() => num(tsRaw.countNumberOfBuildings!(b), 0), 0));
    }
  } else {
    tsBuildingCount = num(tsRaw?.totalBuildings, 0);
  }
  const townshipPopulation = safeCall(
    () =>
      typeof tsRaw?.currentPopulation === "number"
        ? Math.max(0, num(tsRaw.currentPopulation, 0))
        : typeof tsRaw?.townData?.population === "number"
          ? Math.max(0, num(tsRaw.townData.population, 0))
          : undefined,
    undefined
  );
  const townshipGpPerHour =
    typeof tsRaw?.getGPGainRate === "function"
      ? safeCall(() => Math.max(0, num(tsRaw.getGPGainRate!(), 0)), undefined)
      : undefined;
  const cats = tsRaw?.buildings?.getObjectByID?.("melvorF:Malcs_Cats");
  const townshipMalcsCats = cats && typeof tsRaw?.countNumberOfBuildings === "function"
    ? safeCall(() => tsRaw.countNumberOfBuildings!(cats), undefined)
    : undefined;
  const hallBuilding = tsRaw?.buildings?.getObjectByID?.("melvorF:Town_Hall");
  const townHallCount =
    hallBuilding && typeof tsRaw?.countNumberOfBuildings === "function"
      ? safeCall(() => Math.max(0, num(tsRaw.countNumberOfBuildings!(hallBuilding), 0)), undefined)
      : undefined;
  let farmingPlotCount = 0;
  const farmingPlotsByCategory = { allotment: 0, herb: 0, tree: 0 };
  const farmingEmptyPlotsByCategory = { allotment: 0, herb: 0, tree: 0 };
  const farmingSavedPlots: NonNullable<CompletionSnapshot["farmingSavedPlots"]> = [];
  const farmingPlots = gameObj.farming?.plots?.allObjects;
  for (const p of farmingPlots ?? []) {
    const rawPlot = p as unknown as {
      id?: string; state?: number; category?: { id?: string };
      savedPlot?: Omit<NonNullable<CompletionSnapshot["farmingSavedPlots"]>[number], "id" | "state">;
    };
    if (rawPlot.state === undefined || rawPlot.state === 0) continue;
    if (rawPlot.id && rawPlot.savedPlot && (rawPlot.state >= 2 || rawPlot.id === "melvorD:AllotmentPlot1")) {
      farmingSavedPlots.push({ id: rawPlot.id, state: rawPlot.state, ...rawPlot.savedPlot });
    }
    farmingPlotCount += 1;
    const catId = rawPlot.category?.id;
    const key = catId === "melvorD:Allotment" ? "allotment" :
      catId === "melvorD:Herb" ? "herb" : catId === "melvorD:Tree" ? "tree" : undefined;
    if (key) {
      farmingPlotsByCategory[key] += 1;
      if (rawPlot.state === 1) farmingEmptyPlotsByCategory[key] += 1;
    }
  }

  const comp = gameObj.completion;
  const skillLevelsCurrent = num(comp?.skillLevelProgress?.currentCount?.getCompValue?.("melvorBaseGame"), 0);
  const skillLevelsMax = Math.max(1, num(comp?.skillLevelProgress?.maximumCount?.getCompValue?.("melvorBaseGame"), 2376));
  const masteryCurrent = num(comp?.masteryProgress?.currentCount?.getCompValue?.("melvorBaseGame"), 0);
  const masteryMax = Math.max(1, num(comp?.masteryProgress?.maximumCount?.getCompValue?.("melvorBaseGame"), 54_945));
  const itemsCurrent = num(comp?.itemProgress?.currentCount?.getCompValue?.("melvorBaseGame"), 0);
  const itemsMax = Math.max(1, num(comp?.itemProgress?.maximumCount?.getCompValue?.("melvorBaseGame"), 1281));
  const monstersCurrent = num(comp?.monsterProgress?.currentCount?.getCompValue?.("melvorBaseGame"), 0);
  const monstersMax = Math.max(1, num(comp?.monsterProgress?.maximumCount?.getCompValue?.("melvorBaseGame"), 161));
  const petsCurrent = num(comp?.petProgress?.currentCount?.getCompValue?.("melvorBaseGame"), 0);
  const petsMax = Math.max(1, num(comp?.petProgress?.maximumCount?.getCompValue?.("melvorBaseGame"), 56));
  const totalPercent = num(comp?.totalProgressBaseGame, 0);

  const agLive = gameObj.agility as unknown as {
    getObstacleBuildCosts?: (o: unknown) => unknown;
    getPillarBuildCosts?: (p: unknown) => unknown;
  } | undefined;
  const agilityCatalog: CompletionSnapshot["agilityCatalog"] = {
    obstacles: catalog.agilityObstacles.map((tpl) => {
      const fallback = { gp: tpl.fallbackGpCost, sc: tpl.fallbackScCost, items: tpl.fallbackItemCosts };
      const liveCosts =
        typeof agLive?.getObstacleBuildCosts === "function"
          ? safeCall(() => extractCostsObj(agLive.getObstacleBuildCosts!(tpl.obsRef)), fallback)
          : fallback;
      const slot = builtSlots[tpl.base.id];
      return {
        ...tpl.base,
        ...(slot !== undefined && slot !== tpl.base.category ? { builtSlot: slot } : {}),
        liveGpCost: liveCosts.gp,
        ...(liveCosts.sc > 0 ? { liveScCost: liveCosts.sc } : {}),
        liveItemCosts: liveCosts.items,
      };
    }),
    pillars: catalog.agilityPillars.map((tpl) => {
      const fallback = { gp: tpl.fallbackGpCost, sc: 0, items: tpl.fallbackItemCosts };
      const liveCosts =
        typeof agLive?.getPillarBuildCosts === "function"
          ? safeCall(() => extractCostsObj(agLive.getPillarBuildCosts!(tpl.pillarRef)), fallback)
          : fallback;
      return {
        ...tpl.base,
        liveGpCost: liveCosts.gp,
        liveItemCosts: liveCosts.items,
      };
    }),
  };

  const tsLive = gameObj.township as unknown as {
    modifyBuildingResourceCost?: (qty: number) => number;
    tasks?: { completedTasks?: Set<unknown> };
  } | undefined;
  const completedTasksSet = tsLive?.tasks?.completedTasks;
  const incompleteTasks = catalog.townshipStatic.tasks
    .filter((t) => !completedTasksSet || !completedTasksSet.has(t.taskRef))
    .map((t) => ({
      id: t.id,
      itemGoals: t.itemGoals,
      ...(t.monsterGoals ? { monsterGoals: t.monsterGoals } : {}),
      ...(t.skillXpGoals ? { skillXpGoals: t.skillXpGoals } : {}),
    }));
  const tsEducation = safeCall(() => (typeof tsRaw?.currentEducation === "number" ? num(tsRaw.currentEducation, 0) : undefined), undefined);
  const tsHappiness = safeCall(() => (typeof tsRaw?.currentHappiness === "number" ? num(tsRaw.currentHappiness, 0) : undefined), undefined);
  const tsHealth = safeCall(() => (typeof tsRaw?.townData?.health === "number" ? num(tsRaw.townData.health, 100) : undefined), undefined);
  const tsTaxRate = safeCall(() => (typeof tsRaw?.taxRate === "number" ? num(tsRaw.taxRate, 0) : undefined), undefined);
  const tsBaseXpRate = safeCall(() => (typeof tsRaw?.baseXPRate === "number" ? num(tsRaw.baseXPRate, 0) : undefined), undefined);
  const tsPetChancePerTick = safeCall(
    () =>
      typeof tsRaw?.chanceForPet === "number" && Number.isFinite(tsRaw.chanceForPet) && tsRaw.chanceForPet > 0
        ? tsRaw.chanceForPet
        : undefined,
    undefined
  );
  const townshipCatalog: CompletionSnapshot["townshipCatalog"] = {
    townHallMaxUpgrades: catalog.townshipStatic.townHallMaxUpgrades,
    townHallGpCost:
      typeof tsLive?.modifyBuildingResourceCost === "function"
        ? safeCall(
            () =>
              Math.max(
                0,
                num(tsLive.modifyBuildingResourceCost!(catalog.townshipStatic.rawTownHallGpCost), catalog.townshipStatic.rawTownHallGpCost)
              ),
            catalog.townshipStatic.rawTownHallGpCost
          )
        : catalog.townshipStatic.rawTownHallGpCost,
    incompleteTasksCount: incompleteTasks.length,
    incompleteTasks,
    housingBuildings: catalog.townshipStatic.housingBuildings,
    ...(tsEducation !== undefined ? { educationPct: tsEducation } : {}),
    ...(tsHappiness !== undefined ? { happinessPct: tsHappiness } : {}),
    ...(tsHealth !== undefined ? { healthPct: tsHealth } : {}),
    ...(tsTaxRate !== undefined ? { taxRate: tsTaxRate } : {}),
    ...(tsBaseXpRate !== undefined ? { baseXpRate: tsBaseXpRate } : {}),
  };

  // Passive slot unlock check (v1.3: player.isEquipmentSlotUnlocked(slot))
  let passiveSlotUnlocked = false;
  const passiveSlotObj = (gameObj as unknown as {
    equipmentSlots?: { getObjectByID?: (id: string) => unknown };
  }).equipmentSlots?.getObjectByID?.("melvorD:Passive");
  const playerUnlockApi = gameObj.combat?.player as unknown as {
    isEquipmentSlotUnlocked?: (slot: unknown) => boolean;
    equipment?: { slotArray?: Array<{ isUnlocked?: boolean; id?: string }> };
    prayerPoints?: number;
  } | undefined;
  if (passiveSlotObj && typeof playerUnlockApi?.isEquipmentSlotUnlocked === "function") {
    passiveSlotUnlocked = safeCall(() => Boolean(playerUnlockApi.isEquipmentSlotUnlocked!(passiveSlotObj)), false);
  } else {
    passiveSlotUnlocked = Boolean(
      playerUnlockApi?.equipment?.slotArray?.find((s) => s?.id === "melvorD:Passive")?.isUnlocked
    );
  }

  // Normal Base Game combat triangle (does not drift when player is standing in a custom-triangle area)
  const gmTriType = (gameObj.currentGamemode as unknown as { combatTriangleType?: string } | undefined)?.combatTriangleType;
  const normalTriSet = (gameObj as unknown as {
    normalCombatTriangleSet?: Record<string, { damageModifier?: Record<string, Record<string, number>>; reductionModifier?: Record<string, Record<string, number>> }>;
  }).normalCombatTriangleSet;
  const resolvedTriangle =
    (gmTriType && normalTriSet?.[gmTriType]) ||
    (gameObj.combat as unknown as {
      combatTriangle?: {
        damageModifier?: Record<string, Record<string, number>>;
        reductionModifier?: Record<string, Record<string, number>>;
      };
    })?.combatTriangle;

  // Scoped global modifier helpers (GP currencyGain, Mining category-scoped noMiningNodeDamageChance)
  const gmAny = gameObj.modifiers as unknown as { getValue?: (id: string, q: unknown) => number } | undefined;
  const gpModQuery = (gameObj.gp as unknown as { modQuery?: unknown } | undefined)?.modQuery;
  const liveCurrencyGainPct =
    typeof gmAny?.getValue === "function" && gpModQuery !== undefined
      ? safeCall(
          () => num(gmAny.getValue!("melvorD:currencyGain", gpModQuery), 0),
          readModifierNumber(gameObj.modifiers, "currencyGain")
        )
      : readModifierNumber(gameObj.modifiers, "currencyGain");
  const baseNoMiningDmg = readModifierNumber(gameObj.modifiers, "noMiningNodeDamageChance");
  let noMiningNodeDamageOrePct = baseNoMiningDmg;
  let noMiningNodeDamageEssencePct = baseNoMiningDmg;
  const miningCats = (gameObj.mining as unknown as {
    categories?: { allObjects?: Array<{ id?: string; modQuery?: unknown }> };
  } | undefined)?.categories?.allObjects;
  if (typeof gmAny?.getValue === "function" && Array.isArray(miningCats)) {
    for (const mc of miningCats) {
      if (!mc?.modQuery) continue;
      if (mc.id === "melvorD:Ore") {
        noMiningNodeDamageOrePct = safeCall(
          () => num(gmAny.getValue!("melvorD:noMiningNodeDamageChance", mc.modQuery), baseNoMiningDmg),
          baseNoMiningDmg
        );
      } else if (mc.id === "melvorD:Essence") {
        noMiningNodeDamageEssencePct = safeCall(
          () => num(gmAny.getValue!("melvorD:noMiningNodeDamageChance", mc.modQuery), baseNoMiningDmg),
          baseNoMiningDmg
        );
      }
    }
  }
  const thievingSkill = gameObj.skills?.allObjects?.find((skill) => skill.id === "melvorD:Thieving");
  // Query with Thieving's Melvor-realm scope so pool stealth and Melvor gear/stun bonuses apply
  // without leaking Abyssal-only modifiers or per-NPC mastery stealth.
  const readThievingMod = (key: string, prop: string): number =>
    thievingSkill && typeof gmAny?.getValue === "function" && "modQuery" in thievingSkill && thievingSkill.modQuery !== undefined
      ? querySkillMod(gameObj, key, thievingSkill)
      : readModifierNumber(gameObj.modifiers, prop);

  return {
    gamemodeId: gmId,
    gamemodeName: gmName,
    isHardcore,
    isSupportedMode,
    unsupportedReason,
    hasExpansionsActive,
    gp: num(gameObj.gp?.amount, 0),
    slayerCoins: num(gameObj.slayerCoins?.amount, 0),
    combat: {
      maxHitpoints: maxHp,
      ...(skills["melvorD:Hitpoints"]
        ? { baseMaxHitpoints: skills["melvorD:Hitpoints"].level * liveNumberMultiplier }
        : {}),
      autoEatThresholdPct,
      autoEatEfficiencyPct,
      autoEatHPLimitPct,
      ...(equippedFood.length > 0 ? { equippedFood } : {}),
      activeWastefulRing: activeSetEquippedItems.some((item) => item.id === "melvorF:Wasteful_Ring"),
      damageReductionPct: drPct,
      damageReductionCapPct: Math.max(1, num((gameObj as unknown as { normalDamage?: { resistancCap?: number } }).normalDamage?.resistancCap, 95)),
      passiveSlotUnlocked,
      ...(dragonBurnChancePct !== undefined ? { dragonBurnChancePct } : {}),
      ...(typeof playerUnlockApi?.prayerPoints === "number" ? { prayerPoints: Math.max(0, num(playerUnlockApi.prayerPoints, 0)) } : {}),
      combatTriangle: resolvedTriangle as CompletionSnapshot["combat"]["combatTriangle"],
      attackIntervalMs: Math.max(250, num(pStats?.attackInterval, 4000)),
      attackType: (player?.attackType ?? "melee") as "melee" | "ranged" | "magic",
      accuracy: Math.max(100, num(pStats?.accuracy, 1000)),
      minHit: Math.max(1, num(pStats?.minHit, 1)),
      maxHit: Math.max(10, num(pStats?.maxHit, 50)),
      evasionMelee: Math.max(100, num(pStats?.evasion?.melee, 1000)),
      evasionRanged: Math.max(100, num(pStats?.evasion?.ranged, 1000)),
      evasionMagic: Math.max(100, num(pStats?.evasion?.magic, 1000)),
      monsterRespawnMs: Math.max(250, 3000 + readModifierNumber(gameObj.modifiers, "flatMonsterRespawnInterval")),
      hasSlayerBypass: readModifierNumber(gameObj.modifiers, "bypassSlayerItems") > 0,
      slayerAreaNegation: readModifierNumber(gameObj.modifiers, "flatSlayerAreaEffectNegation"),
      passiveModifiers,
    },
    ...(Object.keys(catalog.combatCatalog.equipment).length > 0 ||
    catalog.combatCatalog.spells.length > 0 ||
    (catalog.combatCatalog.curses?.length ?? 0) > 0 ||
    (catalog.combatCatalog.auroras?.length ?? 0) > 0 ||
    Object.keys(catalog.combatCatalog.attackStyleXpRatios ?? {}).length > 0
      ? {
          combatCatalog: {
            ...catalog.combatCatalog,
            ownedEquipmentIds,
          },
        }
      : {}),
    ...(catalog.skillCatalog ? { skillCatalog: catalog.skillCatalog } : {}),
    agilityCatalog,
    ...(catalog.potionCatalog ? { potionCatalog: catalog.potionCatalog } : {}),
    ...(catalog.synergyCatalog ? { synergyCatalog: catalog.synergyCatalog } : {}),
    ...(catalog.shopCatalog ? { shopCatalog: catalog.shopCatalog } : {}),
    ...(catalog.farmingCatalog ? { farmingCatalog: catalog.farmingCatalog } : {}),
    townshipCatalog,
    skills,
    items,
    monsters,
    dungeons,
    ...(Object.keys(catalog.strongholds).length > 0 ? { strongholds: catalog.strongholds } : {}),
    pets,
    shopPurchasedIds,
    agilityBuiltObstacleIds,
    agilityBuiltPillarId,
    astrologyPurchasedLevels,
    astrologyConstellations,
    astrologyRandomItems: { stardustPerAction, goldenStardustPerAction },
    summoningMarkCounts,
    ...(summoningMarks.length > 0 ? { summoningMarks } : {}),
    unlockedSummoningSynergies,
    activeSummoningSynergyKey,
    ...(cookingGloveCharges !== undefined ? { activeCookingGloveCharges: cookingGloveCharges } : {}),
    ...(activeSummoningSynergyKey === "melvorF:Mole|melvorF:Pig" ? { activeCookingTablets } : {}),
    // Active set only, like the live modifiers that already include its flat Thieving GP.
    leprechaunEquipped: Boolean(
      (gameObj.combat?.player as unknown as { equipment?: { equippedArray?: Array<{ item?: { id?: string } }> } } | undefined)
        ?.equipment?.equippedArray?.some((slot) => slot?.item?.id === "melvorF:Summoning_Familiar_Leprechaun")
    ),
    activePotions,
    combatGp: readCombatGpBonuses(gameObj),
    fishingSecretAreaUnlocked,
    townshipTasksCompleted: tsTasksCompleted,
    townshipBuildingCount: tsBuildingCount,
    ...(townshipMalcsCats !== undefined ? { townshipMalcsCats } : {}),
    ...(tsPetChancePerTick !== undefined ? { townshipPetChancePerTick: tsPetChancePerTick } : {}),
    numberMultiplier: liveNumberMultiplier,
    ...(townshipPopulation !== undefined ? { townshipPopulation } : {}),
    ...(townshipGpPerHour !== undefined ? { townshipGpPerHour } : {}),
    ...(tsRaw?.savedClock ? { townshipSavedClock: tsRaw.savedClock } : {}),
    ...(townHallCount !== undefined ? { townHallCount } : {}),
    farmingPlotCount,
    ...(farmingPlots ? { farmingPlotsByCategory, farmingEmptyPlotsByCategory } : {}),
    ...(farmingSavedPlots.length ? { farmingSavedPlots } : {}),
    globalModifiers: {
      halveSkillInterval: readModifierNumber(gameObj.modifiers, "halveSkillInterval") > 0,
      halveSkillXp: readModifierNumber(gameObj.modifiers, "halveSkillXP") > 0,
      halveMasteryXp: readModifierNumber(gameObj.modifiers, "halveMasteryXP") > 0,
      globalDoublingPct: readModifierNumber(gameObj.modifiers, "globalItemDoublingChance"),
      offItemChancePct: readModifierNumber(gameObj.modifiers, "offItemChance"),
      miningGemChanceBonusPct: readModifierNumber(gameObj.modifiers, "miningGemChance"),
      combatLootDoublingPct: readModifierNumber(gameObj.modifiers, "combatLootDoublingChance"),
      currencyGainPct: liveCurrencyGainPct,
      allowSignetDrops: readModifierNumber(gameObj.modifiers, "allowSignetDrops") > 0,
      woodcuttingTreeLimit: 1 + readModifierNumber(gameObj.modifiers, "treeCutLimit"),
      cannotFishJunk: readModifierNumber(gameObj.modifiers, "cannotFishJunk") > 0,
      fishingSpecialShiftPct: readModifierNumber(gameObj.modifiers, "fishingSpecialChance"),
      fishingExtraSpecialPct: readModifierNumber(gameObj.modifiers, "fishingAdditionalSpecialItemChance"),
      thievingStealth: readThievingMod("melvorD:thievingStealth", "thievingStealth"),
      thievingStunIntervalPct: readThievingMod("melvorD:thievingStunInterval", "thievingStunInterval"),
      thievingStunAvoidancePct: readThievingMod("melvorD:thievingStunAvoidanceChance", "thievingStunAvoidanceChance"),
      thievingAreaUniquePct: readThievingMod("melvorD:thievingAreaUniqueChancePercent", "thievingAreaUniqueChancePercent"),
      flatMiningNodeHp: readModifierNumber(gameObj.modifiers, "flatMiningNodeHP"),
      noMiningNodeDamagePct: baseNoMiningDmg,
      noMiningNodeDamageOrePct,
      noMiningNodeDamageEssencePct,
      miningNodeRespawnIntervalPct: readModifierNumber(gameObj.modifiers, "miningNodeRespawnInterval"),
      potionPreservationPct: readModifierNumber(gameObj.modifiers, "potionChargePreservationChance"),
      flatPotionCharges: readModifierNumber(gameObj.modifiers, "flatPotionCharges"),
      summoningChargePreservationPct: readModifierNumber(gameObj.modifiers, "summoningChargePreservationChance"),
      farmingCropsCannotDiePct: readModifierNumber(gameObj.modifiers, "farmingCropsCannotDie"),
      flatMasteryTokens: readModifierNumber(gameObj.modifiers, "flatMasteryTokens"),
      randomHerblorePotionChancePct: readModifierNumber(gameObj.modifiers, "randomHerblorePotionChance"),
      skillPetLocationChancePct: readModifierNumber(gameObj.modifiers, "skillPetLocationChance"),
    },
    currentProgress: {
      skillLevelsCurrent,
      skillLevelsMax,
      masteryCurrent,
      masteryMax,
      itemsCurrent,
      itemsMax,
      monstersCurrent,
      monstersMax,
      petsCurrent,
      petsMax,
      totalPercent,
    },
  };
}
