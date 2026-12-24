export type StatEnumTable = Readonly<Record<number, string>>;

export function resolveStatName(table: StatEnumTable, id: number): string {
  return table[id] ?? `stat#${id}`;
}

export const COMBAT_AREA_TYPES: StatEnumTable = {
  0: "Combat",
  1: "Slayer",
  2: "Dungeon",
  3: "None",
  4: "AbyssDepth",
  5: "Stronghold",
};

export const CURRENCY_STATS: StatEnumTable = {
  0: "TotalEarned",
  1: "TotalSpent",
  2: "EarnedFromCombat",
  3: "SpentInShop",
};

export const SKILL_CURRENCY_STATS: StatEnumTable = {
  0: "Earned",
  1: "Spent",
  2: "Preserved",
  3: "SpentTravelling",
  4: "SpentMapUpgrading",
  5: "PreservedMapUpgrading",
  6: "Burnt",
};

export const GENERAL_STATS: StatEnumTable = {
  0: "TotalGPEarned",
  1: "TotalItemsSold",
  2: "UsernameChanges",
  3: "AccountCreationDate",
  4: "SignetRingHalvesMissed",
};

export const PRAYER_STATS: StatEnumTable = {
  0: "BonesBuried",
  1: "PrayerPointsEarned",
  2: "PrayerPointsSpent",
  3: "PrayerPointsPreserved",
  4: "SoulsReleased",
  5: "SoulPointsEarned",
  6: "SoulPointsSpent",
  7: "SoulPointsPreserved",
};

export const SLAYER_STATS: StatEnumTable = {
  0: "SlayerCoinsEarned",
  1: "MonstersKilledOnTask",
};

export const WOODCUTTING_STATS: StatEnumTable = {
  0: "Actions",
  1: "TimeSpent",
  2: "LogsCut",
  3: "BirdNestsGotten",
};

export const FISHING_STATS: StatEnumTable = {
  0: "FishCaught",
  1: "JunkCaught",
  2: "SpecialItemsCaught",
  3: "TimeSpent",
  4: "Actions",
  5: "GPEarned",
};

export const FIREMAKING_STATS: StatEnumTable = {
  0: "LogsBurnt",
  1: "GPBurnt",
  2: "TimeSpent",
  3: "BonusBonfireXP",
  4: "TotalActions",
  5: "BonfiresLit",
  6: "ItemsPreserved",
  7: "GPEarned",
  8: "CoalGained",
};

export const COOKING_STATS: StatEnumTable = {
  0: "FoodCooked",
  1: "FoodBurnt",
  2: "TimeSpent",
  3: "SuccessfulActions",
  4: "PerfectCooks",
  5: "PassiveCooks",
  6: "ItemsUsed",
  7: "ItemsPreserved",
};

export const MINING_STATS: StatEnumTable = {
  0: "Actions",
  1: "EmptyOresMined",
  2: "TimeSpent",
  3: "OresGained",
  4: "GemsGained",
  5: "RockHPPreserved",
  6: "RocksDepleted",
  7: "OnyxGemNodesFound",
  8: "TotalOnyxGemNodeHPFound",
  9: "OrichaGemNodesFound",
  10: "TotalOrichaGemNodeHPFound",
  11: "CeruleanGemNodesFound",
  12: "TotalCeruleanGemNodeHPFound",
  13: "NightopalGemNodesFound",
  14: "TotalNightopalGemNodeHPFound",
  15: "ShadowpearlGemNodesFound",
  16: "TotalShadowpearlGemNodeHPFound",
  17: "MoonstoneGemNodesFound",
  18: "TotalMoonstoneGemNodeHPFound",
  19: "VoidheartGemNodesFound",
  20: "TotalVoidheartGemNodeHPFound",
};

export const SMITHING_STATS: StatEnumTable = {
  0: "SmeltingActions",
  1: "SmithingActions",
  2: "TimeSpent",
  3: "BarsUsed",
  4: "BarsPreserved",
  5: "OresUsed",
  6: "OresPreserved",
  7: "TotalItemsSmithed",
  8: "TotalBarsSmelted",
};

export const THIEVING_STATS: StatEnumTable = {
  0: "SuccessfulPickpockets",
  1: "FailedPickpockets",
  2: "DamageTakenFromNPCs",
  3: "TimeSpentStunned",
  4: "TimeSpent",
  5: "GPStolen",
  6: "CommonDrops",
  7: "RareDrops",
  8: "AreaDrops",
  9: "NpcDrops",
};

export const FARMING_STATS: StatEnumTable = {
  0: "AllotmentsHarvested",
  1: "CompostUsed",
  2: "CropsDied",
  3: "TimeSpentWaitingForCrops",
  4: "TimeSpentWaitingForDeadCrops",
  5: "GloopUsed",
  6: "HerbsHarvested",
  7: "TreesHarvested",
  8: "SeedsPlanted",
  9: "HerbsGained",
  10: "LogsGained",
  11: "FoodGained",
};

export const FLETCHING_STATS: StatEnumTable = {
  0: "ArrowShaftsMade",
  1: "ItemsFletched",
  2: "TimeSpent",
  3: "ItemsUsed",
  4: "ItemsPreserved",
  5: "Actions",
};

export const CRAFTING_STATS: StatEnumTable = {
  0: "ItemsCrafted",
  1: "TimeSpent",
  2: "ItemsUsed",
  3: "ItemsPreserved",
  4: "Actions",
  5: "GPUsed",
  6: "GPPreserved",
};

export const RUNECRAFTING_STATS: StatEnumTable = {
  0: "ItemsCrafted",
  1: "TimeSpent",
  2: "ItemsUsed",
  3: "ItemsPreserved",
  4: "Actions",
};

export const HERBLORE_STATS: StatEnumTable = {
  0: "PotionsMade",
  1: "TimeSpent",
  2: "PotionsUsed",
  3: "ChargesUsed",
  4: "ItemsUsed",
  5: "ItemsPreserved",
  6: "Actions",
};

export const AGILITY_STATS: StatEnumTable = {
  0: "ObstaclesCompleted",
  1: "CoursesCompleted",
  2: "GPEarned",
  3: "TimeSpent",
  4: "SlayerCoinsEarned",
  5: "ItemsEarned",
};

export const SUMMONING_STATS: StatEnumTable = {
  0: "Actions",
  1: "TimeSpent",
  2: "ItemsMade",
  3: "ItemsUsed",
  4: "ItemsPreserved",
  5: "GPUsed",
  6: "GPPreserved",
  7: "SCUsed",
  8: "SCPreserved",
  9: "TabletsUsed",
};

export const ALT_MAGIC_STATS: StatEnumTable = {
  0: "Actions",
  1: "TimeSpent",
  2: "BarsMade",
  3: "BonesMade",
  4: "GemsMade",
  5: "GPGained",
  6: "ItemsUsed",
  7: "RunesUsed",
};

export const ASTROLOGY_STATS: StatEnumTable = {
  0: "TimeSpent",
  1: "StandardRerolls",
  2: "UniqueRerolls",
  3: "MaxRollsHit",
  4: "MinRollsHit",
  5: "Actions",
  6: "MeteoritesLocated",
  7: "TotalMeteoriteHP",
  8: "AbyciteLocated",
  9: "TotalAbyciteHP",
  10: "MysticiteLoated",
  11: "TotalMysticiteHP",
  12: "EchociteLocated",
  13: "TotalEchociteHP",
};

export const TOWNSHIP_STATS: StatEnumTable = {};

export const CARTOGRAPHY_STATS: StatEnumTable = {
  0: "SurveyActions",
  1: "TimeSpentSurveying",
  2: "PaperMakingActions",
  3: "TimeSpentMakingPaper",
  4: "PaperMade",
  5: "LogsUsed",
  6: "LogsPreserved",
  7: "MapsCreated",
  8: "MapUpgradeActions",
  9: "TimeSpentUpgradingMaps",
  10: "MapUpgradeItemsUsed",
  11: "MapUpgradeGPUsed",
  12: "MapUpgradeSCUsed",
  13: "MapUpgradeItemsPreserved",
  14: "MapUpgradeGPPreserved",
  15: "MapUpgradeSCPreserved",
  16: "TravelItemsUsed",
  17: "TravelGPUsed",
  18: "TravelSCUsed",
  19: "HexesTravelled",
  20: "TravelEventsSeen",
  21: "RefinementsPurchased",
};

export const ARCHAEOLOGY_STATS: StatEnumTable = {
  0: "SuccessfulActions",
  1: "FailedActions",
  2: "TimeSpent",
  3: "TinyArtefactsFound",
  4: "SmallArtefactsFound",
  5: "MediumArtefactsFound",
  6: "LargeArtefactsFound",
  7: "ExcavationActionsUsed",
  8: "ExcavationActionsPreserved",
  9: "DigSiteMapsDepleted",
};

export const CORRUPTION_STATS: StatEnumTable = {
  0: "TimesCorrupted",
  1: "TimesEnemyCorrupted",
  2: "MonstersAutoCorrupted",
  3: "SoulPointsSpent",
};

export const HARVESTING_STATS: StatEnumTable = {
  0: "Actions",
  1: "TimeSpent",
  2: "PrimaryItemsGained",
  3: "UniqueItemsGained",
};

export const SHOP_STATS: StatEnumTable = {
  0: "PurchasesMade",
  1: "ItemsPurchased",
  2: "GPSpent",
  3: "SCSpent",
  4: "RCSpent",
  5: "ItemsSpent",
  6: "GloveChargesPurchased",
};

export const MONSTER_STATS: StatEnumTable = {
  0: "DamageDealtToPlayer",
  1: "DamageTakenFromPlayer",
  2: "KilledByPlayer",
  3: "KilledPlayer",
  4: "HitsToPlayer",
  5: "HitsFromPlayer",
  6: "EnemyMissed",
  7: "PlayerMissed",
  8: "Seen",
  9: "RanAway",
};

export const COMBAT_STATS: StatEnumTable = {
  0: "MonstersKilled",
  1: "DamageDealt",
  2: "DamageTaken",
  3: "AttacksMissed",
  4: "Deaths",
  5: "FoodConsumed",
  6: "HPFromFood",
  7: "TimeSpentSpawning",
  8: "TimeSpentFighting",
  9: "TimeSpentPaused",
  10: "ItemsLooted",
  11: "GPEarned",
  12: "DungeonRewards",
};

export const RAID_STATS: StatEnumTable = {
  0: "GolbinsKilled",
  1: "HighestWave",
  2: "RaidCoinsEarned",
  3: "TotalTimeSpent",
  4: "LongestRaid",
  5: "TotalDeath",
  6: "WavesCompleted",
};

export const ITEM_STATS: StatEnumTable = {
  0: "TimesFound",
  1: "TimesSold",
  2: "GpFromSale",
  3: "TimesLostToDeath",
  4: "DamageTaken",
  5: "DamageDealt",
  6: "MissedAttacks",
  7: "TimesEaten",
  8: "HealedFor",
  9: "TotalAttacks",
  10: "AmountUsedInCombat",
  11: "TimeWaited",
  12: "TimesDied",
  13: "TimesGrown",
  14: "HarvestAmount",
  15: "EnemiesKilled",
  16: "TimesOpened",
  17: "TimesTransformed",
  18: "TimesBuried",
  19: "TimesReleased",
  20: "TimesClaimed",
};
