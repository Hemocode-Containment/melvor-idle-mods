import type { ParsedMelvorSave } from "@melvor-idle-mods/save-parser";

export interface SyntheticSaveOverrides {
  characterName?: string;
  gameMode?: string;
  activeNamespaces?: string[];
  gp?: number;
  slayerCoins?: number;
  abyssalPieces?: number;
  bankItems?: Record<string, number>;
  shopPurchased?: Record<string, number>;
  itemStats?: Record<string, Record<string, number>>;
  monsterStats?: Record<string, Record<string, number>>;
  dungeonCompletions?: Record<string, number>;
  pets?: string[];
  equipment?: Array<{ slot: string; item: string; equipped?: boolean }>;
  potionsActive?: Record<string, { item: string; charges: number }>;
  skills?: Record<string, Record<string, unknown>>;
}

export function createSyntheticParsedSave(
  overrides: SyntheticSaveOverrides = {}
): ParsedMelvorSave {
  const gameMode = overrides.gameMode ?? "melvorD:Standard";
  const activeNamespaces = overrides.activeNamespaces ?? ["melvorD", "melvorF"];
  const gp = overrides.gp ?? 1_000_000;
  const slayerCoins = overrides.slayerCoins ?? 10_000;
  const equipment = (overrides.equipment ?? []).map((e) => ({
    slot: e.slot,
    equipped: e.equipped ?? true,
    item: e.item,
    quantity: 1,
    providesStats: e.slot !== "melvorD:Passive",
    quickEquipItems: [],
  }));

  const currencies: Record<string, { quantity: number; stats: Record<string, number>; skillStats: Record<string, Record<string, number>> }> = {
    "melvorD:GP": { quantity: gp, stats: {}, skillStats: {} },
    "melvorD:SlayerCoins": { quantity: slayerCoins, stats: {}, skillStats: {} },
  };
  if (overrides.abyssalPieces !== undefined) {
    currencies["melvorItA:AbyssalPieces"] = {
      quantity: overrides.abyssalPieces,
      stats: {},
      skillStats: {},
    };
  }

  const parsed = {
    header: {
      saveVersion: 131,
      saveName: overrides.characterName ?? "Synthetic Hero",
      gameMode,
      skillLevel: 1200,
      gp,
      activeTraining: false,
      tickTime: 1_700_000_000_000,
      saveTime: 1_700_000_000_000,
      activeNamespaces,
      customNamespaces: [],
      namespaces: {},
    },
    tickTime: 1_700_000_000_000,
    saveTime: 1_700_000_000_000,
    paused: false,
    merchantsPermitRead: false,
    gameMode,
    characterName: overrides.characterName ?? "Synthetic Hero",
    bank: {
      tabs: [overrides.bankItems ?? { "melvorD:Normal_Logs": 200 }],
      lockedItems: [],
      tabIcons: {},
      customSortOrder: [],
      glowingItems: [],
    },
    combat: {
      player: {
        character: {},
        meleeType: "melvorD:Stab",
        rangedType: "melvorD:Accurate",
        magicType: "melvorD:Magic",
        prayerPoints: 500,
        equipmentSet: 0,
        equipmentSets: [
          {
            equipment,
            spells: {},
            prayers: [],
            customIcon: undefined,
          },
        ],
        foodSlot: 0,
        maxFoodSlot: 3,
        foodSlots: {},
        summoningTimer: { ticksLeft: 0, maxTicks: 0, active: false },
        soulPoints: 0,
        unholyPrayerMultiplier: 1,
      },
      enemy: { character: {}, state: 0, attackType: 0 },
      fightInProgress: false,
      fightTimer: { ticksLeft: 0, maxTicks: 0, active: false },
      combatActive: false,
      combatPassives: {},
      combatAreaProgress: 0,
      combatPaused: false,
      loot: {},
      slayer: {
        taskActive: false,
        left: 0,
        extended: false,
        categories: {},
        timer: { ticksLeft: 0, maxTicks: 0, active: false },
        realm: "melvorD:Melvor",
      },
      event: {
        passives: [],
        passivesSelected: [],
        dungeonLength: 0,
        activeEventAreas: {},
        progress: 0,
        dungeonCompletions: overrides.dungeonCompletions ?? {},
        strongholdTier: 0,
      },
    },
    goblinRaid: {},
    minibar: {},
    pets: overrides.pets ?? [],
    shop: {
      itemsPurchased: overrides.shopPurchased ?? {},
      purchaseQuantity: 1,
    },
    itemCharges: {},
    tutorial: { complete: true },
    potions: {
      active: overrides.potionsActive ?? {},
      autoReuse: [],
    },
    stats: {
      items: overrides.itemStats ?? {},
      monsters: overrides.monsterStats ?? {},
    },
    settings: { enablePerfectCooking: true },
    news: [],
    lastLoadedGameVersion: "1.3.1",
    scheduledPushNotifications: [],
    skills: overrides.skills ?? {},
    mods: {},
    completion: {
      visibleCompletion: [],
      birthdayCompletions: 0,
      clueHuntStep: 0,
      areaCompletions: {},
      strongholdCompletions: {},
    },
    keyBindings: {},
    currencies,
    levelCapIncreases: { byRealm: {}, selected: [], bought: 0, abyssalBought: 0 },
    realm: "melvorD:Melvor",
    diagnostics: {
      compressedChars: 0,
      decompressedBytes: 0,
      headerBytes: 0,
      bodyBytes: 0,
      bytesConsumed: 0,
      exactEofMatch: true,
      warnings: [],
    },
  };

  return parsed as unknown as ParsedMelvorSave;
}
