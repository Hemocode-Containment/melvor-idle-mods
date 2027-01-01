import type { ParsedMelvorSave } from "./parser.ts";

export interface BankCapacityGameData {
  gamemodeStartingBankSpace?: Record<string, number>;
}

export interface BankCapacityEstimate {
  usedSlots: number;
  baseSlots: number;
  shopSlotsPurchased: number;
  abyssalShopSlotsPurchased: number;
  tokensClaimed: number;
  tokensFound: number;
  modifierBankSlots: number;
  isHardcore: boolean;
  hardcoreShopCap?: number;
  atHardcoreShopCap: boolean;
  abyssalHardcoreShopCap?: number;
  atAbyssalHardcoreShopCap: boolean;
  estimatedMaxSlots: number;
  estimatedFreeSlots: number;
  estimatedPercentFull: number;
  slotsToFreeFor80Percent: number;
  note: string;
}

/** Melvor awards a level only above its XP threshold, including fractional excess. */
export function xpToLevel(xp: number, maxLevel = 99): number {
  if (!Number.isFinite(xp) || xp <= 0) {
    return 1;
  }
  let points = 0;
  for (let lvl = 1; lvl < maxLevel; lvl += 1) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    if (Math.floor(points / 4) >= xp) {
      return lvl;
    }
  }
  return maxLevel;
}

/** Computes virtual skill level from XP (up to `cap`, default 120). */
export function xpToVirtualLevel(xp: number, cap = 120): number {
  return xpToLevel(xp, cap);
}

/** Computes Mastery level (1..99) from action mastery XP. */
export function masteryXpToLevel(xp: number): number {
  return xpToLevel(xp, 99);
}

/** Obstacle slots before the first empty slot are active. */
export function activeAgilityObstacleIds(built: Record<string, string> | undefined): string[] {
  const ids: string[] = [];
  while (built?.[String(ids.length)]) ids.push(built[String(ids.length)]!);
  return ids;
}

/** Number of earlier obstacle slots required for a known passive pillar. */
export function agilityPillarRequiredSlots(id: string): number | undefined {
  if (id.startsWith("melvorF:Pillarof")) return 10;
  if (id.startsWith("melvorTotH:ElitePillarOf")) return 15;
  if (["melvorItA:WrathObelisk", "melvorItA:GreedObelisk", "melvorItA:SlothObelisk"].includes(id)) return 12;
  return undefined;
}

const PILLAR_BANK_SPACE: Readonly<Record<string, number>> = {
  "melvorF:PillarofGenerosity": 10,
  "melvorTotH:ElitePillarOfEndowment": 50,
  "melvorItA:SlothObelisk": 50,
};

function computeActiveModifierBankSlots(parsed: ParsedMelvorSave): number {
  let bonus = 0;

  // Built Agility pillars across all realms (Melvor + Abyssal).
  const agilitySpecific = parsed.skills?.["melvorD:Agility"]?.skillSpecific as
    | { courses?: Record<string, { builtObstacles?: Record<string, string>; builtPillars?: Record<string, string> }> }
    | undefined;
  const countedPillars = new Set<string>();
  for (const course of Object.values(agilitySpecific?.courses ?? {})) {
    for (const pillarId of Object.values(course?.builtPillars ?? {})) {
      if (countedPillars.has(pillarId)) continue;
      const required = agilityPillarRequiredSlots(pillarId);
      if (required === undefined || activeAgilityObstacleIds(course.builtObstacles).length < required) continue;
      const value = PILLAR_BANK_SPACE[pillarId];
      if (value) {
        bonus += value;
        countedPillars.add(pillarId);
      }
    }
  }

  // Astrology Rosaniya unique modifier slot 1 (+10 bankSpace per rank, up to 5 ranks = +50).
  const astroSpecific = parsed.skills?.["melvorD:Astrology"]?.skillSpecific as
    | { actions?: Array<{ recipe?: string; uniqueModsBought?: number[] }> }
    | undefined;
  const rosaniya = astroSpecific?.actions?.find((entry) => entry.recipe === "melvorTotH:Rosaniya");
  const rosaniyaRanks = Math.max(0, Math.min(5, rosaniya?.uniqueModsBought?.[1] ?? 0));
  bonus += rosaniyaRanks * 10;

  return bonus;
}

export function estimateBankCapacity(
  parsed: ParsedMelvorSave,
  gameData?: BankCapacityGameData
): BankCapacityEstimate {
  let usedSlots = 0;
  for (const tab of parsed.bank.tabs) {
    usedSlots += Object.keys(tab).length;
  }

  const activeNamespaces = parsed.header.activeNamespaces ?? [];
  const isHardcore = parsed.gameMode === "melvorF:Hardcore";
  const hasFullVersion = activeNamespaces.includes("melvorF");
  const hasItA = activeNamespaces.includes("melvorItA");
  const gmStarting = gameData?.gamemodeStartingBankSpace?.[parsed.gameMode];
  const baseSlots = gmStarting ?? (hasFullVersion ? 20 : 12);

  const shopSlotsPurchased = parsed.shop.itemsPurchased["melvorD:Extra_Bank_Slot"] ?? 0;
  const abyssalShopSlotsPurchased = parsed.shop.itemsPurchased["melvorItA:Extra_Bank_Slot"] ?? 0;
  const tokenStats = parsed.stats.items["melvorF:Bank_Slot_Token"];
  const tokensClaimed = tokenStats?.TimesClaimed ?? 0;
  const tokensFound = tokenStats?.TimesFound ?? 0;
  const modifierBankSlots = computeActiveModifierBankSlots(parsed);

  const hardcoreShopCap = isHardcore ? 88 : undefined;
  const atHardcoreShopCap = isHardcore && shopSlotsPurchased >= 88;
  const abyssalHardcoreShopCap = isHardcore && hasItA ? 88 : undefined;
  const atAbyssalHardcoreShopCap = isHardcore && hasItA && abyssalShopSlotsPurchased >= 88;
  const estimatedMaxSlots =
    baseSlots + shopSlotsPurchased + abyssalShopSlotsPurchased + tokensClaimed + modifierBankSlots;
  const estimatedFreeSlots = estimatedMaxSlots - usedSlots;
  const estimatedPercentFull =
    estimatedMaxSlots > 0 ? Math.round((usedSlots / estimatedMaxSlots) * 1000) / 10 : 0;
  const target80Slots = Math.floor(estimatedMaxSlots * 0.8);
  const slotsToFreeFor80Percent = Math.max(0, usedSlots - target80Slots);

  const note = gameData
    ? "Computed from gamemode startingBankSpace + GP/AP Extra_Bank_Slot purchases + claimed Bank_Slot_Tokens + active Agility pillar and Astrology Rosaniya bankSpace modifiers."
    : "Estimated from baseSlots + GP/AP Extra_Bank_Slot purchases + claimed Bank_Slot_Tokens + active Agility pillar and Astrology Rosaniya bankSpace modifiers.";

  return {
    usedSlots,
    baseSlots,
    shopSlotsPurchased,
    abyssalShopSlotsPurchased,
    tokensClaimed,
    tokensFound,
    modifierBankSlots,
    isHardcore,
    ...(hardcoreShopCap !== undefined ? { hardcoreShopCap } : {}),
    atHardcoreShopCap,
    ...(abyssalHardcoreShopCap !== undefined ? { abyssalHardcoreShopCap } : {}),
    atAbyssalHardcoreShopCap,
    estimatedMaxSlots,
    estimatedFreeSlots,
    estimatedPercentFull,
    slotsToFreeFor80Percent,
    note,
  };
}
