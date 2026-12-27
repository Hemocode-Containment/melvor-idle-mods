/**
 * Version-controlled recipes for the synthetic Melvor Idle v1.3.1 checkpoint saves
 * committed under `fixtures/saves/`.
 *
 * This module is plain data plus tiny helpers only: it is imported by the browser
 * capture IIFE (`generate.ts`), by the Node-only replay tooling (`replay.ts`,
 * `read.ts`) and by tests, so it must never import Node built-ins or touch `game`.
 */
export type CheckpointId = "fresh" | "economy" | "combat";

export const CHECKPOINT_IDS: readonly CheckpointId[] = ["fresh", "economy", "combat"];

/**
 * In-game character names. Every checkpoint carries the same name in its header
 * (`header.characterName`) and body (`characterName`), and each name maps to exactly one id.
 */
export const CHECKPOINT_NAMES: Readonly<Record<CheckpointId, string>> = {
  fresh: "Cape Fresh",
  economy: "Cape Economy",
  combat: "Cape Combat",
};

export function isCheckpointId(value: unknown): value is CheckpointId {
  return typeof value === "string" && (CHECKPOINT_IDS as readonly string[]).includes(value);
}

/** Returns the checkpoint id whose character name is exactly `name`, or undefined. */
export function checkpointIdForName(name: string): CheckpointId | undefined {
  return CHECKPOINT_IDS.find((id) => CHECKPOINT_NAMES[id] === name);
}

/** Melvor save format version produced and accepted by every checkpoint. */
export const CHECKPOINT_SAVE_VERSION = 131;

// ---------------------------------------------------------------------------
// Recipe inputs. Everything below is version-controlled frozen plain data that
// `generate.ts` applies inside the live game; nothing here touches `game`.
// ---------------------------------------------------------------------------

function freezeDeep<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const nested of Object.values(value as Record<string, unknown>)) freezeDeep(nested);
    Object.freeze(value);
  }
  return value;
}

/** Melvor release every checkpoint is generated in (the page's `gameVersion`). */
export const CHECKPOINT_GAME_VERSION = "v1.3.1";

/** Zero-based save slot that disposable checkpoint characters must occupy. */
export const CHECKPOINT_SLOT = 7;

export const CHECKPOINT_GAMEMODE_ID = "melvorD:Standard";

/** Header `activeNamespaces` of a v1.3.1 character on an account owning every expansion. */
export const LIVE_ACTIVE_NAMESPACES: readonly string[] = freezeDeep([
  "melvorBaseGame",
  "melvorTrue",
  "melvorD",
  "melvorF",
  "melvorBirthday2023",
  "melvorAprilFools2024",
  "melvorTotH",
  "melvorAoD",
  "melvorItA",
]);

/**
 * Un-modded namespaces that must be exactly the header's `activeNamespaces`
 * (compared as a set) when a checkpoint is generated. Recorded from the live
 * signed-in game: expansion content is account-level, so the same set is active
 * on every character (Standard mode does not narrow it).
 */
export const CHECKPOINT_NAMESPACES: Readonly<Record<CheckpointId, readonly string[]>> = freezeDeep({
  fresh: LIVE_ACTIVE_NAMESPACES,
  economy: LIVE_ACTIVE_NAMESPACES,
  combat: LIVE_ACTIVE_NAMESPACES,
});

export interface RecipeBankEntry {
  readonly itemId: string;
  readonly quantity: number;
}

export interface RecipeEquipEntry {
  readonly itemId: string;
  readonly slotId: string;
}

export interface FreshEquipmentEntry {
  readonly set: number;
  readonly slotId: string;
  readonly itemId: string;
}

export interface FreshBaseline {
  /** Character-creation skill levels: Hitpoints 10, every other base skill 1. */
  readonly skillLevels: Readonly<Record<string, number>>;
  readonly gp: number;
  readonly bank: readonly RecipeBankEntry[];
  readonly equipment: readonly FreshEquipmentEntry[];
}

/**
 * Starting state observed after skipping Tutorial Island on a new Standard character.
 */
export const FRESH_BASELINE: FreshBaseline = freezeDeep<FreshBaseline>({
  skillLevels: {
    "melvorD:Attack": 1,
    "melvorD:Strength": 1,
    "melvorD:Defence": 1,
    "melvorD:Hitpoints": 10,
    "melvorD:Ranged": 1,
    "melvorD:Magic": 1,
    "melvorD:Prayer": 1,
    "melvorD:Slayer": 1,
    "melvorD:Woodcutting": 1,
    "melvorD:Fishing": 1,
    "melvorD:Firemaking": 1,
    "melvorD:Cooking": 1,
    "melvorD:Mining": 1,
    "melvorD:Smithing": 1,
    "melvorD:Thieving": 1,
    "melvorD:Farming": 1,
    "melvorD:Fletching": 1,
    "melvorD:Crafting": 1,
    "melvorD:Runecrafting": 1,
    "melvorD:Herblore": 1,
    "melvorD:Agility": 1,
    "melvorD:Summoning": 1,
    "melvorD:Astrology": 1,
    "melvorD:Township": 1,
  },
  gp: 0,
  bank: [],
  equipment: [],
});

export interface RecipeTownBuilding {
  readonly buildingId: string;
  readonly biomeId: string;
}

export interface RecipeTownship {
  /** Town Hall id; the checkpoint must end with none built in any biome. */
  readonly townHallId: string;
  readonly expectedPopulation: number;
  readonly seasonId: string;
  readonly health: number;
  /** Worship id that means "no worship"; the town must have been created without one. */
  readonly noWorshipId: string;
  /** Building efficiency on the game's 0–100 scale. */
  readonly efficiency: number;
  /** Highest tier to fill in each biome; its lower tiers retain their counts. */
  readonly buildings: readonly RecipeTownBuilding[];
}

export interface EconomyRecipe {
  readonly levels: Readonly<Record<string, number>>;
  readonly gp: number;
  readonly bank: readonly RecipeBankEntry[];
  readonly township: RecipeTownship;
}

/** Midgame Thieving character eligible for its first Town Hall (25M GP is deliberately short of 100M). */
export const ECONOMY_RECIPE: EconomyRecipe = freezeDeep<EconomyRecipe>({
  levels: {
    "melvorD:Thieving": 77,
    "melvorD:Township": 80,
    "melvorD:Woodcutting": 60,
    "melvorD:Mining": 60,
    "melvorD:Smithing": 60,
    "melvorD:Fishing": 60,
    "melvorD:Cooking": 60,
    "melvorD:Hitpoints": 60,
    "melvorD:Attack": 50,
    "melvorD:Strength": 50,
    "melvorD:Defence": 50,
  },
  gp: 25_000_000,
  bank: [{ itemId: "melvorD:Lobster", quantity: 500 }],
  township: {
    townHallId: "melvorF:Town_Hall",
    expectedPopulation: 126_035,
    seasonId: "melvorF:Spring",
    health: 100,
    noWorshipId: "melvorD:None",
    efficiency: 100,
    buildings: [
      { buildingId: "melvorF:Large_Cottage", biomeId: "melvorF:Grasslands" },
      { buildingId: "melvorF:Gardens", biomeId: "melvorF:Grasslands" },
      { buildingId: "melvorF:Tavern", biomeId: "melvorF:Grasslands" },
      { buildingId: "melvorF:Large_Cottage", biomeId: "melvorF:Arid_Plains" },
      { buildingId: "melvorF:Large_Cottage", biomeId: "melvorF:Snowlands" },
      { buildingId: "melvorF:Tavern", biomeId: "melvorF:Snowlands" },
    ],
  },
});

export interface CombatRecipe {
  readonly levels: Readonly<Record<string, number>>;
  readonly gp: number;
  readonly bank: readonly RecipeBankEntry[];
  /** Equipment set index that receives `equipment`; everything else stays in the bank. */
  readonly equipmentSet: number;
  readonly equipment: readonly RecipeEquipEntry[];
  /** Base-game dungeons in unlock order. One clear unless its source needs more. */
  readonly dungeonIds: readonly string[];
  readonly extraDungeonClears: Readonly<Record<string, number>>;
  readonly eventMapPurchaseId: string;
  readonly ringContainerId: string;
  readonly ringShardId: string;
  readonly essenceSourceId: string;
  readonly staffSourceId: string;
  /** Passive equipment slot that the recorded clears must unlock. */
  readonly passiveSlotId: string;
  /** One-time dungeon rewards that were opened (consumed) and must not remain in the bank. */
  readonly openedRewardIds: readonly string[];
  /** Bank item whose upgrade inputs were consumed; the costs are read live from the game. */
  readonly upgradedItemId: string;
}

/** Late-game combat character with gear for bleed and elemental tests. */
export const COMBAT_RECIPE: CombatRecipe = freezeDeep<CombatRecipe>({
  levels: {
    "melvorD:Attack": 99,
    "melvorD:Strength": 99,
    "melvorD:Defence": 99,
    "melvorD:Hitpoints": 99,
    "melvorD:Ranged": 99,
    "melvorD:Magic": 99,
    "melvorD:Prayer": 99,
    "melvorD:Slayer": 99,
    "melvorD:Fishing": 90,
    "melvorD:Cooking": 90,
    "melvorD:Runecrafting": 90,
  },
  gp: 100_000_000,
  bank: [
    { itemId: "melvorD:Sunset_Rapier", quantity: 1 },
    { itemId: "melvorF:Elder_Crown", quantity: 1 },
    { itemId: "melvorF:Staff_of_Air", quantity: 1 },
    { itemId: "melvorF:Burning_Madness_Ring", quantity: 1 },
    { itemId: "melvorF:Shield_Of_Magic_Power", quantity: 1 },
    { itemId: "melvorD:Shark", quantity: 1_000 },
    { itemId: "melvorD:Air_Rune", quantity: 10_000 },
    { itemId: "melvorD:Mind_Rune", quantity: 10_000 },
    { itemId: "melvorF:Climbing_Boots", quantity: 1 },
    { itemId: "melvorF:Blazing_Lantern", quantity: 1 },
  ],
  equipmentSet: 0,
  equipment: [
    { itemId: "melvorD:Sunset_Rapier", slotId: "melvorD:Weapon" },
    { itemId: "melvorF:Elder_Crown", slotId: "melvorD:Helmet" },
  ],
  dungeonIds: [
    "melvorD:Chicken_Coop",
    "melvorD:Undead_Graveyard",
    "melvorD:Spider_Forest",
    "melvorD:Frozen_Cove",
    "melvorD:Deep_Sea_Ship",
    "melvorD:Volcanic_Cave",
    "melvorD:Bandit_Base",
    "melvorD:Hall_of_Wizards",
    "melvorF:Air_God_Dungeon",
    "melvorF:Water_God_Dungeon",
    "melvorF:Earth_God_Dungeon",
    "melvorF:Fire_God_Dungeon",
    "melvorF:Dragons_Den",
    "melvorF:Miolite_Caves",
    "melvorF:Infernal_Stronghold",
    "melvorF:Into_the_Mist",
    "melvorF:Impending_Darkness",
  ],
  extraDungeonClears: {
    // Infernal Stronghold requires 100 Volcanic Cave clears.
    "melvorD:Volcanic_Cave": 99,
    // Each Water God Dungeon clear yields 95 undoubled Water Shards. Ten
    // Water Chests cost 1,000 shards for ten consumed Warlock Rings.
    "melvorF:Water_God_Dungeon": 10,
  },
  eventMapPurchaseId: "melvorF:Map_To_The_Unhallowed_Wasteland",
  ringContainerId: "melvorF:Water_Chest",
  ringShardId: "melvorF:Water_Shard",
  essenceSourceId: "melvorF:CursedLich",
  staffSourceId: "melvorF:Fairy",
  passiveSlotId: "melvorD:Passive",
  openedRewardIds: ["melvorD:Pirate_Booty"],
  upgradedItemId: "melvorF:Burning_Madness_Ring",
});
