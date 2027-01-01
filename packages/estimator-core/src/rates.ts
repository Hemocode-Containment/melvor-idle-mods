import type { CombatStyle } from "./combat-sim.ts";
import type { CompletionSnapshot, ExpectedHours, MasteryActionSnapshot, SkillSnapshot } from "./types.ts";

export const TICK_INTERVAL_MS = 50;
export const MIN_ACTION_INTERVAL_MS = 250;
export const BASE_GAME_SKILL_CAP = 99;
export const BASE_GAME_MASTERY_CAP = 99;
export const LEVEL_99_XP = 13_034_431;
export const BASE_PRESERVATION_CAP_PCT = 80;
export const SUMMONING_PRESERVATION_CAP_PCT = 80;
export const NORMAL_RESISTANCE_CAP_PCT = 95;
export const BASE_THIEVING_STUN_MS = 3000;
export const MASTERY_TOKEN_POOL_FRACTION = 0.001;
export const TOWNSHIP_PASSIVE_TICK_SECONDS = 3600;
export const NUMBER_MULTIPLIER = 10;

/** Standard v1.3.1, .agents/references/hp-observations.md. Flat bonuses are in raw level units. */
export function playerMaxHitpoints(baseHp: number, flat: number, percent: number, scale = NUMBER_MULTIPLIER): number {
  return Math.max(scale, Math.floor((baseHp + scale * flat) * (100 + percent) / 100));
}
/**
 * NPC perception used when a Thieving action carries no live `perception` (every base-game action
 * does in v1.3.1; the smallest live value is 110).
 */
export const DEFAULT_THIEVING_PERCEPTION = 100;
/** Summoning mark levels by tier (`Summoning.markLevels`); index 3 (31) is the completion target. */
export const SUMMONING_MARK_LEVELS = [1, 6, 16, 31, 46, 61] as const;

// Standard v1.3.1 Shrimp controls: .agents/references/cooking-thresholds.md.
export const COOKING_GLOVE_BONUS_PCT = 10;
export const COOKING_GLOVE_CHARGE = "charge:melvorD:Cooking_Gloves";
export const COOKING_CAP_BLOCKER =
  "Cooking: the recipe success chance is missing or a capped reading hides the raw chance needed for this change.";
export const FISHING_ROLL_BLOCKER =
  "Fishing: the roll is unverified with a scoped special bonus, or at mastery 50+ with an additional simulated special shift or less than 3% positive junk.";

/** The displayed chance loses excess above the cap. Apply new modifiers to raw success, not that display. */
export function cookingActionSuccessRatio(
  act: MasteryActionSnapshot,
  extraPct = 0,
  pigMole = false,
  masteryLevel = act.masteryLevel
): number | undefined {
  const cap = pigMole ? 75 : 100;
  const captured = act.successChancePct;
  let raw: number;
  if (act.cookingBaseSuccessPct !== undefined) {
    raw = act.cookingBaseSuccessPct + 0.6 * masteryLevel + extraPct;
  } else if (captured === undefined) {
    return undefined;
  } else {
    const change = extraPct + 0.6 * (masteryLevel - (act.capturedMasteryLevel ?? act.masteryLevel));
    if ((captured >= cap && change < 0) || (captured === 0 && change > 0)) return undefined;
    raw = captured + change;
  }
  return Math.max(0, Math.min(cap, raw)) / 100;
}

/** The perfect-food roll is conditional on a successful cook, and may be switched off. */
export function perfectCookRatio(act: MasteryActionSnapshot, extraPct = 0, masteryLevel = act.masteryLevel): number {
  if (!act.perfectProductId || act.perfectCookingEnabled === false) return 0;
  const bonus = (level: number): number => 5 * Math.floor(level / 10) + (level >= 99 ? 50 : 0);
  const start = act.capturedMasteryLevel ?? act.masteryLevel;
  const pct = (act.perfectChancePct ?? bonus(start)) + bonus(masteryLevel) - bonus(start) + extraPct;
  return Math.max(0, Math.min(100, pct)) / 100;
}

/** Cap the normal roll before applying gem-table weights. */
export function miningGemChancePct(miningBonus: number, offItemPct: number): number {
  return Math.max(0, Math.min(100, (1 + miningBonus) * (1 + offItemPct / 100)));
}

/** Base Game v1.3.1 catch intervals, in ms; see .agents/references/fishing-thresholds.md. */
export const FISHING_BASE_INTERVALS: Readonly<Record<string, readonly [number, number]>> = {
  "melvorD:Raw_Blowfish": [3000, 8000],
  "melvorD:Raw_Poison_Fish": [3000, 10000],
  "melvorD:Raw_Seahorse": [3000, 10000],
  "melvorD:Leaping_Trout": [3000, 10000],
  "melvorD:Leaping_Salmon": [3000, 12000],
  "melvorD:Raw_Shrimp": [4000, 8000],
  "melvorD:Raw_Sardine": [4000, 8000],
  "melvorD:Raw_Herring": [4000, 8000],
  "melvorD:Raw_Trout": [4000, 10000],
  "melvorD:Raw_Salmon": [4000, 10000],
  "melvorD:Raw_Fanfish": [4000, 10000],
  "melvorD:Raw_Lobster": [4000, 11000],
  "melvorD:Leaping_Broad_Fish": [4000, 12000],
  "melvorD:Raw_Swordfish": [5000, 12000],
  "melvorD:Raw_Anglerfish": [5000, 12000],
  "melvorD:Raw_Crab": [5000, 12000],
  "melvorD:Raw_Carp": [6000, 15000],
  "melvorD:Raw_Shark": [7000, 15000],
  "melvorD:Raw_Skeleton_Fish": [7000, 15000],
  "melvorD:Raw_Cave_Fish": [8000, 15000],
  "melvorD:Raw_Manta_Ray": [9000, 25000],
  "melvorD:Raw_Whale": [10000, 25000],
  "melvorD:Raw_Magic_Fish": [12000, 30000],
};

type FishingArea = NonNullable<CompletionSnapshot["skillCatalog"]>["fishingAreas"][number];

/** Web saves track worn expansion gear separately from Base Game item log entries. */
export function fishingNetEquipped(snapshot: CompletionSnapshot): boolean {
  const id = "melvorAoD:Fishing_Net";
  if (snapshot.expansion) return snapshot.expansion.activeEquipmentIds.includes(id);
  const item = snapshot.items[id];
  return !!item?.equipped && !item.inactiveSetOnly;
}

/** The durable Net rolls one of the four Trench fish after any primary result, including locked fish. */
export function trenchNetFishChance(snapshot: CompletionSnapshot, area: FishingArea): number {
  return (snapshot.gamemodeId === "melvorD:Standard" || snapshot.gamemodeId === "melvorF:Hardcore") &&
    area.id === "melvorD:TrenchOfDespair" && area.fishIds.length === 4 && fishingNetEquipped(snapshot)
    ? 0.10 / area.fishIds.length
    : 0;
}

/** A banked or previously discovered item is not an active Fishing unlock. */
export function fishingAreaAccessible(snapshot: CompletionSnapshot, area: FishingArea): boolean {
  if (area.isSecret && !snapshot.fishingSecretAreaUnlocked) return false;
  if (!area.requiredItemId) return true;
  const gear = snapshot.items[area.requiredItemId];
  return Boolean(gear?.equipped && !gear.inactiveSetOnly);
}

/** Match both recipe IDs and product IDs in captured or reconstructed catalogs. */
export function fishingAreaForAction(snapshot: CompletionSnapshot, act: MasteryActionSnapshot): FishingArea | undefined {
  return snapshot.skillCatalog?.fishingAreas.find(
    (area) => area.fishIds.includes(act.id) || (act.productId !== undefined && area.fishIds.includes(act.productId))
  );
}

/**
 * Evaluate a raw Melvor area for the selected fish, not the live roll for another action.
 * See .agents/references/fishing-thresholds.md and cave-fish-discovery-controls.md.
 */
export function fishingActionChances(
  snapshot: Pick<CompletionSnapshot, "activeSummoningSynergyKey" | "synergyCatalog"> & {
    globalModifiers: Pick<CompletionSnapshot["globalModifiers"], "cannotFishJunk" | "fishingSpecialShiftPct">;
  },
  skill: Pick<SkillSnapshot, "baseMasteryPoolCap" | "masteryPoolXp">,
  act: Pick<MasteryActionSnapshot, "masteryLevel">,
  area: FishingArea,
  specialShiftPct = snapshot.globalModifiers.fishingSpecialShiftPct,
  masteryLevel = act.masteryLevel,
  poolXp = skill.masteryPoolXp
): { fish: number; junk: number; special: number } | undefined {
  // Scoped bonuses, including Ent + Octopus, are not the captured global shift.
  if (snapshot.activeSummoningSynergyKey === "melvorF:Ent|melvorF:Octopus" ||
      snapshot.synergyCatalog?.some((synergy) =>
        synergy.key === snapshot.activeSummoningSynergyKey &&
        synergy.modifiers.some((modifier) => modifier.modifierId === "melvorD:bonusFishingSpecialChance"))) return undefined;
  const noJunk = snapshot.globalModifiers.cannotFishJunk || masteryLevel >= 65 ||
    (skill.baseMasteryPoolCap > 0 && poolXp >= skill.baseMasteryPoolCap * 0.25);
  if (masteryLevel < 50) return fishingCatchChances(area, noJunk, specialShiftPct);
  if (specialShiftPct !== snapshot.globalModifiers.fishingSpecialShiftPct) return undefined;
  const { fishChance, junkChance, specialChance } = area;
  // No verified control with a positive base junk chance below the full mastery bonus.
  if (junkChance > 0 && junkChance < 3) return undefined;
  const fromJunk = Math.min(junkChance, 3);
  const fromFish = Math.min(fishChance, 3 - fromJunk);
  return shiftedFishingChances(fishChance - fromFish, junkChance - fromJunk, specialChance + fromJunk + fromFish,
    noJunk, specialShiftPct);
}

function shiftedFishingChances(fish: number, junk: number, special: number, cannotFishJunk: boolean, specialShiftPct: number) {
  const shift = Math.max(-special, Math.min(fish, specialShiftPct));
  const total = Math.max(1, fish + junk + special);
  return {
    fish: (fish - shift + (cannotFishJunk ? junk : 0)) / total,
    junk: cannotFishJunk ? 0 : junk / total,
    special: (special + shift) / total,
  };
}

/** Apply the global fish-to-special shift before reassigning any disabled junk to fish. */
export function fishingCatchChances(
  area: { fishChance: number; junkChance: number; specialChance: number },
  cannotFishJunk: boolean,
  specialShiftPct = 0
): { fish: number; junk: number; special: number } {
  return shiftedFishingChances(area.fishChance, area.junkChance, area.specialChance, cannotFishJunk, specialShiftPct);
}

/**
 * Selects the fastest simultaneously cut trees. Each possible slowest interval anchors a cycle;
 * its remaining slots go to the highest-XP trees whose intervals fit that cycle.
 */
export function bestMultiTreeSelection<T extends { intervalSec: number; xpPerAct: number }>(
  trees: readonly T[],
  treeLimit: number
): { trees: T[]; xpPerHour: number } {
  let best = { trees: [] as T[], xpPerHour: 0 };
  for (const anchor of trees) {
    const eligible = trees
      .filter((t) => t.intervalSec <= anchor.intervalSec)
      .sort((a, b) => b.xpPerAct - a.xpPerAct)
      .slice(0, treeLimit);
    const xpPerHour = (eligible.reduce((s, t) => s + t.xpPerAct, 0) * 3600) / anchor.intervalSec;
    if (xpPerHour > best.xpPerHour) best = { trees: eligible, xpPerHour };
  }
  return best;
}

/** Expected Summoning XP from one used tablet, at the action's raw interval and familiar's required level. */
export function summoningTabletUseXp(level: number, intervalMs: number): number {
  return (intervalMs / 1000) * level * 10 / (level + 10);
}

/**
 * Fallback average GP per pickpocket when an action exposes neither `maxCurrencyGp` nor
 * `expectedLootGp` (mock snapshots): a flat 220 GP plus 26 GP per level requirement.
 */
export function thievingGpFallbackGp(levelReq: number): number {
  return 220 + levelReq * 26;
}

/** Thieving adds its own flat GP before Skill.modifyCurrencyReward applies GP% and general flat GP. */
export function thievingGpPerSuccess(
  act: SkillSnapshot["masteryActions"][number],
  extraPct: number,
  familiarGp = 0
): number {
  const mult = 1 + (extraPct + (act.thievingGpGainPct ?? 0)) / 100;
  const before = (act.thievingFlatGp ?? 0) + familiarGp;
  const after = act.thievingFlatRewardGp ?? 0;
  const max = act.maxCurrencyGp;
  if (max === undefined) {
    if (act.expectedLootGp !== undefined) return 0;
    return Math.max(0, Math.floor((thievingGpFallbackGp(act.levelReq) + before) * mult) + after);
  }
  if (max === 0) return 0;
  const min = Math.max(1, Math.floor((max * (act.thievingMinGpPct ?? 0)) / 100));
  return meanGpReward(min, max, before, mult, after);
}

/** Both skills and combat floor each integer roll before adding the general flat reward. */
function meanGpReward(min: number, max: number, before: number, mult: number, after: number): number {
  if (Number.isInteger(mult) && mult >= 0 && (min + before) * mult + after >= 0) {
    return ((min + max) / 2 + before) * mult + after;
  }
  let total = 0;
  for (let roll = min; roll <= max; roll++) {
    total += Math.max(0, Math.floor((roll + before) * mult) + after);
  }
  return total / (max - min + 1);
}

/** A zero monster roll skips addCurrency entirely unless the monster-specific bonus raises it. */
export function meanMonsterDropGp(
  { min, max }: { min: number; max: number },
  pct: number,
  flatPerDrop = 0,
  flatPerReward = 0
): number {
  const first = Math.max(min, 1 - Math.ceil(flatPerDrop));
  if (first > max) return 0;
  const paid = meanGpReward(first, max, flatPerDrop, 1 + pct / 100, flatPerReward);
  return first === min ? paid : paid * (max - first + 1) / (max - min + 1);
}

/**
 * Combat effects of base-game gear that apply only under a condition (wiki item pages), assuming HP stays
 * between 50% and 100% in combat: `Ancient_Sword` loses its damage bonus, `Guardian_Amulet` never gains its
 * low-HP bonus. `style` limits an effect to that attack style. All base-game combat deals Normal damage.
 */
export const CONDITIONAL_GEAR: Record<
  string,
  {
    style?: "melee";
    maxHitPct?: number;
    lifestealPct?: number;
    flatAttackIntervalMs?: number;
    meleeDefenceBonus?: number;
    damageReductionPct?: number;
  }
> = {
  "melvorD:Ancient_Sword": { maxHitPct: -20 },
  "melvorF:Elder_Crown": { flatAttackIntervalMs: -100, lifestealPct: 10 },
  "melvorF:Sand_Treaders": { flatAttackIntervalMs: -100 },
  "melvorF:Knights_Defender": { style: "melee", flatAttackIntervalMs: -100, meleeDefenceBonus: 7, damageReductionPct: -3 },
};

/** Necklaces giving +1% damage reduction when one attack style faces another. */
export const STYLE_MATCHUP_NECKLACES: Record<string, { style: string; target: string }> = {
  "melvorF:Gold_Sapphire_Necklace": { style: "melee", target: "ranged" },
  "melvorF:Gold_Emerald_Necklace": { style: "ranged", target: "magic" },
  "melvorF:Gold_Diamond_Necklace": { style: "magic", target: "melee" },
};

/** A Bleed ticks 20 times over 10s and cannot be refreshed while it lasts. */
export const BLEED_SECONDS = 10;

/**
 * Base-game bleeds by special-attack id (wiki combat effects). `pctOfHit` is a share of the attack's
 * damage, `fixed` is in unmultiplied HP, `pctMaxHp` a share of the target's maximum HP.
 */
export const BLEED_ATTACKS: Record<string, { pctOfHit?: number; fixed?: number; pctMaxHp?: number }> = {
  "melvorD:SunsetStab": { pctOfHit: 200 },
  "melvorF:DeadlyCut": { fixed: 20, pctMaxHp: 4 },
  "melvorF:Rend": { pctOfHit: 250 },
  "melvorF:Ram": { pctOfHit: 100 },
  "melvorF:Cleave": { fixed: 70 },
  // Only the 90 HP damage group requires prior poison; the minimum tick still applies.
  "melvorF:PenetratingSpikeShot": { fixed: 90 },
};

/**
 * Burn takes 15% of the target's current HP over 2.5 s in 10 ticks; Poison takes 10% of its maximum HP
 * over 10 s in 4 ticks. Both damage groups cap total damage at 1,000 before HP scaling
 * (wiki `Burn`; `data3` `combatEffects` `melvorD:Burn` and `melvorD:Poison`).
 */
export const DOTS = {
  burn: { seconds: 2.5, ticks: 10, maxHpPct: 15, cap: 1_000 },
  poison: { seconds: 10, ticks: 4, maxHpPct: 10, cap: 1_000 },
} as const;

export type DotKind = keyof typeof DOTS;

/**
 * Frostburn deals 3% of the target's current HP on each of two target turns and slows by 10%.
 * `cap` is the raw `data3` damage-cap value (200), before the live `numberMultiplier` scale.
 */
export const FROSTBURN = { turns: 2, maxHpPct: 3, cap: 200, slowPct: 10 };

/**
 * Percent chance per landed strike that a base-game attack applies Burn, Poison or Frostburn.
 * Every strike of a multi-hit attack can roll Burn or Poison (`data3` `attacks`).
 */
export const DOT_ATTACKS: Record<string, { burn?: number; poison?: number; frostburn?: number }> = {
  // The Golbin Raid crate equipment is excluded from the normal completion catalog.
  "melvorF:PoisonedHit": { poison: 20 },
  // Spells.
  "melvorF:Ignite": { burn: 10 },
  "melvorF:NaturesWrath": { burn: 6.25, frostburn: 6.25 },
  "melvorF:Incinerate": { burn: 100 },
  // Monsters.
  "melvorD:Venom": { poison: 25 },
  "melvorD:LesserDragonbreath": { burn: 25 },
  "melvorF:Fireball": { burn: 100 },
  "melvorF:BurningFireball": { burn: 100 },
  "melvorF:ScorchingRay": { burn: 100 },
  "melvorF:BurningTrail": { burn: 100 },
  "melvorF:TailWhip": { burn: 100 },
  "melvorF:Inferno": { burn: 100 },
  "melvorF:ElementalImpactBurn": { burn: 100 },
  "melvorF:CursedFlames": { burn: 100 },
  "melvorF:OverwhelmingPower": { burn: 20 },
  "melvorF:PoisonBreath": { poison: 100 },
  "melvorF:ToxicBite": { poison: 100 },
  "melvorF:NoxiousPowder": { poison: 100 },
  "melvorF:ToxicNeedles": { poison: 20 },
  "melvorF:CursedTether": { poison: 100 },
  "melvorD:Frostburn": { frostburn: 100 },
  "melvorF:CursedFrostShards": { frostburn: 100 },
  "melvorF:ElementalImpactFrostburn": { frostburn: 100 },
};

/** A stat change an attack applies. Percent values unless noted; `*Flat` values are rating points. */
export interface AppliedEffect {
  /** Who it lands on: `self` is the attacker, `target` the one hit. */
  on: "self" | "target";
  /** It lasts this many turns of the one it lands on. */
  turns: number;
  attackIntervalPct?: number;
  accuracyPct?: number;
  evasionPct?: number;
  meleeEvasionPct?: number;
  rangedEvasionPct?: number;
  magicEvasionPct?: number;
  damageReductionPct?: number;
  /** Fight-average Affliction stacks contributed by a fight-long target effect. */
  averageAfflictionStacks?: number;
  maxHitPct?: number;
  /** An effect on the player expires on the monster's turn clock. */
  countsMonsterTurns?: boolean;
  /** Applies on the selected attack before its hit roll, including on a miss. */
  prehit?: boolean;
  /** Builds one stack per landed hit, up to `stacks`; values are per stack. */
  stacks?: number;
}

/**
 * Stats that base-game monster attacks apply, by attack id (wiki attack definitions). Stun, Freeze, Sleep,
 * Burn, Poison and Bleed are modelled separately.
 */
export const MONSTER_ATTACK_EFFECTS: Record<string, AppliedEffect[]> = {
  Agility: [{ on: "self", turns: 2, attackIntervalPct: -20 }],
  BoneCrush: [{ on: "self", turns: 2, attackIntervalPct: -10, accuracyPct: 10 }],
  BurningTrail: [{ on: "self", turns: 5, evasionPct: 40 }],
  Burrow: [{ on: "self", turns: 2, evasionPct: 50 }],
  StoneWall: [{ on: "self", turns: 2, damageReductionPct: 20 }],
  Elusiveness: [{ on: "self", turns: 2, evasionPct: 30, attackIntervalPct: -30, damageReductionPct: 30 }],
  Fleetness: [{ on: "self", turns: 2, attackIntervalPct: -10 }],
  HunterExpertise: [{ on: "self", turns: 3, attackIntervalPct: -40 }],
  MistWalk: [{ on: "self", turns: 5, evasionPct: 30 }],
  RapidFire: [{ on: "self", turns: 3, attackIntervalPct: -10 }],
  CrushingClaws: [{ on: "target", turns: 2, meleeEvasionPct: -30 }],
  CurseofFear: [{ on: "target", turns: 2, magicEvasionPct: -30, prehit: true, countsMonsterTurns: true }],
  CurseoftheDeep: [{ on: "target", turns: 2, magicEvasionPct: -60, prehit: true, countsMonsterTurns: true }],
  FragileMind: [
    { on: "target", turns: 3, accuracyPct: -30, evasionPct: -30, damageReductionPct: -30 },
  ],
  SpikedTailWhip: [{ on: "target", turns: 3, damageReductionPct: -10 }],
  // Desecration stacks Affliction three times per hit (cap 50); its existing estimate is half the cap.
  // Shadow Burst adds one stack per hit (cap 40); approximate its fight average by half the cap.
  Desecration: [{ on: "target", turns: 0, averageAfflictionStacks: 25 }],
  ShadowBurst: [{ on: "target", turns: 0, stacks: 20, accuracyPct: -1, prehit: true }],
  UnknownThreat: [{ on: "self", turns: 2, attackIntervalPct: -20, prehit: true }],
};

/**
 * Shared fight-long Affliction effect and Unknown Threat's additional `PostFirstAttack` chance.
 * Unknown Threat uses one opportunity per selected attack sequence; whether a missed first strike
 * still rolls is unresolved, so the evaluator carries landed-first and any-outcome bounds.
 */
export const AFFLICTION = { maxStacks: 50, maxHpPctPerStack: -1, unknownThreatChance: 0.05 };

/** PostFirstAttack Affliction chance from Afflicted Might (GameData/data3 combatPassives and monsters). */
export const MONSTER_PASSIVE_AFFLICTION_CHANCE: Readonly<Record<string, number | undefined>> = {
  "melvorF:Bane": 0.5,
  "melvorF:BaneInstrumentOfFear": 0.5,
};

/** Superior Stronghold passive Affliction chance (GameData/data strongholds[].tiers.Superior.passives). */
export const STRONGHOLD_SUPERIOR_AFFLICTION_CHANCE: Readonly<Record<string, number | undefined>> = {
  "melvorF:StrongholdOfTheGods": 1,
};

/** Pre-hit effects whose timing is tied to the attack itself or a wall-clock timer. */
export const MONSTER_SPECIAL_EFFECTS: Record<
  string,
  {
    regen?: { maxHpPct: number; seconds: number };
    channel?: { evasionPct?: number; flatReflect?: number; resistance?: { pctPerHit: number; maxStacks: number } };
  }
> = {
  IntotheMist: { regen: { maxHpPct: 10, seconds: 10 }, channel: { resistance: { pctPerHit: 10, maxStacks: 10 } } },
  MistWalk: { regen: { maxHpPct: 20, seconds: 18 } },
  Cyclone: { channel: { evasionPct: 10, flatReflect: 30 } },
};

/** Monster attacks that slow you: magnitude in percent, and turns of your attacks it lasts. */
export const MONSTER_SLOWS: Record<string, { magnitude: number; turns: number; prehit?: boolean }> = {
  Winterland: { magnitude: 20, turns: 3, prehit: true },
  GraspingRoots: { magnitude: 33, turns: 2, prehit: true },
  Burrow: { magnitude: 20, turns: 2 },
  CrushingClaws: { magnitude: 30, turns: 2 },
  Webshot: { magnitude: 30, turns: 1, prehit: true },
  RapidOnslaught: { magnitude: 10, turns: 3, prehit: true },
  PoisonBreath: { magnitude: 10, turns: 2 },
  CursedTether: { magnitude: 10, turns: 1 },
};

/**
 * Stats that base-game weapon specials and spells apply, by attack id (wiki attack definitions).
 */
export const PLAYER_ATTACK_EFFECTS: Record<string, AppliedEffect[]> = {
  ImpairingShot: [{ on: "target", turns: 0, rangedEvasionPct: -30 }],
  Quicksand: [{ on: "target", turns: 0, meleeEvasionPct: -10 }],
  Sandblast: [{ on: "target", turns: 0, accuracyPct: -10 }],
  TidalWave: [{ on: "target", turns: 0, meleeEvasionPct: -30 }],
  OceanSong: [{ on: "target", turns: 0, magicEvasionPct: -30 }],
  Shockwave: [{ on: "target", turns: 0, rangedEvasionPct: -30 }],
  SwiftAttack: [{ on: "self", turns: 2, evasionPct: 15 }],
  // These are caps, not reset thresholds; the estimator uses half the cap.
  OnTheHunt: [{ on: "self", turns: 0, stacks: 3, attackIntervalPct: 0 }],
  Onslaught: [{ on: "self", turns: 0, stacks: 5 }],
  Flurry: [{ on: "self", turns: 0, stacks: 5, maxHitPct: 20 }],
  BarragePlayer: [{ on: "self", turns: 0, stacks: 5 }],
};

/** Per-stack changes of the combos above (flat values are rating points or milliseconds). */
export const COMBO_STACK: Record<string, { attackIntervalMs?: number; accuracyPct?: number; maxHitPct?: number }> = {
  OnTheHunt: { attackIntervalMs: -100 },
  Onslaught: { attackIntervalMs: -200, accuracyPct: -3, maxHitPct: -3 },
  Flurry: { maxHitPct: 20 },
  BarragePlayer: { attackIntervalMs: -150, accuracyPct: -10, maxHitPct: -2 },
};

export interface StunOrSlow {
  chance: number;
  turns: number;
  kind: "stun" | "slow";
  magnitude?: number;
  meleeOnly?: boolean;
  magicOnly?: boolean;
  /** Applies when the monster hits you, rather than when you hit it. */
  whenHit?: boolean;
}

/** An attack's entries in the table below: most attacks have one. */
export const entriesOf = (entry: StunOrSlow | StunOrSlow[] | undefined): StunOrSlow[] =>
  Array.isArray(entry) ? entry : entry ? [entry] : [];

/** Chance on a landed Magic hit to roll an equal-weight table of Burn, Frostburn and Freeze. */
export const MAGIC_ELEMENTAL_GEAR: Record<string, number> = {
  "melvorF:Shield_Of_Magic_Power": 10,
  "melvorF:Burning_Madness_Ring": 20,
};

/**
 * Your attacks and gear that stun or slow the monster. Stun, Freeze and Sleep share one slot, each lasts
 * `turns` of the monster's attacks, and a stunned monster cannot attack or evade and takes +30% damage.
 */
export const PLAYER_STUNS_AND_SLOWS: Record<string, StunOrSlow | StunOrSlow[]> = {
  PebbleShot: { chance: 5, turns: 1, kind: "stun" },
  IcePrison: { chance: 100, turns: 2, kind: "stun" },
  DrowsySpores: { chance: 100, turns: 1, kind: "stun" },
  Shockwave: { chance: 100, turns: 1, kind: "stun" },
  Gust: { chance: 10, turns: 1, kind: "stun" },
  Frostbite: { chance: 30, turns: 2, kind: "stun" },
  SpiritPower: { chance: 10, turns: 1, kind: "stun", magicOnly: true },
  FrozenWind: { chance: 100, turns: 3, kind: "slow", magnitude: 30 },
  FrozenShot: { chance: 100, turns: 3, kind: "slow", magnitude: 10 },
  FreezeRay: { chance: 100, turns: 2, kind: "slow", magnitude: 15 },
  ImpairingShot: { chance: 100, turns: 3, kind: "slow", magnitude: 20 },
  TidalWave: { chance: 100, turns: 3, kind: "slow", magnitude: 20 },
  OceanSong: { chance: 100, turns: 2, kind: "slow", magnitude: 50 },
  IcicleVolley: { chance: 100, turns: 3, kind: "slow", magnitude: 20 },
  Quake: { chance: 100, turns: 1, kind: "slow", magnitude: 50 },
  // Nature's Call: 15% split between Stun (1 turn) and Slow (15%, 2 turns).
  // Nature's Wrath: 25% split between Freeze, Burn, Frostburn and Sleep; the control path counts both 6.25% outcomes.
  NaturesCall: [
    { chance: 7.5, turns: 1, kind: "stun" },
    { chance: 7.5, turns: 2, kind: "slow", magnitude: 15 },
  ],
  NaturesWrath: { chance: 6.25, turns: 1, kind: "stun" },
  "melvorF:Shield_Of_Melee_Power": { chance: 10, turns: 1, kind: "stun", meleeOnly: true },
  ...Object.fromEntries(
    Object.entries(MAGIC_ELEMENTAL_GEAR).map(([id, chance]) => [id, { chance: chance / 3, turns: 1, kind: "stun", magicOnly: true }])
  ),
  "melvorF:Relentless_Fury_Ring": { chance: 15, turns: 1, kind: "stun", meleeOnly: true },
  // Stuns the monster when it hits you for more than 30% of your maximum HP.
  "melvorF:Fighter_Amulet": { chance: 100, turns: 2, kind: "stun", meleeOnly: true, whenHit: true },
  "melvorF:Hinder_Potion_I": { chance: 100, turns: 2, kind: "slow", magnitude: 3 },
  "melvorF:Hinder_Potion_II": { chance: 100, turns: 2, kind: "slow", magnitude: 6 },
  "melvorF:Hinder_Potion_III": { chance: 100, turns: 2, kind: "slow", magnitude: 10 },
  "melvorF:Hinder_Potion_IV": { chance: 100, turns: 2, kind: "slow", magnitude: 15 },
};

/** Rend's bonus to you while the monster bleeds. */
export const REND_SELF_BUFF = { maxHitPct: 20, attackIntervalPct: -20, accuracyPct: 20 };

/** Effects of base-game gear, potions and scrolls on the monster, by item id; percentages unless noted. */
export const GEAR_EFFECTS: Record<
  string,
  {
    /** Always active while worn. */
    enemyDrPct?: number;
    /** Signed monster evasion change by attack style, for Normal damage only. */
    enemyEvasionPct?: Partial<Record<CombatStyle, number>>;
    /** Only while on a Slayer task. */
    onTaskOnly?: boolean;
    enemyAccuracyPct?: number;
    /** Stacks gained per attack, up to five. */
    stackPerHit?: { accuracyPct?: number; evasionPct?: number; maxHitPct?: number; burnPerAttackPct?: number };
  }
> = {
  "melvorF:Shield_Of_Melee_Power": { enemyDrPct: -5 },
  "melvorF:Shield_Of_Ranged_Power": { enemyDrPct: -5 },
  "melvorF:Shield_Of_Magic_Power": { enemyDrPct: -5 },
  "melvorF:Ring_Of_Power": { enemyDrPct: -5 },
  "melvorF:Melee_Hinder_Scroll": { enemyEvasionPct: { melee: -10 } },
  "melvorF:Ranged_Hinder_Scroll": { enemyEvasionPct: { ranged: -10 } },
  "melvorF:Magic_Hinder_Scroll": { enemyEvasionPct: { magic: -10 } },
  "melvorF:Slayer_Binding_Scroll": { enemyAccuracyPct: -10, onTaskOnly: true },
  "melvorF:Undead_Enhancement_Superior": { stackPerHit: { accuracyPct: 4 } },
  "melvorF:Magic_Enhancement_Superior": { stackPerHit: { evasionPct: 4 } },
  "melvorF:Gods_Enhancement_Superior": { stackPerHit: { maxHitPct: 4 } },
  // 2% chance per stack to burn the monster after an attack.
  "melvorF:Dragon_Enhancement_Superior": { stackPerHit: { burnPerAttackPct: 2 } },
};

/** Base-game gear and Combat potions that apply or resist Burn and Poison (percentages). */
export interface DotGearEffect {
  /** Poison per landed Normal-damage strike of any style. */
  poisonPerNormalHit?: number;
  /** Poison per landed melee or ranged strike. */
  poisonPerPhysicalHit?: number;
  /** Burn per landed magic strike. The 20% Elemental Effect roll splits three ways (`data` `combatEffectTables`). */
  burnPerMagicHit?: number;
  /** Burn after each player attack (`data2` `combatEffects[0].appliesWhen` is `PostAttack`). */
  burnPerAttack?: number;
  /** Poison on the first landed hit of an enemy turn. */
  poisonWhenHit?: number;
  burnIgnore?: number;
  poisonIgnore?: number;
  frostburnIgnore?: number;
}

export const DOT_GEAR: Record<string, DotGearEffect> = {
  // Base-game equipment and spells carry no damage type (`data2` items, `data3` `attackSpells`), so
  // regular attacks deal Normal damage in every style and the ring applies to all of them.
  "melvorF:Poison_Virulence_Ring": { poisonPerNormalHit: 20 },
  "melvorF:Burning_Madness_Ring": { burnPerMagicHit: 20 / 3 },
  "melvorF:Scaled_Shield": { poisonWhenHit: 10 },
  "melvorF:Summoning_Familiar_Dragon": { burnPerAttack: 10 },
  "melvorF:Burning_Madness_Gloves": { burnIgnore: 10, frostburnIgnore: 10 },
  "melvorF:Poison_Virulence_Gloves": { poisonIgnore: 10 },
  "melvorF:Lethal_Toxins_Potion_I": { poisonPerPhysicalHit: 3 },
  "melvorF:Lethal_Toxins_Potion_II": { poisonPerPhysicalHit: 6 },
  "melvorF:Lethal_Toxins_Potion_III": { poisonPerPhysicalHit: 10 },
  "melvorF:Lethal_Toxins_Potion_IV": { poisonPerPhysicalHit: 15 },
  "melvorF:Magic_Assistance_Potion_I": { burnIgnore: 10, frostburnIgnore: 10 },
  "melvorF:Magic_Assistance_Potion_II": { burnIgnore: 10, frostburnIgnore: 10 },
  "melvorF:Magic_Assistance_Potion_III": { burnIgnore: 10, frostburnIgnore: 10 },
  "melvorF:Magic_Assistance_Potion_IV": { burnIgnore: 10, frostburnIgnore: 10 },
  "melvorF:Ranged_Assistance_Potion_I": { poisonIgnore: 10 },
  "melvorF:Ranged_Assistance_Potion_II": { poisonIgnore: 10 },
  "melvorF:Ranged_Assistance_Potion_III": { poisonIgnore: 10 },
  "melvorF:Ranged_Assistance_Potion_IV": { poisonIgnore: 10 },
};

/** `melvorF:SavageSpike` deals this much extra (unmultiplied HP) to a bleeding target. */
export const SAVAGE_SPIKE_BLEEDING_BONUS = 18;

/** Blood Ring (TotH) and Darksteel Shield (AoD) are outside the base-game equipment catalog. */
export const BLEED_GEAR: Record<
  string,
  {
    lifestealPct?: number;
    /** Chance to bleed an attacker for 300% of the hit taken. */
    reflectChancePct?: number;
    ignoreChancePct?: number;
  }
> = {
  "melvorF:Elder_Crown": { lifestealPct: 100 },
  "melvorF:Spiked_Shell_Ring": { reflectChancePct: 20 },
  "melvorF:Spiked_Shell_Gloves": { ignoreChancePct: 10 },
};

/** Count mastery unlocks at the saved or projected skill level, including active realm expansions. */
export function unlockedMasteryActions(skill: SkillSnapshot, level: number): number {
  const saved = skill.realmUnlockedMasteryActions;
  if (level === skill.level && saved > 0) return saved;
  const levels = skill.realmMasteryUnlockLevels;
  if (levels) {
    let count = 0;
    for (const req of levels) if (req <= level) count++;
    return count;
  }
  // Without expansion thresholds, retain earned unlocks and add only known level crossings.
  const advance = level > skill.level && saved > 0;
  let count = advance ? saved : 0;
  for (const action of skill.masteryActions) {
    if (action.levelReq <= level && (!advance || action.levelReq > skill.level)) count++;
  }
  return count;
}

/** Mastery XP uses the action's entire realm, even when only Base Game actions are goals. */
export function masteryFormulaCounts(skill: SkillSnapshot): {
  unlockedActions: number;
  trueTotalActions: number;
  totalCurrentLevels: number;
} {
  const trueTotalActions = skill.realmTotalMasteryActions > 0
    ? skill.realmTotalMasteryActions
    : skill.realmMasteryUnlockLevels?.length ?? skill.masteryActions.length;
  const unlockedActions = unlockedMasteryActions(skill, skill.level);
  const totalCurrentLevels =
    skill.realmCurrentMasteryLevels > 0
      ? skill.realmCurrentMasteryLevels
      : skill.masteryActions.reduce((sum, a) => sum + a.masteryLevel, 0);
  return { unlockedActions, trueTotalActions, totalCurrentLevels };
}

/**
 * Percent chance per action to discover a Summoning mark, replicating
 * `Summoning.getChanceForMark`: `(equippedMod * modifiedInterval) / (2000 * (tier + 1)^2)`.
 */
export function markDiscoveryChancePct(equippedMod: number, intervalMs: number, tier: number): number {
  return (equippedMod * intervalMs) / (2000 * (tier + 1) * (tier + 1));
}

/**
 * Mark-discovery multiplier for the mark's tablet being equipped. The game branches on
 * `skill.hasMastery` (2.5) versus a combat skill (2); `isCombat` gives the same split for every
 * mark-source skill. Unequipped is 1.
 */
export function markEquippedModifier(isCombat: boolean, equipped: boolean): number {
  return equipped ? (isCombat ? 2 : 2.5) : 1;
}

const XP_TABLE: number[] = (() => {
  const table = [0, 0];
  let points = 0;
  for (let lvl = 1; lvl < 130; lvl += 1) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    table.push(Math.floor(points / 4));
  }
  return table;
})();

/**
 * Tabulated XP threshold. Levels above 1 are earned strictly above this value.
 */
export function xpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(130, Math.floor(level)));
  return XP_TABLE[clamped] ?? LEVEL_99_XP;
}

/**
 * Distance to the tabulated threshold. Zero alone does not imply the level was earned.
 */
export function xpRemaining(currentXp: number, targetLevel: number): number {
  return Math.max(0, xpForLevel(targetLevel) - Math.max(0, currentXp));
}

/**
 * Exact `Skill.prototype.modifyInterval`:
 * percent first, then flat ms, optional halving, floor to 50 ms tick, clamp >= 250 ms.
 */
export function modifyInterval(
  baseIntervalMs: number,
  percentModPct: number,
  flatModMs: number,
  halveSkillInterval = false
): number {
  let interval = baseIntervalMs * (1 + percentModPct / 100);
  interval += flatModMs;
  if (halveSkillInterval) {
    interval /= 2;
  }
  interval = Math.floor(interval / TICK_INTERVAL_MS) * TICK_INTERVAL_MS;
  return Math.max(MIN_ACTION_INTERVAL_MS, interval);
}

/**
 * Exact `Skill.prototype.modifyXP`.
 */
export function modifyXp(baseXp: number, xpModPct: number, halveSkillXp = false): number {
  let amount = baseXp * (1 + xpModPct / 100);
  if (halveSkillXp) {
    amount /= 2;
  }
  return Math.max(0, amount);
}

/**
 * Exact `SkillWithMastery.prototype.getBaseMasteryXPToAddForAction` + modifier & pool split.
 */
export function masteryXpPerAction(params: {
  unlockedActions: number;
  totalCurrentMasteryLevels: number;
  trueMaxMasteryLevels: number;
  trueTotalActions: number;
  actionMasteryLevel: number;
  modifiedIntervalMs: number;
  masteryXpModPct: number;
  skillLevel: number;
  halveMasteryXp?: boolean;
}): { actionMasteryXp: number; poolMasteryXp: number } {
  const safeMax = Math.max(1, params.trueMaxMasteryLevels);
  const base =
    (((params.unlockedActions * params.totalCurrentMasteryLevels) / safeMax +
      params.actionMasteryLevel * (params.trueTotalActions / 10)) *
      (params.modifiedIntervalMs / 1000)) /
    2;

  let actionMasteryXp = base * (1 + params.masteryXpModPct / 100);
  if (params.halveMasteryXp) {
    actionMasteryXp /= 2;
  }
  const poolMasteryXp = params.skillLevel >= 99 ? actionMasteryXp / 2 : actionMasteryXp / 4;
  return { actionMasteryXp, poolMasteryXp };
}

/**
 * Clamps preservation chance to `[0, 80 + capBonus]` (or `0` when disabled by gamemode).
 */
export function effectivePreservationRatio(
  preservationPct: number,
  capBonusPct = 0,
  disabled = false
): number {
  if (disabled) return 0;
  const cap = Math.max(0, BASE_PRESERVATION_CAP_PCT + capBonusPct);
  return Math.max(0, Math.min(cap, preservationPct)) / 100;
}

/**
 * Clamps doubling multiplier `1 + clamp(doublingPct, 0, 100) / 100`.
 */
export function effectiveDoublingMultiplier(doublingPct: number, disabled = false): number {
  if (disabled) return 1;
  const clamped = Math.max(0, Math.min(100, doublingPct));
  return 1 + clamped / 100;
}

/**
 * Exact `PetManager.prototype.rollForSkillPet` expectation (supports standard skills, `Ty` pool scaling, and Farming).
 */
export function computeSkillPetExpectation(params: {
  intervalMs: number;
  virtualLevel: number;
  petLocationChancePct: number;
  masteryPoolProgressPct?: number;
  scaleWithMasteryPool?: boolean;
  isFarming?: boolean;
}): { probPerAction: number; expectedActions: number } {
  let effectiveInterval = Math.max(MIN_ACTION_INTERVAL_MS, params.intervalMs);
  if (params.scaleWithMasteryPool && params.masteryPoolProgressPct !== undefined) {
    effectiveInterval *= 1 + Math.max(0, params.masteryPoolProgressPct) / 100;
  }
  const levelFactor = Math.max(1, params.virtualLevel);
  const bonus = 1 + Math.max(0, params.petLocationChancePct) / 100;
  // PetManager uses (intervalMs/1000)*lvl/250000 for standard skills; Farming passes plot.growthTime (seconds)
  // to (growthSec * lvl) / 25000000.
  const intervalSec = effectiveInterval / 1000;
  const chancePct = params.isFarming
    ? ((intervalSec * levelFactor) / 25_000_000) * bonus
    : ((intervalSec * levelFactor) / 250_000) * bonus;
  const probPerAction = Math.max(0, Math.min(1, chancePct / 100));
  return { probPerAction, expectedActions: 1 / probPerAction };
}

/**
 * Expected additional events for a mutually exclusive weighted table, conditional
 * on the still-missing IDs. Each event pays a fixed stack, optionally doubled.
 * Only whole, guaranteed future opportunities may be prepaid; past failures are
 * already reflected in the missing set. The caller must establish the draw law.
 */
export function expectedCollectionEvents(
  probabilities: readonly number[],
  { bankedOpens = 0, copies = 1, doubleChance = 0, prepaidEvents = 0 } = {},
): number | undefined {
  if (!probabilities.length) return 0;
  if (!Number.isSafeInteger(copies) || copies < 1 || !(doubleChance >= 0 && doubleChance <= 1) ||
    !Number.isSafeInteger(bankedOpens) || bankedOpens < 0 ||
    !Number.isSafeInteger(prepaidEvents) || prepaidEvents < 0) return undefined;
  let total = 0;
  for (const p of probabilities) {
    if (!(p > 0 && p <= 1)) return undefined;
    total += p;
  }
  if (total > 1 + Number.EPSILON * probabilities.length) return undefined;

  // Avoid exponential work on long tables. The Poisson integral has the same
  // mean as single draws, but cannot substitute for discrete prepaid batches.
  if (probabilities.length > 14) {
    if (bankedOpens || prepaidEvents || copies !== 1 || doubleChance) return undefined;
    const upper = (Math.log(probabilities.length) + 24) / Math.min(...probabilities);
    const steps = 256;
    let integral = 0;
    for (let i = 1; i < steps; i++) {
      const u = i / steps;
      const time = upper * u * u;
      let cdf = 1;
      for (const p of probabilities) cdf *= -Math.expm1(-p * time);
      integral += (i % 2 ? 4 : 2) * (1 - cdf) * 2 * upper * u;
    }
    return integral / (3 * steps);
  }

  // For each nonempty subset S, P(no hit on S in one event) is the
  // probability-generating function of the stack size at 1 - sum(p_i in S).
  // Sum that geometric tail over time, then use inclusion-exclusion over S.
  let expected = 0;
  function visit(start: number, mass: number, sign: number): void {
    for (let i = start; i < probabilities.length; i++) {
      const subset = Math.min(1, mass + probabilities[i]!);
      const logMiss = Math.log1p(-subset);
      const hit = -Math.expm1(copies * logMiss);
      const eventHit = hit * (1 + doubleChance * (1 - hit));
      const afterBank = bankedOpens ? Math.exp(logMiss * bankedOpens) : 1;
      const afterPrepaid = prepaidEvents ? Math.exp(Math.log1p(-Math.min(1, eventHit)) * prepaidEvents) : 1;
      expected += sign * afterBank * afterPrepaid / eventHit;
      visit(i + 1, subset, -sign);
    }
  }
  visit(0, 0, 1);
  return Math.max(0, expected);
}

/** Mean opens for a valid single-selection table of missing rewards. */
export function computeCouponCollectorOpens(itemProbs: readonly number[]): { expectedOpens: number } {
  const expectedOpens = expectedCollectionEvents(itemProbs);
  if (expectedOpens === undefined) throw new RangeError("Invalid mutually exclusive reward probabilities");
  return { expectedOpens };
}

/**
 * Exact `Character.prototype.computeHitchance`.
 */
export function computeHitChance(accuracy: number, targetEvasion: number): number {
  if (targetEvasion <= 0) return 1;
  if (accuracy <= 0) return 0;
  if (accuracy < targetEvasion) {
    return Math.max(0, Math.min(1, (0.5 * accuracy) / targetEvasion));
  }
  return Math.max(0, Math.min(1, 1 - (0.5 * targetEvasion) / accuracy));
}

/**
 * Combat triangle damage multiplier for Normal vs. Hardcore modes.
 */
export function combatTriangleMultiplier(
  attacker: "melee" | "ranged" | "magic",
  defender: "melee" | "ranged" | "magic" | "random",
  isHardcore: boolean
): number {
  if (defender === "random" || attacker === defender) {
    return 1;
  }
  const strong =
    (attacker === "melee" && defender === "ranged") ||
    (attacker === "ranged" && defender === "magic") ||
    (attacker === "magic" && defender === "melee");

  if (strong) {
    return isHardcore ? 1.15 : 1.1;
  }
  return 0.75;
}

/**
 * Combat triangle damage-reduction multiplier applied to player DR before clamping.
 */
export function combatTriangleDrMultiplier(
  playerStyle: "melee" | "ranged" | "magic",
  enemyStyle: "melee" | "ranged" | "magic" | "random",
  isHardcore: boolean
): number {
  if (enemyStyle === "random" || playerStyle === enemyStyle) {
    return 1;
  }
  if (playerStyle === "melee") {
    return enemyStyle === "ranged" ? 1.25 : isHardcore ? 0.5 : 0.75;
  }
  if (playerStyle === "ranged") {
    return enemyStyle === "magic" ? 1.25 : isHardcore ? 0.75 : 0.95;
  }
  return enemyStyle === "melee" ? 1.25 : isHardcore ? 0.75 : 0.85;
}

/**
 * Thieving expected seconds per successful pickpocket when automatically continuing after a stun.
 */
export function evaluateThievingCycleSeconds(params: {
  actionIntervalMs: number;
  stunIntervalMs: number;
  stealth: number;
  npcPerception: number;
  stunAvoidancePct?: number;
}): { successRate: number; expectedSecondsPerSuccess: number } {
  const successRate = Math.max(
    0.01,
    Math.min(1, (100 + params.stealth) / (100 + Math.max(0, params.npcPerception)))
  );
  const stunChance = Math.max(0, Math.min(1, 1 - (params.stunAvoidancePct ?? 0) / 100));
  const actionSec = params.actionIntervalMs / 1000;
  const stunTicks = Math.floor(params.stunIntervalMs / TICK_INTERVAL_MS);
  // The next attempt consumes its first action tick on the final stun tick.
  const stunWaitSec = Math.max(0, stunTicks - 1) * TICK_INTERVAL_MS / 1000;
  const expectedSecondsPerSuccess = (actionSec + (1 - successRate) * stunChance * stunWaitSec) / successRate;
  return { successRate, expectedSecondsPerSuccess };
}

/** Skill/mastery levels require XP strictly above the table; fixed positive awards only. */
export function awardsToExceed(current: number, threshold: number, gain: number): number {
  if (current > threshold) return 0;
  const whole = Math.floor((threshold - current) / gain);
  // Division can round a nearly integral quotient up; check the credited XP itself.
  return current + whole * gain > threshold ? whole : whole + 1;
}

/** Add the means of non-overlapping work; independence is not required. */
export function sumRngHours(parts: readonly ExpectedHours[]): ExpectedHours {
  let expectedHours = 0;
  for (const part of parts) expectedHours += part.expectedHours;
  return { expectedHours };
}

/** Earned level from raw XP. Even fractional excess counts; equality does not. */
export function xpToLevel(xp: number, cap = BASE_GAME_SKILL_CAP): number {
  let lo = 1;
  let hi = Math.min(cap, XP_TABLE.length - 1);
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (XP_TABLE[mid]! < xp) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Expected Mastery Pool XP per action from Mastery Token drops.
 * `SkillWithMastery.masteryTokenChance` is `(unlocked / 185) * (1 + offItemChance / 100)` percent,
 * rolled once per action regardless of interval; each token is worth 0.1% of the base pool cap.
 */
export function masteryTokenPoolXpPerAction(params: {
  /** Live `masteryTokenChance` (%), already scaled to the simulated off-item chance; replaces the estimate below. */
  chancePct?: number;
  realmUnlockedActions: number;
  offItemChancePct: number;
  baseMasteryPoolCap: number;
  flatMasteryTokens?: number;
}): number {
  const chancePct = params.chancePct ?? (params.realmUnlockedActions / 185) * (1 + params.offItemChancePct / 100);
  const tokens = 1 + (params.flatMasteryTokens ?? 0);
  return (chancePct / 100) * tokens * (params.baseMasteryPoolCap * 0.001);
}
