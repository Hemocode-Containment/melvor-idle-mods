import { inflateSync } from "node:zlib";
import { base64ToBytes, bytesToBase64 } from "./base64.ts";
import {
  BinaryReader,
  NamespaceTable,
  readBank,
  readCharacterBase,
  readEquipmentSets,
  readModifierValues,
  readOptional,
  readOptionalNs,
  readTimer,
  setSafeProperty,
} from "./binary-reader.ts";
import type {
  BankState,
  CharacterBaseState,
  EquipmentSetState,
  ModifierValueEntry,
  TimerState,
} from "./binary-reader.ts";
import {
  AGILITY_STATS,
  ALT_MAGIC_STATS,
  ARCHAEOLOGY_STATS,
  ASTROLOGY_STATS,
  COMBAT_AREA_TYPES,
  COMBAT_STATS,
  COOKING_STATS,
  CORRUPTION_STATS,
  CRAFTING_STATS,
  CURRENCY_STATS,
  FARMING_STATS,
  FIREMAKING_STATS,
  FISHING_STATS,
  FLETCHING_STATS,
  GENERAL_STATS,
  HARVESTING_STATS,
  HERBLORE_STATS,
  ITEM_STATS,
  MINING_STATS,
  MONSTER_STATS,
  PRAYER_STATS,
  RAID_STATS,
  RUNECRAFTING_STATS,
  SHOP_STATS,
  SKILL_CURRENCY_STATS,
  SLAYER_STATS,
  SMITHING_STATS,
  SUMMONING_STATS,
  THIEVING_STATS,
  TOWNSHIP_STATS,
  CARTOGRAPHY_STATS,
  WOODCUTTING_STATS,
  resolveStatName,
} from "./enums.ts";
import type { StatEnumTable } from "./enums.ts";
import { decodeModEntry } from "./mod-payload.ts";
import type { DecodedModEntry } from "./mod-payload.ts";
import { readSkillsSection } from "./skills-parser.ts";
import type { ParsedSkillEntry } from "./skills-parser.ts";

export const SUPPORTED_SAVE_VERSION = 131;

export interface ParseOptions {
  bestEffort?: boolean;
  decodeNestedMods?: boolean;
  includeRawMods?: boolean;
}

export interface SaveDiagnostics {
  compressedChars: number;
  decompressedBytes: number;
  headerBytes: number;
  bodyBytes: number;
  bytesConsumed: number;
  exactEofMatch: boolean;
  warnings: string[];
  trailingBytesBase64?: string;
}

export interface ParsedMelvorSave {
  header: {
    saveVersion: number;
    saveName: string;
    gameMode: string;
    skillLevel: number;
    gp: number;
    activeTraining: boolean;
    activeTrainingName?: string;
    tickTime: number;
    saveTime: number;
    activeNamespaces: string[];
    customNamespaces: string[];
    mods?: {
      profileId: string;
      profileName: string;
      mods: number[];
    };
    namespaces: Record<string, Record<string, number>>;
  };
  tickTime: number;
  saveTime: number;
  activeAction?: string;
  pausedAction?: string;
  paused: boolean;
  merchantsPermitRead: boolean;
  gameMode: string;
  characterName: string;
  bank: BankState;
  combat: {
    player: {
      character: CharacterBaseState;
      meleeType?: string;
      rangedType?: string;
      magicType?: string;
      prayerPoints: number;
      equipmentSet: number;
      equipmentSets: EquipmentSetState[];
      foodSlot: number;
      maxFoodSlot: number;
      foodSlots: Record<string, number>;
      summoningTimer: TimerState;
      soulPoints: number;
      unholyPrayerMultiplier: number;
    };
    enemy: {
      character: CharacterBaseState;
      state: number;
      attackType: number;
      enemy?: string;
      damageType?: string;
    };
    fightInProgress: boolean;
    fightTimer: TimerState;
    combatActive: boolean;
    combatPassives: Record<string, boolean>;
    combatArea?: {
      areaType: number;
      areaTypeName: string;
      area: string;
    };
    combatAreaProgress: number;
    monster?: string;
    combatPaused: boolean;
    loot: Record<string, number>;
    slayer: {
      taskActive: boolean;
      task?: string;
      left: number;
      extended: boolean;
      category?: string;
      categories: Record<string, number>;
      timer: TimerState;
      realm: string;
    };
    event: {
      active?: string;
      passives: string[];
      passivesSelected: string[];
      dungeonLength: number;
      activeEventAreas: Record<string, number>;
      progress: number;
      dungeonCompletions: Record<string, number>;
      strongholdTier: number;
    };
  };
  goblinRaid: {
    player: {
      character: CharacterBaseState;
      meleeType?: string;
      rangedType?: string;
      magicType?: string;
      prayerPoints: number;
      equipmentSet: number;
      equipmentSets: EquipmentSetState[];
      foodSlot: number;
      maxFoodSlot: number;
      foodSlots: Record<string, number>;
      summoningTimer: TimerState;
      soulPoints: number;
      unholyPrayerMultiplier: number;
      altAttacks: Record<string, string[]>;
    };
    enemy: {
      character: CharacterBaseState;
      state: number;
      attackType: number;
      enemy?: string;
      goblin?: {
        name: string;
        hitpoints: number;
        attack: number;
        strength: number;
        defence: number;
        ranged: number;
        magic: number;
        attackType: number;
        image: number;
        passives: string[];
        corruption: number;
      };
    };
    fightInProgress: boolean;
    fightTimer: TimerState;
    combatActive: boolean;
    combatPassives: Record<string, boolean>;
    playerModifiers: Record<string, ModifierValueEntry>;
    enemyModifiers: Record<string, ModifierValueEntry>;
    state: number;
    difficulty: number;
    bank: BankState;
    wave: number;
    waveProgress: number;
    killCount: number;
    startTimestamp: number;
    ownedCrateItems: string[];
    randomModifiers: Record<string, ModifierValueEntry>;
    selectedPositiveModifier: boolean;
    items: {
      weapons: Record<string, { quantity: number; alt: boolean }>;
      armour: Record<string, { quantity: number; alt: boolean }>;
      ammo: Record<string, { quantity: number; alt: boolean }>;
      runes: Record<string, { quantity: number; alt: boolean }>;
      foods: Record<string, { quantity: number; alt: boolean }>;
      passives: Record<string, { quantity: number; alt: boolean }>;
    };
    itemCategory: number;
    posMods: number;
    negMods: number;
    paused: boolean;
    histories: Array<{
      skills: number[];
      equipment: string[];
      ammo: number;
      inventories: Record<string, number>;
      food: string;
      foodQuantity: number;
      wave: number;
      kills: number;
      time: number;
      coins: number;
      difficulty: number;
    }>;
  };
  minibar: Record<string, string[]>;
  pets: string[];
  shop: {
    itemsPurchased: Record<string, number>;
    purchaseQuantity: number;
  };
  itemCharges: Record<string, number>;
  tutorial: {
    complete: boolean;
    currentStage?: string;
    currentStageClaimed?: boolean;
    tasks?: number[];
  };
  potions: {
    active: Record<string, { item: string; charges: number }>;
    autoReuse: string[];
  };
  stats: {
    woodcutting: Record<string, number>;
    fishing: Record<string, number>;
    firemaking: Record<string, number>;
    cooking: Record<string, number>;
    mining: Record<string, number>;
    smithing: Record<string, number>;
    attack: Record<string, number>;
    strength: Record<string, number>;
    defence: Record<string, number>;
    hitpoints: Record<string, number>;
    thieving: Record<string, number>;
    farming: Record<string, number>;
    ranged: Record<string, number>;
    fletching: Record<string, number>;
    crafting: Record<string, number>;
    runecrafting: Record<string, number>;
    magic: Record<string, number>;
    prayer: Record<string, number>;
    slayer: Record<string, number>;
    herblore: Record<string, number>;
    agility: Record<string, number>;
    summoning: Record<string, number>;
    items: Record<string, Record<string, number>>;
    monsters: Record<string, Record<string, number>>;
    general: Record<string, number>;
    combat: Record<string, number>;
    goblinRaid: Record<string, number>;
    astrology: Record<string, number>;
    shop: Record<string, number>;
    township: Record<string, number>;
    cartography: Record<string, number>;
    archaeology: Record<string, number>;
    corruption: Record<string, number>;
    harvesting: Record<string, number>;
  };
  settings: Record<string, unknown>;
  news: string[];
  lastLoadedGameVersion: string;
  scheduledPushNotifications: Array<{
    id: string;
    startDate: number;
    endDate: number;
    notificationType: number;
    platform: string;
  }>;
  skills: Record<string, ParsedSkillEntry>;
  mods: Record<string, DecodedModEntry>;
  completion: {
    visibleCompletion: string;
    birthdayCompletions: boolean[];
    clueHuntStep: number;
    areaCompletions: Record<string, number>;
    strongholdCompletions: Record<string, number>;
  };
  keyBindings: Record<
    string,
    Array<{
      key: string;
      alt: boolean;
      ctrl: boolean;
      meta: boolean;
      shift: boolean;
    } | null>
  >;
  currencies: Record<
    string,
    {
      quantity: number;
      stats: Record<string, number>;
      skillStats: Record<string, Record<string, number>>;
    }
  >;
  levelCapIncreases: {
    byRealm: Record<string, { given: string[]; increases: string[] }>;
    selected: string[];
    bought: number;
    abyssalBought: number;
  };
  realm: string;
  diagnostics: SaveDiagnostics;
}

function readNamedStatMap(reader: BinaryReader, table: StatEnumTable): Record<string, number> {
  return reader.getRecord(
    (k) => resolveStatName(table, k.getUint32()),
    (v) => v.getFloat64()
  );
}

function readRaidItemMap(
  reader: BinaryReader,
  ns: NamespaceTable
): Record<string, { quantity: number; alt: boolean }> {
  return reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => ({
      quantity: v.getUint32(),
      alt: v.getBoolean(),
    })
  );
}

function readSettings(reader: BinaryReader, ns: NamespaceTable): Record<string, unknown> {
  return {
    continueIfBankFull: reader.getBoolean(),
    continueThievingOnStun: reader.getBoolean(),
    autoRestartDungeon: reader.getBoolean(),
    autoCloudSave: reader.getBoolean(),
    darkMode: reader.getBoolean(),
    showGPNotifications: reader.getBoolean(),
    enableAccessibility: reader.getBoolean(),
    showEnemySkillLevels: reader.getBoolean(),
    showCloseConfirmations: reader.getBoolean(),
    hideThousandsSeperator: reader.getBoolean(),
    showVirtualLevels: reader.getBoolean(),
    showSaleConfirmations: reader.getBoolean(),
    showShopConfirmations: reader.getBoolean(),
    pauseOnUnfocus: reader.getBoolean(),
    showCombatMinibar: reader.getBoolean(),
    showCombatMinibarCombat: reader.getBoolean(),
    showSkillingMinibar: reader.getBoolean(),
    useCombinationRunes: reader.getBoolean(),
    enableAutoSlayer: reader.getBoolean(),
    showItemNotifications: reader.getBoolean(),
    useSmallLevelUpNotifications: reader.getBoolean(),
    useDefaultBankBorders: reader.getBoolean(),
    defaultToCurrentEquipSet: reader.getBoolean(),
    hideMaxLevelMasteries: reader.getBoolean(),
    showMasteryCheckpointConfirmations: reader.getBoolean(),
    enableOfflinePushNotifications: reader.getBoolean(),
    enableFarmingPushNotifications: reader.getBoolean(),
    enableOfflineCombat: reader.getBoolean(),
    enableMiniSidebar: reader.getBoolean(),
    enableAutoEquipFood: reader.getBoolean(),
    enableAutoSwapFood: reader.getBoolean(),
    enablePerfectCooking: reader.getBoolean(),
    showCropDestructionConfirmations: reader.getBoolean(),
    showAstrologyMaxRollConfirmations: reader.getBoolean(),
    showQuantityInItemNotifications: reader.getBoolean(),
    showItemPreservationNotifications: reader.getBoolean(),
    showSlayerCoinNotifications: reader.getBoolean(),
    showEquipmentSetsInCombatMinibar: reader.getBoolean(),
    showBarsInCombatMinibar: reader.getBoolean(),
    showCombatStunNotifications: reader.getBoolean(),
    showCombatSleepNotifications: reader.getBoolean(),
    showSummoningMarkDiscoveryModals: reader.getBoolean(),
    enableCombatDamageSplashes: reader.getBoolean(),
    enableProgressBars: reader.getBoolean(),
    showTierIPotions: reader.getBoolean(),
    showTierIIPotions: reader.getBoolean(),
    showTierIIIPotions: reader.getBoolean(),
    showTierIVPotions: reader.getBoolean(),
    showNeutralAttackModifiers: reader.getBoolean(),
    defaultPageOnLoad: ns.resolveId(reader.getUint16()),
    formatNumberSetting: reader.getUint8(),
    bankSortOrder: reader.getUint8(),
    colourBlindMode: reader.getUint8(),
    enableEyebleachMode: reader.getBoolean(),
    enableQuickConvert: reader.getBoolean(),
    showLockedTownshipBuildings: reader.getBoolean(),
    useNewNotifications: reader.getBoolean(),
    notificationHorizontalPosition: reader.getUint8(),
    notificationDisappearDelay: reader.getUint8(),
    showItemNamesInNotifications: reader.getBoolean(),
    importanceSummoningMarkFound: reader.getBoolean(),
    importanceErrorMessages: reader.getBoolean(),
    enableScrollableBankTabs: reader.getBoolean(),
    showWikiLinks: reader.getBoolean(),
    disableHexGridOutsideSight: reader.getBoolean(),
    mapTextureQuality: reader.getUint8(),
    enableMapAntialiasing: reader.getBoolean(),
    showSkillXPNotifications: reader.getBoolean(),
    backgroundImage: reader.getInt8(),
    superDarkMode: reader.getBoolean(),
    showExpansionBackgroundColours: reader.getBoolean(),
    showCombatAreaWarnings: reader.getBoolean(),
    useCompactNotifications: reader.getBoolean(),
    useLegacyNotifications: reader.getBoolean(),
    useCat: reader.getBoolean(),
    throttleFrameRateOnInactivity: reader.getBoolean(),
    cartographyFrameRateCap: reader.getUint16(),
    toggleBirthdayEvent: reader.getBoolean(),
    toggleDiscordRPC: reader.getBoolean(),
    genericArtefactAllButOne: reader.getBoolean(),
    hiddenMasteryNamespaces: reader.getArray((r) => r.getString()),
    enableDoubleClickEquip: reader.getBoolean(),
    enableDoubleClickOpen: reader.getBoolean(),
    enableDoubleClickBury: reader.getBoolean(),
    showAbyssalPiecesNotifications: reader.getBoolean(),
    showAbyssalSlayerCoinNotifications: reader.getBoolean(),
    enablePermaCorruption: reader.getBoolean(),
    showAPNextToShopSidebar: reader.getBoolean(),
    showASCNextToSlayerSidebar: reader.getBoolean(),
    sidebarLevels: reader.getUint8(),
    showAbyssalXPNotifications: reader.getBoolean(),
    showSPNextToPrayerSidebar: reader.getBoolean(),
    enableStickyBankTabs: reader.getBoolean(),
    useLegacyRealmSelection: reader.getBoolean(),
    showOpacityForSkillNavs: reader.getBoolean(),
    bankFilterShowAll: reader.getBoolean(),
    bankFilterShowDemo: reader.getBoolean(),
    bankFilterShowFull: reader.getBoolean(),
    bankFilterShowTotH: reader.getBoolean(),
    bankFilterShowAoD: reader.getBoolean(),
    bankFilterShowItA: reader.getBoolean(),
    bankFilterShowDamageReduction: reader.getBoolean(),
    bankFilterShowAbyssalResistance: reader.getBoolean(),
    bankFilterShowNormalDamage: reader.getBoolean(),
    bankFilterShowAbyssalDamage: reader.getBoolean(),
    bankFilterShowSkillXP: reader.getBoolean(),
    bankFilterShowAbyssalXP: reader.getBoolean(),
    alwaysShowRealmSelectAgility: reader.getBoolean(),
    enableSwipeSidebar: reader.getBoolean(),
  };
}

export function decompressSaveString(rawInput: string): {
  trimmed: string;
  decompressed: Uint8Array;
} {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    throw new Error("Save input is empty.");
  }
  const compressed = base64ToBytes(trimmed);
  if (compressed.length === 0) {
    throw new Error("Failed to decode Base64 save string.");
  }
  let inflated: Uint8Array;
  try {
    inflated = inflateSync(compressed);
  } catch (err) {
    throw new Error(
      `Failed to zlib-inflate save string (must be a Melvor Idle v1.3.1 binary save): ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
  return {
    trimmed,
    decompressed: new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength),
  };
}

export function parseMelvorSave(rawInput: string, options: ParseOptions = {}): ParsedMelvorSave {
  const bestEffort = options.bestEffort ?? false;
  const { trimmed, decompressed } = decompressSaveString(rawInput);
  const reader = new BinaryReader(decompressed);
  const warnings: string[] = [];

  reader.context = "magic";
  const magic = reader.getStaticString(6);
  if (magic !== "melvor") {
    throw new Error(`Not a Melvor Idle save string (expected magic "melvor", got ${JSON.stringify(magic)}).`);
  }

  reader.context = "header";
  const headerSize = reader.getUint32();
  const headerStart = reader.offset;
  const ns = NamespaceTable.readFrom(reader);

  const saveVersion = reader.getUint32();
  if (saveVersion !== SUPPORTED_SAVE_VERSION) {
    throw new Error(
      `Unsupported save version: ${saveVersion} (this parser strictly supports save version ${SUPPORTED_SAVE_VERSION} for Melvor Idle v1.3.1).`
    );
  }

  const headerSaveName = reader.getString();
  const headerGameMode = reader.getString();
  const headerSkillLevel = reader.getUint16();
  const headerGp = reader.getFloat64();
  const headerActiveTraining = reader.getBoolean();
  const headerActiveTrainingName = headerActiveTraining ? reader.getString() : undefined;
  const headerTickTime = reader.getFloat64();
  const headerSaveTime = reader.getFloat64();
  const headerActiveNamespaces = reader.getArray((r) => r.getString());
  const headerMods = readOptional(reader, (r) => ({
    profileId: r.getString(),
    profileName: r.getString(),
    mods: r.getArray((m) => m.getUint32()),
  }));

  if (reader.offset !== headerStart + headerSize) {
    const headerEnd = headerStart + headerSize;
    const msg = `Header size mismatch: consumed ${reader.offset - headerStart} byte(s), headerSize=${headerSize}`;
    if (!bestEffort) {
      throw new Error(msg);
    }
    if (headerEnd > decompressed.byteLength) {
      throw new RangeError(
        `${msg} (headerEnd ${headerEnd} exceeds decompressed length ${decompressed.byteLength}).`
      );
    }
    warnings.push(`${msg}; resetting offset to ${headerEnd} in best-effort mode.`);
    reader.offset = headerEnd;
  }

  reader.context = "body";
  const bodySize = reader.getUint32();
  const bodyStart = reader.offset;

  const tickTime = reader.getFloat64();
  const saveTime = reader.getFloat64();
  const activeAction = readOptionalNs(reader, ns);
  const pausedAction = readOptionalNs(reader, ns);
  const paused = reader.getBoolean();
  const merchantsPermitRead = reader.getBoolean();
  const gameMode = ns.resolveId(reader.getUint16());
  const characterName = reader.getString();

  reader.context = "bank";
  const bank = readBank(reader, ns);

  reader.context = "combat.player";
  const combatPlayer = {
    character: readCharacterBase(reader, ns),
    meleeType: readOptionalNs(reader, ns),
    rangedType: readOptionalNs(reader, ns),
    magicType: readOptionalNs(reader, ns),
    prayerPoints: reader.getUint32(),
    equipmentSet: reader.getUint16(),
    equipmentSets: readEquipmentSets(reader, ns),
    foodSlot: reader.getUint32(),
    maxFoodSlot: reader.getUint32(),
    foodSlots: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    summoningTimer: readTimer(reader),
    soulPoints: reader.getUint32(),
    unholyPrayerMultiplier: reader.getUint8(),
  };

  reader.context = "combat.enemy";
  const combatEnemy = {
    character: readCharacterBase(reader, ns),
    state: reader.getUint8(),
    attackType: reader.getUint8(),
    enemy: readOptionalNs(reader, ns),
    damageType: readOptionalNs(reader, ns),
  };

  reader.context = "combat.fight";
  const fightInProgress = reader.getBoolean();
  const fightTimer = readTimer(reader);
  const combatActive = reader.getBoolean();
  const combatPassives = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => v.getBoolean()
  );
  const combatArea = readOptional(reader, (r) => {
    const areaType = r.getUint8();
    return {
      areaType,
      areaTypeName: COMBAT_AREA_TYPES[areaType] ?? `Unknown(${areaType})`,
      area: ns.resolveId(r.getUint16()),
    };
  });
  const combatAreaProgress = reader.getUint32();
  const monster = readOptionalNs(reader, ns);
  const combatPaused = reader.getBoolean();
  const loot = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => v.getUint32()
  );

  reader.context = "combat.slayer";
  const slayer = {
    taskActive: reader.getBoolean(),
    task: readOptionalNs(reader, ns),
    left: reader.getUint32(),
    extended: reader.getBoolean(),
    category: readOptionalNs(reader, ns),
    categories: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    timer: readTimer(reader),
    realm: ns.resolveId(reader.getUint16()),
  };

  reader.context = "combat.event";
  const event = {
    active: readOptionalNs(reader, ns),
    passives: reader.getArray((r) => ns.resolveId(r.getUint16())),
    passivesSelected: reader.getArray((r) => ns.resolveId(r.getUint16())),
    dungeonLength: reader.getUint32(),
    activeEventAreas: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    progress: reader.getUint32(),
    dungeonCompletions: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    strongholdTier: reader.getUint8(),
  };

  reader.context = "goblinRaid.player";
  const raidPlayer = {
    character: readCharacterBase(reader, ns),
    meleeType: readOptionalNs(reader, ns),
    rangedType: readOptionalNs(reader, ns),
    magicType: readOptionalNs(reader, ns),
    prayerPoints: reader.getUint32(),
    equipmentSet: reader.getUint16(),
    equipmentSets: readEquipmentSets(reader, ns),
    foodSlot: reader.getUint32(),
    maxFoodSlot: reader.getUint32(),
    foodSlots: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    summoningTimer: readTimer(reader),
    soulPoints: reader.getUint32(),
    unholyPrayerMultiplier: reader.getUint8(),
    altAttacks: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (r) => r.getArray((a) => ns.resolveId(a.getUint16()))
    ),
  };

  reader.context = "goblinRaid.enemy";
  const raidEnemy = {
    character: readCharacterBase(reader, ns),
    state: reader.getUint8(),
    attackType: reader.getUint8(),
    enemy: readOptionalNs(reader, ns),
    goblin: readOptional(reader, (r) => ({
      name: r.getString(),
      hitpoints: r.getUint32(),
      attack: r.getUint32(),
      strength: r.getUint32(),
      defence: r.getUint32(),
      ranged: r.getUint32(),
      magic: r.getUint32(),
      attackType: r.getUint8(),
      image: r.getInt8(),
      passives: r.getArray((p) => ns.resolveId(p.getUint16())),
      corruption: r.getUint32(),
    })),
  };

  reader.context = "goblinRaid.state";
  const raidFightInProgress = reader.getBoolean();
  const raidFightTimer = readTimer(reader);
  const raidCombatActive = reader.getBoolean();
  const raidCombatPassives = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => v.getBoolean()
  );
  const raidPlayerModifiers = readModifierValues(reader, ns);
  const raidEnemyModifiers = readModifierValues(reader, ns);
  const raidState = reader.getUint8();
  const raidDifficulty = reader.getUint8();
  const raidBank = readBank(reader, ns);
  const raidWave = reader.getUint32();
  const raidWaveProgress = reader.getUint32();
  const raidKillCount = reader.getUint32();
  const raidStartTimestamp = reader.getFloat64();
  const raidOwnedCrateItems = reader.getArray((r) => ns.resolveId(r.getUint16()));
  const raidRandomModifiers = readModifierValues(reader, ns);
  const raidSelectedPositiveModifier = reader.getBoolean();
  const raidItems = {
    weapons: readRaidItemMap(reader, ns),
    armour: readRaidItemMap(reader, ns),
    ammo: readRaidItemMap(reader, ns),
    runes: readRaidItemMap(reader, ns),
    foods: readRaidItemMap(reader, ns),
    passives: readRaidItemMap(reader, ns),
  };
  const raidItemCategory = reader.getUint8();
  const raidPosMods = reader.getUint8();
  const raidNegMods = reader.getUint8();
  const raidPaused = reader.getBoolean();
  const raidHistories = reader.getArray((r) => ({
    skills: r.getArray((s) => s.getUint32()),
    equipment: r.getArray((e) => ns.resolveId(e.getUint16())),
    ammo: r.getUint32(),
    inventories: r.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    food: ns.resolveId(r.getUint16()),
    foodQuantity: r.getUint32(),
    wave: r.getUint32(),
    kills: r.getUint32(),
    time: r.getFloat64(),
    coins: r.getUint32(),
    difficulty: r.getUint8(),
  }));

  reader.context = "minibar";
  const minibar = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (r) => r.getArray((item) => ns.resolveId(item.getUint16()))
  );

  reader.context = "pets";
  const pets = reader.getArray((r) => ns.resolveId(r.getUint16()));

  reader.context = "shop";
  const shop = {
    itemsPurchased: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (v) => v.getUint32()
    ),
    purchaseQuantity: reader.getFloat64(),
  };

  reader.context = "itemCharges";
  const itemCharges = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => v.getUint32()
  );

  reader.context = "tutorial";
  const tutorialComplete = reader.getBoolean();
  const tutorial: ParsedMelvorSave["tutorial"] = { complete: tutorialComplete };
  if (!tutorialComplete) {
    const hasCurrentStage = reader.getBoolean();
    if (hasCurrentStage) {
      tutorial.currentStage = ns.resolveId(reader.getUint16());
      tutorial.currentStageClaimed = reader.getBoolean();
      tutorial.tasks = reader.getArray((r) => r.getUint8());
    }
  }

  reader.context = "potions";
  const potions = {
    active: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (r) => ({
        item: ns.resolveId(r.getUint16()),
        charges: r.getUint32(),
      })
    ),
    autoReuse: reader.getArray((r) => ns.resolveId(r.getUint16())),
  };

  reader.context = "stats";
  const stats = {
    woodcutting: readNamedStatMap(reader, WOODCUTTING_STATS),
    fishing: readNamedStatMap(reader, FISHING_STATS),
    firemaking: readNamedStatMap(reader, FIREMAKING_STATS),
    cooking: readNamedStatMap(reader, COOKING_STATS),
    mining: readNamedStatMap(reader, MINING_STATS),
    smithing: readNamedStatMap(reader, SMITHING_STATS),
    attack: readNamedStatMap(reader, COMBAT_STATS),
    strength: readNamedStatMap(reader, COMBAT_STATS),
    defence: readNamedStatMap(reader, COMBAT_STATS),
    hitpoints: readNamedStatMap(reader, COMBAT_STATS),
    thieving: readNamedStatMap(reader, THIEVING_STATS),
    farming: readNamedStatMap(reader, FARMING_STATS),
    ranged: readNamedStatMap(reader, COMBAT_STATS),
    fletching: readNamedStatMap(reader, FLETCHING_STATS),
    crafting: readNamedStatMap(reader, CRAFTING_STATS),
    runecrafting: readNamedStatMap(reader, RUNECRAFTING_STATS),
    magic: readNamedStatMap(reader, ALT_MAGIC_STATS),
    prayer: readNamedStatMap(reader, PRAYER_STATS),
    slayer: readNamedStatMap(reader, SLAYER_STATS),
    herblore: readNamedStatMap(reader, HERBLORE_STATS),
    agility: readNamedStatMap(reader, AGILITY_STATS),
    summoning: readNamedStatMap(reader, SUMMONING_STATS),
    items: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (r) => readNamedStatMap(r, ITEM_STATS)
    ),
    monsters: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (r) => readNamedStatMap(r, MONSTER_STATS)
    ),
    general: readNamedStatMap(reader, GENERAL_STATS),
    combat: readNamedStatMap(reader, COMBAT_STATS),
    goblinRaid: readNamedStatMap(reader, RAID_STATS),
    astrology: readNamedStatMap(reader, ASTROLOGY_STATS),
    shop: readNamedStatMap(reader, SHOP_STATS),
    township: readNamedStatMap(reader, TOWNSHIP_STATS),
    cartography: readNamedStatMap(reader, CARTOGRAPHY_STATS),
    archaeology: readNamedStatMap(reader, ARCHAEOLOGY_STATS),
    corruption: readNamedStatMap(reader, CORRUPTION_STATS),
    harvesting: readNamedStatMap(reader, HARVESTING_STATS),
  };

  reader.context = "settings";
  const settings = readSettings(reader, ns);

  reader.context = "news";
  const news = reader.getArray((r) => r.getString());
  const lastLoadedGameVersion = reader.getString();
  const scheduledPushNotifications = reader.getArray((r) => ({
    id: r.getString(),
    startDate: r.getFloat64(),
    endDate: r.getFloat64(),
    notificationType: r.getUint8(),
    platform: r.getString(),
  }));

  reader.context = "skills";
  const skills = readSkillsSection(reader, ns, warnings, bestEffort);

  reader.context = "mods";
  const mods: Record<string, DecodedModEntry> = {};
  const modCount = reader.getUint32();
  for (let i = 0; i < modCount; i += 1) {
    const modId = reader.getUint32();
    const rawSettings = reader.getString();
    const rawStorage = reader.getString();
    const decoded = decodeModEntry(modId, rawSettings, rawStorage, {
      decodeNested: options.decodeNestedMods ?? true,
      includeRaw: options.includeRawMods ?? false,
    });
    if (decoded.parseErrors && decoded.parseErrors.length > 0) {
      warnings.push(`Mod ${modId} JSON warning: ${decoded.parseErrors.join("; ")}`);
    }
    setSafeProperty(mods, String(modId), decoded);
  }

  reader.context = "completion";
  const visibleCompletion = reader.getString();

  reader.context = "keyBindings";
  const keyBindings = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (r) =>
      r.getArray((bindReader) =>
        bindReader.getBoolean()
          ? {
              key: bindReader.getString(),
              alt: bindReader.getBoolean(),
              ctrl: bindReader.getBoolean(),
              meta: bindReader.getBoolean(),
              shift: bindReader.getBoolean(),
            }
          : null
      )
  );

  reader.context = "completion.extra";
  const birthdayCompletions = reader.getArray((r) => r.getBoolean());
  const clueHuntStep = reader.getInt8();

  reader.context = "currencies";
  const currencies = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (r) => ({
      quantity: r.getFloat64(),
      stats: readNamedStatMap(r, CURRENCY_STATS),
      skillStats: r.getRecord(
        (sk) => ns.resolveId(sk.getUint16()),
        (sr) => readNamedStatMap(sr, SKILL_CURRENCY_STATS)
      ),
    })
  );

  reader.context = "completions.areas";
  const areaCompletions = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => v.getUint32()
  );
  const strongholdCompletions = reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (v) => v.getUint32()
  );

  reader.context = "levelCapIncreases";
  const levelCapIncreases = {
    byRealm: reader.getRecord(
      (k) => ns.resolveId(k.getUint16()),
      (r) => ({
        given: r.getArray((g) => ns.resolveId(g.getUint16())),
        increases: r.getArray((inc) => ns.resolveId(inc.getUint16())),
      })
    ),
    selected: reader.getArray((s) => ns.resolveId(s.getUint16())),
    bought: reader.getUint16(),
    abyssalBought: reader.getUint16(),
  };

  reader.context = "realm";
  const realm = ns.resolveId(reader.getUint16());

  const bytesConsumed = reader.offset;
  const exactEofMatch = bytesConsumed === decompressed.byteLength;
  let trailingBytesBase64: string | undefined;

  if (!exactEofMatch) {
    const remaining = decompressed.byteLength - bytesConsumed;
    const msg = `Top-level EOF mismatch: consumed ${bytesConsumed} of ${decompressed.byteLength} decompressed bytes (${remaining} remaining, bodySize=${bodySize}, bodyConsumed=${bytesConsumed - bodyStart}).`;
    if (!bestEffort) {
      throw new Error(msg);
    }
    warnings.push(msg);
    if (remaining > 0) {
      trailingBytesBase64 = bytesToBase64(reader.getFixedLengthBytes(remaining));
    }
  }

  return {
    header: {
      saveVersion,
      saveName: headerSaveName,
      gameMode: headerGameMode,
      skillLevel: headerSkillLevel,
      gp: headerGp,
      activeTraining: headerActiveTraining,
      ...(headerActiveTrainingName !== undefined
        ? { activeTrainingName: headerActiveTrainingName }
        : {}),
      tickTime: headerTickTime,
      saveTime: headerSaveTime,
      activeNamespaces: headerActiveNamespaces,
      customNamespaces: ns.getCustomNamespaces(),
      ...(headerMods !== undefined ? { mods: headerMods } : {}),
      namespaces: ns.byNamespace,
    },
    tickTime,
    saveTime,
    ...(activeAction !== undefined ? { activeAction } : {}),
    ...(pausedAction !== undefined ? { pausedAction } : {}),
    paused,
    merchantsPermitRead,
    gameMode,
    characterName,
    bank,
    combat: {
      player: combatPlayer,
      enemy: combatEnemy,
      fightInProgress,
      fightTimer,
      combatActive,
      combatPassives,
      ...(combatArea !== undefined ? { combatArea } : {}),
      combatAreaProgress,
      ...(monster !== undefined ? { monster } : {}),
      combatPaused,
      loot,
      slayer,
      event,
    },
    goblinRaid: {
      player: raidPlayer,
      enemy: raidEnemy,
      fightInProgress: raidFightInProgress,
      fightTimer: raidFightTimer,
      combatActive: raidCombatActive,
      combatPassives: raidCombatPassives,
      playerModifiers: raidPlayerModifiers,
      enemyModifiers: raidEnemyModifiers,
      state: raidState,
      difficulty: raidDifficulty,
      bank: raidBank,
      wave: raidWave,
      waveProgress: raidWaveProgress,
      killCount: raidKillCount,
      startTimestamp: raidStartTimestamp,
      ownedCrateItems: raidOwnedCrateItems,
      randomModifiers: raidRandomModifiers,
      selectedPositiveModifier: raidSelectedPositiveModifier,
      items: raidItems,
      itemCategory: raidItemCategory,
      posMods: raidPosMods,
      negMods: raidNegMods,
      paused: raidPaused,
      histories: raidHistories,
    },
    minibar,
    pets,
    shop,
    itemCharges,
    tutorial,
    potions,
    stats,
    settings,
    news,
    lastLoadedGameVersion,
    scheduledPushNotifications,
    skills,
    mods,
    completion: {
      visibleCompletion,
      birthdayCompletions,
      clueHuntStep,
      areaCompletions,
      strongholdCompletions,
    },
    keyBindings,
    currencies,
    levelCapIncreases,
    realm,
    diagnostics: {
      compressedChars: trimmed.length,
      decompressedBytes: decompressed.byteLength,
      headerBytes: headerSize,
      bodyBytes: bodySize,
      bytesConsumed,
      exactEofMatch,
      warnings,
      ...(trailingBytesBase64 !== undefined ? { trailingBytesBase64 } : {}),
    },
  };
}
