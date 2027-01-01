import {
  activeAgilityObstacleIds,
  agilityPillarRequiredSlots,
  estimateBankCapacity,
  xpToLevel,
  type BankCapacityEstimate,
  type ParsedMelvorSave,
} from "@melvor-idle-mods/save-parser";

export type BankSlotSourceKind =
  | "bankToken"
  | "shop"
  | "abyssalShop"
  | "agilityPillar"
  | "astrology"
  | "museumMilestone"
  | "cartographyMastery"
  | "townshipTask"
  | "dungeonChest";

export interface BankSlotSource {
  id: string;
  label: string;
  kind: BankSlotSourceKind;
  /** Net additional bank slots gained by completing or claiming this step. */
  slotsGranted: number;
  /** Already claimed, built, or completed in the save. */
  claimed: boolean;
  /** Requirements are already satisfied: claim, buy, or turn in immediately. */
  claimableNow: boolean;
  /** Human-readable save progress or requirement summary. */
  progressLabel?: string;
  /** Optional guidance note (such as saving tokens for VeryHard0). */
  note?: string;
  ratePct?: number;
  taskId?: string;
  milestoneLevel?: number;
  /** Expected active hours to obtain this step's bank slots. */
  hoursEstimate: number;
  /** Expected active hours per single bank slot gained. */
  hoursPerSlot: number;
}

export interface BankSlotRecommendation {
  current: BankCapacityEstimate;
  nextShopSlot: {
    available: boolean;
    costGp: number;
    atHardcoreCap: boolean;
    hoursEstimate?: number;
  };
  nextAbyssalShopSlot?: {
    available: boolean;
    costAp: number;
    atHardcoreCap: boolean;
    hoursEstimate?: number;
  };
  /** Ranked uncompleted sources for gaining additional bank space (non-token and token paths). */
  tokenSources: BankSlotSource[];
  /** One-time sources already claimed, built, or completed in this save. */
  completedSources: BankSlotSource[];
  recommended: {
    id: string;
    label: string;
    reason: string;
    slotsGranted: number;
    hoursEstimate?: number;
  };
}

export interface BankSlotAdviceOptions {
  /** Live cost of the next Extra_Bank_Slot purchase (falls back to Melvor's cost formula). */
  nextShopSlotCostGp?: number;
  /** Active GP/h from the completion plan's economy model (used to time a single shop slot). */
  activeGpPerHour?: number;
  /** Passive GP/h from Township (added to active GP/h when timing a single shop slot). */
  passiveGpPerHour?: number;
  /** Override current GP (defaults to `parsed.header.gp`). */
  currentGp?: number;
  /** Optional static Cartography POI coordinate lookup (used to detect surveyed-but-undiscovered POIs). */
  cartographyPois?: Record<string, { mapId?: string; q?: number; r?: number }>;
}

const HARDCORE_GP_SHOP_CAP = 88;
const ABYSSAL_SLOT_COST_AP = 5_000_000;
const ABYSSAL_AP_PER_HOUR_FALLBACK = 500_000;
const CARTOGRAPHY_HEX_MASTERED_SURVEYS = 864;
const CARTOGRAPHY_SURVEY_ORDER_UNSET = 65535;
const ELEMENTAL_GOD_DUNGEON_CHEST_HOURS_ESTIMATE = 0.5;
const ELEMENTAL_GOD_DUNGEON_TOKEN_RATE_PCT = 1.25;
const MUSEUM_DONATION_HOURS_EACH = 0.35;
const CARTOGRAPHY_HEX_MASTERY_HOURS_EACH = 0.6;
const CARTOGRAPHY_POI_HOURS_EACH = 0.18;
const CARTOGRAPHY_POI_TRAVEL_HOURS_EACH = 0.01;

const ROSANIYA_SLOT_INDEX = 1;
const ROSANIYA_COSTS = [50, 100, 200, 400, 800] as const;

const MUSEUM_TOKEN_MILESTONES: ReadonlyArray<{ count: number; tokens: number }> = [
  { count: 10, tokens: 1 },
  { count: 20, tokens: 1 },
  { count: 30, tokens: 1 },
  { count: 40, tokens: 1 },
  { count: 50, tokens: 1 },
  { count: 60, tokens: 1 },
  { count: 70, tokens: 1 },
  { count: 80, tokens: 1 },
  { count: 90, tokens: 1 },
  { count: 100, tokens: 8 },
  { count: 110, tokens: 1 },
  { count: 120, tokens: 1 },
  { count: 130, tokens: 1 },
  { count: 140, tokens: 1 },
  { count: 150, tokens: 1 },
  { count: 160, tokens: 1 },
  { count: 170, tokens: 1 },
  { count: 180, tokens: 1 },
  { count: 190, tokens: 1 },
  { count: 200, tokens: 16 },
  { count: 210, tokens: 1 },
  { count: 220, tokens: 1 },
  { count: 230, tokens: 1 },
  { count: 240, tokens: 1 },
  { count: 250, tokens: 1 },
  { count: 260, tokens: 1 },
  { count: 271, tokens: 30 },
];

const CARTOGRAPHY_MASTERY_MILESTONES: ReadonlyArray<{ masteredHexes: number; tokens: number }> = [
  { masteredHexes: 100, tokens: 5 },
  { masteredHexes: 200, tokens: 10 },
  { masteredHexes: 300, tokens: 25 },
  { masteredHexes: 500, tokens: 15 },
  { masteredHexes: 750, tokens: 45 },
];

interface TownshipTokenTaskDef {
  taskId: string;
  namespace: "melvorF" | "melvorTotH" | "melvorAoD" | "melvorItA";
  label: string;
  netSlots: number;
  goal:
    | { type: "item"; itemId: string; qty: number; unitLabel: string; baseHours: number }
    | { type: "monster"; monsterId: string; qty: number; unitLabel: string; baseHours: number }
    | { type: "melvorPois"; qty: number };
}

const TOWNSHIP_TOKEN_TASKS: readonly TownshipTokenTaskDef[] = [
  {
    taskId: "melvorF:VeryHard0",
    namespace: "melvorF",
    label: "VeryHard0 · Trade 5 Bank Slot Tokens for 10",
    netSlots: 5,
    goal: { type: "item", itemId: "melvorF:Bank_Slot_Token", qty: 5, unitLabel: "tokens", baseHours: 200 },
  },
  {
    taskId: "melvorF:Elite5",
    namespace: "melvorF",
    label: "Elite5 · 1x Max Skillcape",
    netSlots: 8,
    goal: { type: "item", itemId: "melvorF:Max_Skillcape", qty: 1, unitLabel: "Max Skillcape", baseHours: 180 },
  },
  {
    taskId: "melvorF:Elite17",
    namespace: "melvorF",
    label: "Elite17 · 5x Ahrenia kills",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorF:Ahrenia", qty: 5, unitLabel: "kills", baseHours: 12 },
  },
  {
    taskId: "melvorF:Elite18",
    namespace: "melvorF",
    label: "Elite18 · 1,000,000x Bird Nests",
    netSlots: 80,
    goal: { type: "item", itemId: "melvorD:Bird_Nest", qty: 1_000_000, unitLabel: "Bird Nests", baseHours: 250 },
  },
  {
    taskId: "melvorF:Elite19",
    namespace: "melvorF",
    label: "Elite19 · 1x Bane, Instrument of Fear kill",
    netSlots: 8,
    goal: { type: "monster", monsterId: "melvorF:BaneInstrumentOfFear", qty: 1, unitLabel: "kill", baseHours: 10 },
  },
  {
    taskId: "melvorF:Elite20",
    namespace: "melvorF",
    label: "Elite20 · 500x Malcs, the Leader of Dragons kills",
    netSlots: 20,
    goal: { type: "monster", monsterId: "melvorF:MalcsTheLeaderOfDragons", qty: 500, unitLabel: "kills", baseHours: 25 },
  },
  {
    taskId: "melvorTotH:TotH19",
    namespace: "melvorTotH",
    label: "TotH19 · 1x The Herald (Phase 3) kill",
    netSlots: 169,
    goal: { type: "monster", monsterId: "melvorTotH:TheHeraldPhase3", qty: 1, unitLabel: "kill", baseHours: 60 },
  },
  {
    taskId: "melvorAoD:AoD11",
    namespace: "melvorAoD",
    label: "AoD11 · 20 Melvor Cartography POIs",
    netSlots: 3,
    goal: { type: "melvorPois", qty: 20 },
  },
  {
    taskId: "melvorAoD:AoD16",
    namespace: "melvorAoD",
    label: "AoD16 · 100x Nagaia kills",
    netSlots: 20,
    goal: { type: "monster", monsterId: "melvorAoD:Nagaia", qty: 100, unitLabel: "kills", baseHours: 18 },
  },
  {
    taskId: "melvorAoD:AoD17",
    namespace: "melvorAoD",
    label: "AoD17 · 75 Melvor Cartography POIs",
    netSlots: 10,
    goal: { type: "melvorPois", qty: 75 },
  },
  {
    taskId: "melvorAoD:AoD18",
    namespace: "melvorAoD",
    label: "AoD18 · 132 Melvor Cartography POIs",
    netSlots: 20,
    goal: { type: "melvorPois", qty: 132 },
  },
  {
    taskId: "melvorItA:ItA8",
    namespace: "melvorItA",
    label: "ItA8 · 1x Abyssara kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:Abyssara", qty: 1, unitLabel: "kill", baseHours: 15 },
  },
  {
    taskId: "melvorItA:ItA17",
    namespace: "melvorItA",
    label: "ItA17 · 1x Blighted Enhancement (Superior)",
    netSlots: 10,
    goal: {
      type: "item",
      itemId: "melvorItA:Blighted_Enhancement_Superior",
      qty: 1,
      unitLabel: "enhancement",
      baseHours: 25,
    },
  },
  {
    taskId: "melvorItA:ItA19",
    namespace: "melvorItA",
    label: "ItA19 · 1x Felth kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:Felth", qty: 1, unitLabel: "kill", baseHours: 20 },
  },
  {
    taskId: "melvorItA:ItA29",
    namespace: "melvorItA",
    label: "ItA29 · 1x Karn kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:Karn", qty: 1, unitLabel: "kill", baseHours: 25 },
  },
  {
    taskId: "melvorItA:ItA39",
    namespace: "melvorItA",
    label: "ItA39 · 1x Fear Enhancement (Superior)",
    netSlots: 10,
    goal: {
      type: "item",
      itemId: "melvorItA:Fear_Enhancement_Superior",
      qty: 1,
      unitLabel: "enhancement",
      baseHours: 35,
    },
  },
  {
    taskId: "melvorItA:ItA40",
    namespace: "melvorItA",
    label: "ItA40 · 1x Vruul kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:Vruul", qty: 1, unitLabel: "kill", baseHours: 35 },
  },
  {
    taskId: "melvorItA:ItA50",
    namespace: "melvorItA",
    label: "ItA50 · 1x Anketh kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:Anketh", qty: 1, unitLabel: "kill", baseHours: 45 },
  },
  {
    taskId: "melvorItA:ItA59",
    namespace: "melvorItA",
    label: "ItA59 · 1x Nightmare Enhancement (Superior)",
    netSlots: 10,
    goal: {
      type: "item",
      itemId: "melvorItA:Nightmare_Enhancement_Superior",
      qty: 1,
      unitLabel: "enhancement",
      baseHours: 50,
    },
  },
  {
    taskId: "melvorItA:ItA60",
    namespace: "melvorItA",
    label: "ItA60 · 1x ZaKul kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:ZaKul", qty: 1, unitLabel: "kill", baseHours: 55 },
  },
  {
    taskId: "melvorItA:ItA70",
    namespace: "melvorItA",
    label: "ItA70 · 1x Overlords Enhancement (Superior)",
    netSlots: 10,
    goal: {
      type: "item",
      itemId: "melvorItA:Overlords_Enhancement_Superior",
      qty: 1,
      unitLabel: "enhancement",
      baseHours: 65,
    },
  },
  {
    taskId: "melvorItA:ItA71",
    namespace: "melvorItA",
    label: "ItA71 · 1x Nhilus kill",
    netSlots: 3,
    goal: { type: "monster", monsterId: "melvorItA:Nhilus", qty: 1, unitLabel: "kill", baseHours: 70 },
  },
  {
    taskId: "melvorItA:ItA72",
    namespace: "melvorItA",
    label: "ItA72 · 1x Xon (Phase 3) kill",
    netSlots: 69,
    goal: { type: "monster", monsterId: "melvorItA:Xon3", qty: 1, unitLabel: "kill", baseHours: 90 },
  },
];

type ArchaeologySkillEntry = {
  skillSpecific?: {
    museum?: { donated?: unknown; items?: Record<string, unknown> };
  };
};
type TownshipSkillEntry = { skillSpecific?: { tasksCompleted?: unknown } };
type CartographySkillEntry = {
  skillSpecific?: {
    worldMaps?: Record<
      string,
      {
        hexes?: Record<string, Record<string, number>>;
        pois?: Record<string, { discovered?: boolean; surveyOrder?: number }>;
        bonuses?: Record<string, boolean>;
      }
    >;
  };
};
type AgilitySkillEntry = {
  xp?: number;
  abyssalXp?: number;
  skillSpecific?: {
    courses?: Record<string, { builtObstacles?: Record<string, string>; builtPillars?: Record<string, string> }>;
  };
};
type AstrologySkillEntry = {
  xp?: number;
  mastery?: { actionMastery?: Record<string, number> };
  skillSpecific?: {
    actions?: Array<{ recipe?: string; uniqueModsBought?: number[] }>;
  };
};

export function bankSlotNextCostGp(shopSlotsPurchased: number): number {
  const level = Math.max(0, shopSlotsPurchased) + 2;
  const cost = Math.floor((2_654_570 * 50 * level) / Math.pow(142_015, 163 / (120 + level)));
  return cost < 5_000_000 ? cost : 5_000_000;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function buildBankQtyMap(parsed: ParsedMelvorSave): Map<string, number> {
  const map = new Map<string, number>();
  for (const tab of parsed.bank?.tabs ?? []) {
    for (const [id, qty] of Object.entries(tab ?? {})) {
      if (typeof qty === "number" && Number.isFinite(qty) && qty > 0) {
        map.set(id, (map.get(id) ?? 0) + qty);
      }
    }
  }
  return map;
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1_000)}k`;
  return n.toLocaleString();
}

function makeSource(
  base: Omit<BankSlotSource, "hoursPerSlot">
): BankSlotSource {
  const hoursPerSlot =
    base.hoursEstimate / Math.max(1, base.slotsGranted);
  return { ...base, hoursPerSlot };
}

function readMuseumState(parsed: ParsedMelvorSave): {
  donatedCount: number;
  claimedFlags: Record<string, boolean>;
} {
  const entry = parsed.skills?.["melvorAoD:Archaeology"] as ArchaeologySkillEntry | undefined;
  const museum = entry?.skillSpecific?.museum;
  const donatedCount = asStringArray(museum?.donated).length;
  const claimedFlags: Record<string, boolean> = {};
  for (const [key, val] of Object.entries(museum?.items ?? {})) {
    if (val === true) claimedFlags[key] = true;
  }
  return { donatedCount, claimedFlags };
}

function readCartographyState(
  parsed: ParsedMelvorSave,
  cartographyPois?: BankSlotAdviceOptions["cartographyPois"]
): {
  discoveredMelvorPois: number;
  surveyedReadyMelvorPois: number;
  masteredMelvorHexes: number;
  claimedBonuses: Record<string, boolean>;
} {
  const entry = parsed.skills?.["melvorAoD:Cartography"] as CartographySkillEntry | undefined;
  const melvorMap = entry?.skillSpecific?.worldMaps?.["melvorAoD:Melvor"];
  const pois = melvorMap?.pois ?? {};
  const hexes = melvorMap?.hexes ?? {};
  const poiIds = new Set<string>(Object.keys(pois));
  for (const [id, meta] of Object.entries(cartographyPois ?? {})) {
    if (!meta.mapId || meta.mapId === "melvorAoD:Melvor") {
      poiIds.add(id);
    }
  }

  let discoveredMelvorPois = 0;
  let surveyedReadyMelvorPois = 0;
  for (const poiId of poiIds) {
    const poi = pois[poiId];
    if (poi?.discovered) {
      discoveredMelvorPois += 1;
      continue;
    }
    const hasSurveyOrder =
      typeof poi?.surveyOrder === "number" && poi.surveyOrder !== CARTOGRAPHY_SURVEY_ORDER_UNSET;
    const coords = cartographyPois?.[poiId];
    const hexXp =
      coords && typeof coords.q === "number" && typeof coords.r === "number"
        ? hexes[String(coords.q)]?.[String(coords.r)]
        : undefined;
    const isMastered = typeof hexXp === "number" && hexXp >= CARTOGRAPHY_HEX_MASTERED_SURVEYS;
    if (hasSurveyOrder || isMastered) {
      surveyedReadyMelvorPois += 1;
    }
  }
  let masteredMelvorHexes = 0;
  for (const col of Object.values(hexes)) {
    for (const surveys of Object.values(col ?? {})) {
      if (typeof surveys === "number" && surveys >= CARTOGRAPHY_HEX_MASTERED_SURVEYS) {
        masteredMelvorHexes += 1;
      }
    }
  }
  const claimedBonuses: Record<string, boolean> = {};
  for (const [key, val] of Object.entries(melvorMap?.bonuses ?? {})) {
    if (val === true) claimedBonuses[key] = true;
  }
  return { discoveredMelvorPois, surveyedReadyMelvorPois, masteredMelvorHexes, claimedBonuses };
}

function readBuiltPillars(parsed: ParsedMelvorSave): Set<string> {
  const entry = parsed.skills?.["melvorD:Agility"] as AgilitySkillEntry | undefined;
  const built = new Set<string>();
  for (const course of Object.values(entry?.skillSpecific?.courses ?? {})) {
    for (const pillarId of Object.values(course?.builtPillars ?? {})) {
      if (typeof pillarId === "string") built.add(pillarId);
    }
  }
  return built;
}

function pillarHasCompleteCourse(parsed: ParsedMelvorSave, realm: string, pillarId: string): boolean {
  const entry = parsed.skills?.["melvorD:Agility"] as AgilitySkillEntry | undefined;
  const required = agilityPillarRequiredSlots(pillarId);
  return required !== undefined
    && activeAgilityObstacleIds(entry?.skillSpecific?.courses?.[realm]?.builtObstacles).length >= required;
}

function readCompletedTownshipTasks(parsed: ParsedMelvorSave): Set<string> {
  const entry = parsed.skills?.["melvorD:Township"] as TownshipSkillEntry | undefined;
  return new Set(asStringArray(entry?.skillSpecific?.tasksCompleted));
}

function evaluateAllSources(
  parsed: ParsedMelvorSave,
  cap: BankCapacityEstimate,
  options: BankSlotAdviceOptions
): {
  all: BankSlotSource[];
  nextShopSlot: BankSlotRecommendation["nextShopSlot"];
  nextAbyssalShopSlot?: BankSlotRecommendation["nextAbyssalShopSlot"];
} {
  const activeNs = new Set(parsed.header?.activeNamespaces ?? ["melvorD", "melvorF"]);
  const hasFull = activeNs.has("melvorF");
  const hasTotH = activeNs.has("melvorTotH");
  const hasAoD = activeNs.has("melvorAoD");
  const hasItA = activeNs.has("melvorItA");

  const bankQty = buildBankQtyMap(parsed);
  const completedTasks = readCompletedTownshipTasks(parsed);
  const builtPillars = readBuiltPillars(parsed);
  const currentGp = options.currentGp ?? parsed.header?.gp ?? 0;
  const totalGpPerHour = Math.max(0, (options.activeGpPerHour ?? 0) + (options.passiveGpPerHour ?? 0));
  const currentAp = parsed.currencies?.["melvorItA:AbyssalPieces"]?.quantity ?? 0;

  const all: BankSlotSource[] = [];

  // 1. Unclaimed Bank_Slot_Token items already sitting in the player's bank.
  const bankTokens = bankQty.get("melvorF:Bank_Slot_Token") ?? 0;
  if (bankTokens > 0) {
    const veryHard0Open = hasFull && !completedTasks.has("melvorF:VeryHard0");
    all.push(
      makeSource({
        id: "melvorF:Bank_Slot_Token:in-bank",
        label: `Claim Bank Slot Tokens in bank (${bankTokens}x)`,
        kind: "bankToken",
        slotsGranted: bankTokens,
        claimed: false,
        claimableNow: true,
        progressLabel: `${bankTokens} ready in bank`,
        ...(veryHard0Open
          ? {
              note:
                bankTokens >= 5
                  ? "Turn in Township VeryHard0 first (trades 5 tokens for 10, net +5)."
                  : "Consider saving up to 5 tokens for Township VeryHard0 (returns 10 tokens).",
            }
          : {}),
        hoursEstimate: 0,
      })
    );
  }

  // 2. Base / Full GP Shop slot (`melvorD:Extra_Bank_Slot`).
  const shopAvailable = !cap.atHardcoreShopCap;
  const costGp = options.nextShopSlotCostGp ?? bankSlotNextCostGp(cap.shopSlotsPurchased);
  const gpDeficit = Math.max(0, costGp - currentGp);
  const shopHours =
    gpDeficit === 0 ? 0 : totalGpPerHour > 0 ? gpDeficit / totalGpPerHour : Number.POSITIVE_INFINITY;
  const nextShopSlot: BankSlotRecommendation["nextShopSlot"] = {
    available: shopAvailable,
    costGp: shopAvailable ? costGp : 0,
    atHardcoreCap: cap.atHardcoreShopCap,
    ...(shopAvailable && Number.isFinite(shopHours) ? { hoursEstimate: shopHours } : {}),
  };
  if (shopAvailable) {
    all.push(
      makeSource({
        id: "melvorD:Extra_Bank_Slot",
        label: `Shop: Extra Bank Slot (${formatCompact(costGp)} GP)`,
        kind: "shop",
        slotsGranted: 1,
        claimed: false,
        claimableNow: gpDeficit === 0,
        progressLabel:
          gpDeficit === 0
            ? `${formatCompact(currentGp)} / ${formatCompact(costGp)} GP (affordable now)`
            : `${formatCompact(currentGp)} / ${formatCompact(costGp)} GP (${cap.shopSlotsPurchased}${cap.isHardcore ? `/${HARDCORE_GP_SHOP_CAP}` : ""} bought)`,
        hoursEstimate: shopHours,
      })
    );
  }

  // 3. Into the Abyss AP Shop slot (`melvorItA:Extra_Bank_Slot`).
  let nextAbyssalShopSlot: BankSlotRecommendation["nextAbyssalShopSlot"];
  if (hasItA) {
    const abyssalAvailable = !cap.atAbyssalHardcoreShopCap;
    const apDeficit = Math.max(0, ABYSSAL_SLOT_COST_AP - currentAp);
    const abyssalHours = apDeficit === 0 ? 0 : apDeficit / ABYSSAL_AP_PER_HOUR_FALLBACK;
    nextAbyssalShopSlot = {
      available: abyssalAvailable,
      costAp: abyssalAvailable ? ABYSSAL_SLOT_COST_AP : 0,
      atHardcoreCap: cap.atAbyssalHardcoreShopCap,
      ...(abyssalAvailable ? { hoursEstimate: abyssalHours } : {}),
    };
    if (abyssalAvailable) {
      all.push(
        makeSource({
          id: "melvorItA:Extra_Bank_Slot",
          label: `Shop (ItA): Extra Bank Slot (${formatCompact(ABYSSAL_SLOT_COST_AP)} AP)`,
          kind: "abyssalShop",
          slotsGranted: 1,
          claimed: false,
          claimableNow: apDeficit === 0,
          progressLabel:
            apDeficit === 0
              ? `${formatCompact(currentAp)} / 5.0M AP (affordable now)`
              : `${formatCompact(currentAp)} / 5.0M AP (${cap.abyssalShopSlotsPurchased}${cap.isHardcore ? "/88" : ""} bought)`,
          hoursEstimate: abyssalHours,
        })
      );
    }
  }

  // 4. Non-token Agility Pillars granting `melvorD:bankSpace`.
  const agilitySkill = parsed.skills?.["melvorD:Agility"] as AgilitySkillEntry | undefined;
  const agilityLevel = xpToLevel(agilitySkill?.xp ?? 0, 120);
  if (hasFull) {
    const built = builtPillars.has("melvorF:PillarofGenerosity");
    const courseReady = pillarHasCompleteCourse(parsed, "melvorD:Melvor", "melvorF:PillarofGenerosity");
    const goldBars = bankQty.get("melvorD:Gold_Bar") ?? 0;
    const silverBars = bankQty.get("melvorD:Silver_Bar") ?? 0;
    const ready = !built && courseReady && agilityLevel >= 99 && currentGp >= 50_000_000 && goldBars >= 5_000 && silverBars >= 5_000;
    const levelGapHours = Math.max(0, 99 - agilityLevel) * 1.2;
    const gpGapHours =
      currentGp >= 50_000_000
        ? 0
        : totalGpPerHour > 0
          ? (50_000_000 - currentGp) / totalGpPerHour
          : 25;
    const barGapHours =
      (Math.max(0, 5_000 - goldBars) + Math.max(0, 5_000 - silverBars)) / 1_200;
    all.push(
      makeSource({
        id: "melvorF:PillarofGenerosity",
        label: "Agility Pillar: Pillar of Generosity (+10 slots)",
        kind: "agilityPillar",
        slotsGranted: 10,
        claimed: built,
        claimableNow: ready,
        progressLabel: built
          ? courseReady ? "Active in Agility course" : "Built, inactive until the first 10 obstacle slots are filled"
          : `Lv ${agilityLevel}/99 Agility · ${formatCompact(currentGp)}/50M GP · ${formatCompact(goldBars)}/5k Gold · ${formatCompact(silverBars)}/5k Silver`,
        note: "Requires the first 10 obstacle slots filled and replacing your current Melvor Agility pillar if another is built. Estimates exclude missing course construction.",
        hoursEstimate: built || ready ? 0 : levelGapHours + gpGapHours + barGapHours,
      })
    );
  }
  if (hasTotH) {
    const built = builtPillars.has("melvorTotH:ElitePillarOfEndowment");
    const courseReady = pillarHasCompleteCourse(parsed, "melvorD:Melvor", "melvorTotH:ElitePillarOfEndowment");
    const carrionLogs = bankQty.get("melvorTotH:Carrion_Logs") ?? 0;
    const diviniteBars = bankQty.get("melvorTotH:Divinite_Bar") ?? 0;
    const ready =
      !built &&
      courseReady &&
      agilityLevel >= 120 &&
      currentGp >= 250_000_000 &&
      carrionLogs >= 10_000 &&
      diviniteBars >= 10_000;
    const levelGapHours = Math.max(0, 120 - agilityLevel) * 2.5;
    const gpGapHours =
      currentGp >= 250_000_000
        ? 0
        : totalGpPerHour > 0
          ? (250_000_000 - currentGp) / totalGpPerHour
          : 60;
    const matGapHours =
      (Math.max(0, 10_000 - carrionLogs) + Math.max(0, 10_000 - diviniteBars)) / 1_000;
    all.push(
      makeSource({
        id: "melvorTotH:ElitePillarOfEndowment",
        label: "Agility Elite Pillar: Elite Pillar of Endowment (+50 slots)",
        kind: "agilityPillar",
        slotsGranted: 50,
        claimed: built,
        claimableNow: ready,
        progressLabel: built
          ? courseReady ? "Active in Agility course" : "Built, inactive until all 15 obstacle slots are filled"
          : `Lv ${agilityLevel}/120 Agility · ${formatCompact(currentGp)}/250M GP · ${formatCompact(carrionLogs)}/10k Carrion Logs · ${formatCompact(diviniteBars)}/10k Divinite Bars`,
        note: "Requires all 15 obstacle slots filled. Estimates exclude missing course construction.",
        hoursEstimate: built || ready ? 0 : levelGapHours + gpGapHours + matGapHours,
      })
    );
  }
  if (hasItA) {
    const built = builtPillars.has("melvorItA:SlothObelisk");
    const courseReady = pillarHasCompleteCourse(parsed, "melvorItA:Abyssal", "melvorItA:SlothObelisk");
    const voidiaLogs = bankQty.get("melvorItA:Voidia_Logs") ?? 0;
    const netheriteBars = bankQty.get("melvorItA:Netherite_Bar") ?? 0;
    const ready = !built && courseReady && currentAp >= 250_000_000 && voidiaLogs >= 30_000 && netheriteBars >= 30_000;
    const apGapHours = Math.max(0, 250_000_000 - currentAp) / ABYSSAL_AP_PER_HOUR_FALLBACK;
    const matGapHours =
      (Math.max(0, 30_000 - voidiaLogs) + Math.max(0, 30_000 - netheriteBars)) / 1_500;
    all.push(
      makeSource({
        id: "melvorItA:SlothObelisk",
        label: "Agility Abyssal Pillar: Sloth Obelisk (+50 slots)",
        kind: "agilityPillar",
        slotsGranted: 50,
        claimed: built,
        claimableNow: ready,
        progressLabel: built
          ? courseReady ? "Active in Abyssal Agility course" : "Built, inactive until all 12 obstacle slots are filled"
          : `${formatCompact(currentAp)}/250M AP · ${formatCompact(voidiaLogs)}/30k Voidia Logs · ${formatCompact(netheriteBars)}/30k Netherite Bars`,
        note: "Requires all 12 Abyssal obstacle slots filled. Estimates exclude missing course construction.",
        hoursEstimate: built || ready ? 0 : Math.max(40, apGapHours + matGapHours),
      })
    );
  }

  // 5. Non-token Astrology `melvorTotH:Rosaniya` unique modifier (+10 slots/rank, up to +50).
  if (hasTotH) {
    const astroSkill = parsed.skills?.["melvorD:Astrology"] as AstrologySkillEntry | undefined;
    const astroLevel = xpToLevel(astroSkill?.xp ?? 0, 120);
    const rosaniyaMasteryXp = astroSkill?.mastery?.actionMastery?.["melvorTotH:Rosaniya"] ?? 0;
    const rosaniyaMastery = xpToLevel(rosaniyaMasteryXp, 99);
    const rosaniyaEntry = astroSkill?.skillSpecific?.actions?.find(
      (entry) => entry.recipe === "melvorTotH:Rosaniya"
    );
    const ranksBought = Math.max(
      0,
      Math.min(ROSANIYA_COSTS.length, rosaniyaEntry?.uniqueModsBought?.[ROSANIYA_SLOT_INDEX] ?? 0)
    );
    const maxed = ranksBought >= ROSANIYA_COSTS.length;
    const goldenStardust = bankQty.get("melvorF:Golden_Stardust") ?? 0;
    const nextCost = maxed ? 0 : ROSANIYA_COSTS[ranksBought]!;
    const ready = !maxed && astroLevel >= 110 && rosaniyaMastery >= 60 && goldenStardust >= nextCost;
    const levelGapHours = Math.max(0, 110 - astroLevel) * 1.5;
    const masteryGapHours = Math.max(0, 60 - rosaniyaMastery) * 0.2;
    const dustGapHours = Math.max(0, nextCost - goldenStardust) / 60;
    all.push(
      makeSource({
        id: "melvorTotH:Rosaniya:bankSpace",
        label: maxed
          ? "Astrology: Rosaniya (+50 slots, maxed)"
          : `Astrology: Rosaniya rank ${ranksBought + 1}/5 (+10 slots, ${nextCost} Golden Stardust)`,
        kind: "astrology",
        slotsGranted: maxed ? 50 : 10,
        claimed: maxed,
        claimableNow: ready,
        progressLabel: maxed
          ? "5 / 5 ranks bought (+50 slots)"
          : `Lv ${astroLevel}/110 Astrology · Mastery ${rosaniyaMastery}/60 · ${goldenStardust.toLocaleString()}/${nextCost} Golden Stardust (${ranksBought}/5 bought)`,
        hoursEstimate: maxed || ready ? 0 : levelGapHours + masteryGapHours + dustGapHours,
      })
    );
  }

  // 6. Archaeology Museum milestones (`melvorAoD` only; claimed flags live in `museum.items`).
  if (hasAoD) {
    const { donatedCount, claimedFlags } = readMuseumState(parsed);
    for (const milestone of MUSEUM_TOKEN_MILESTONES) {
      const key = `melvorAoD:${milestone.count}`;
      const claimed = claimedFlags[key] === true;
      const claimableNow = !claimed && donatedCount >= milestone.count;
      const remaining = Math.max(0, milestone.count - donatedCount);
      all.push(
        makeSource({
          id: `melvorF:Bank_Slot_Token:museum-${milestone.count}`,
          label: `Archaeology Museum (${milestone.count} donations · +${milestone.tokens} ${milestone.tokens === 1 ? "slot" : "slots"})`,
          kind: "museumMilestone",
          slotsGranted: milestone.tokens,
          milestoneLevel: milestone.count,
          claimed,
          claimableNow,
          progressLabel: claimed
            ? `Claimed (${donatedCount} donated)`
            : `${Math.min(donatedCount, milestone.count)} / ${milestone.count} donations`,
          hoursEstimate: claimed || claimableNow ? 0 : remaining * MUSEUM_DONATION_HOURS_EACH,
        })
      );
    }

    // 7. Cartography Hex Mastery token milestones (`melvorAoD` only).
    const { masteredMelvorHexes, claimedBonuses } = readCartographyState(parsed);
    for (const milestone of CARTOGRAPHY_MASTERY_MILESTONES) {
      const key = `melvorAoD:${milestone.masteredHexes}`;
      const claimed = claimedBonuses[key] === true;
      const claimableNow = !claimed && masteredMelvorHexes >= milestone.masteredHexes;
      const remaining = Math.max(0, milestone.masteredHexes - masteredMelvorHexes);
      all.push(
        makeSource({
          id: `melvorF:Bank_Slot_Token:cartography-${milestone.masteredHexes}`,
          label: `Cartography Hex Mastery (${milestone.masteredHexes} hexes · +${milestone.tokens} slots)`,
          kind: "cartographyMastery",
          slotsGranted: milestone.tokens,
          milestoneLevel: milestone.masteredHexes,
          claimed,
          claimableNow,
          progressLabel: claimed
            ? `Claimed (${masteredMelvorHexes} mastered)`
            : `${Math.min(masteredMelvorHexes, milestone.masteredHexes)} / ${milestone.masteredHexes} mastered hexes`,
          hoursEstimate: claimed || claimableNow ? 0 : remaining * CARTOGRAPHY_HEX_MASTERY_HOURS_EACH,
        })
      );
    }
  }

  // 8. Township tasks awarding `melvorF:Bank_Slot_Token` (gated on active namespaces; completed = claimed).
  const cartoState = hasAoD ? readCartographyState(parsed, options.cartographyPois) : undefined;
  const cartoPois = cartoState?.discoveredMelvorPois ?? 0;
  const cartoSurveyedReady = cartoState?.surveyedReadyMelvorPois ?? 0;
  for (const task of TOWNSHIP_TOKEN_TASKS) {
    if (!activeNs.has(task.namespace)) continue;
    const claimed = completedTasks.has(task.taskId);
    let current = 0;
    let target = 1;
    let unit = "";
    let estimatedHours = 0;
    let progressLabel: string;
    let note: string | undefined;

    if (task.goal.type === "item") {
      current = bankQty.get(task.goal.itemId) ?? 0;
      target = task.goal.qty;
      unit = task.goal.unitLabel;
      const remFrac = Math.max(0, target - current) / Math.max(1, target);
      estimatedHours = remFrac * task.goal.baseHours;
      progressLabel = claimed
        ? "Completed"
        : `${Math.min(current, target).toLocaleString()} / ${target.toLocaleString()} ${unit}`;
    } else if (task.goal.type === "monster") {
      current = parsed.stats?.monsters?.[task.goal.monsterId]?.KilledByPlayer ?? 0;
      target = task.goal.qty;
      unit = task.goal.unitLabel;
      const remFrac = Math.max(0, target - current) / Math.max(1, target);
      estimatedHours = remFrac * task.goal.baseHours;
      progressLabel = claimed
        ? "Completed"
        : `${Math.min(current, target).toLocaleString()} / ${target.toLocaleString()} ${unit}`;
    } else {
      current = cartoPois;
      target = task.goal.qty;
      const remaining = Math.max(0, target - current);
      const readyToTravel = Math.min(remaining, cartoSurveyedReady);
      const unsurveyed = Math.max(0, remaining - readyToTravel);
      estimatedHours =
        readyToTravel * CARTOGRAPHY_POI_TRAVEL_HOURS_EACH +
        unsurveyed * CARTOGRAPHY_POI_HOURS_EACH;
      progressLabel = claimed
        ? "Completed"
        : cartoSurveyedReady > 0
          ? `${Math.min(current, target).toLocaleString()} / ${target.toLocaleString()} discovered · ${cartoSurveyedReady.toLocaleString()} surveyed ready`
          : `${Math.min(current, target).toLocaleString()} / ${target.toLocaleString()} POIs`;
      if (!claimed && remaining > 0 && cartoSurveyedReady > 0) {
        note =
          "Surveyed POIs still require traveling to discover (~0.01h each); hidden POIs may require gear or prerequisite unlocks.";
      }
    }

    const claimableNow = !claimed && current >= target;
    all.push(
      makeSource({
        id: `melvorF:Bank_Slot_Token:${task.taskId}`,
        label: `Township ${task.label} (+${task.netSlots} ${task.netSlots === 1 ? "slot" : "slots"})`,
        kind: "townshipTask",
        slotsGranted: task.netSlots,
        taskId: task.taskId,
        claimed,
        claimableNow,
        progressLabel,
        ...(note ? { note } : {}),
        hoursEstimate: claimed || claimableNow ? 0 : estimatedHours,
      })
    );
  }

  // 9. Elemental God Dungeon chests (repeatable base-game fallback).
  if (hasFull) {
    all.push(
      makeSource({
        id: "melvorF:Bank_Slot_Token:dungeon-chest",
        label: "Elemental God Dungeon chests (~1.25% Bank Slot Token, repeatable)",
        kind: "dungeonChest",
        slotsGranted: 1,
        claimed: false,
        claimableNow: false,
        progressLabel: "Repeatable drop (~80 chests / token)",
        ratePct: ELEMENTAL_GOD_DUNGEON_TOKEN_RATE_PCT,
        hoursEstimate:
          (100 / ELEMENTAL_GOD_DUNGEON_TOKEN_RATE_PCT) * ELEMENTAL_GOD_DUNGEON_CHEST_HOURS_ESTIMATE,
      })
    );
  }

  return { all, nextShopSlot, nextAbyssalShopSlot };
}

function sourcePriorityTier(kind: BankSlotSourceKind): number {
  if (kind === "bankToken") return 0;
  if (kind === "shop" || kind === "abyssalShop") return 2;
  return 1;
}

/**
 * Hardcore- and expansion-aware "quickest additional bank space" advisory.
 * Evaluates all Melvor Idle v1.3.1 sources of bank slots (tokens in bank, GP/AP shop slots,
 * Agility Pillars, Astrology Rosaniya, Archaeology Museum milestones, Cartography Hex Mastery,
 * Township tasks, and Elemental God Dungeon chests).
 */
export function computeBankSlotAdvice(
  parsed: ParsedMelvorSave,
  options: BankSlotAdviceOptions = {}
): BankSlotRecommendation {
  const cap = estimateBankCapacity(parsed);
  const { all, nextShopSlot, nextAbyssalShopSlot } = evaluateAllSources(parsed, cap, options);

  const available = all
    .filter((source) => !source.claimed)
    .sort((a, b) => {
      if (a.claimableNow !== b.claimableNow) return a.claimableNow ? -1 : 1;
      if (a.claimableNow && b.claimableNow) {
        const tierDiff = sourcePriorityTier(a.kind) - sourcePriorityTier(b.kind);
        if (tierDiff !== 0) return tierDiff;
        if (a.slotsGranted !== b.slotsGranted) return b.slotsGranted - a.slotsGranted;
        return a.id.localeCompare(b.id);
      }
      if (a.hoursEstimate !== b.hoursEstimate) return a.hoursEstimate - b.hoursEstimate;
      if (a.slotsGranted !== b.slotsGranted) return b.slotsGranted - a.slotsGranted;
      const tierDiff = sourcePriorityTier(a.kind) - sourcePriorityTier(b.kind);
      if (tierDiff !== 0) return tierDiff;
      return a.id.localeCompare(b.id);
    });

  const completedSources = all.filter((source) => source.claimed);
  // Course construction time is not modeled; do not rank its incomplete estimate.
  const best = available.find((source) => source.kind !== "agilityPillar"
    || pillarHasCompleteCourse(parsed, source.id.startsWith("melvorItA:") ? "melvorItA:Abyssal" : "melvorD:Melvor", source.id));

  let recommended: BankSlotRecommendation["recommended"];
  if (!best) {
    recommended = {
      id: "none",
      label: "No comparable bank-slot sources detected",
      reason: "Tracked sources are claimed, capped, or require Agility course construction whose time is not modeled.",
      slotsGranted: 0,
    };
  } else {
    let reason: string;
    if (best.kind === "bankToken") {
      reason = best.note
        ? `Already in your bank (+${best.slotsGranted} slots). ${best.note}`
        : `Already in your bank (+${best.slotsGranted} slots) — claim immediately for 0h.`;
    } else if (best.claimableNow && best.kind === "shop") {
      reason = `Affordable right now (${formatCompact(nextShopSlot.costGp)} GP in bank) — fastest +1 slot at 0h.`;
    } else if (best.claimableNow && best.kind === "abyssalShop") {
      reason = `Affordable right now (5.0M AP in bank) — bypasses the base GP Hardcore shop cap at 0h.`;
    } else if (best.claimableNow) {
      reason = `Requirements already satisfied — claim or build now for +${best.slotsGranted} ${best.slotsGranted === 1 ? "slot" : "slots"} (0h).`;
    } else if (best.kind === "shop") {
      reason = Number.isFinite(best.hoursEstimate)
        ? `Fastest single slot: farm ~${best.hoursEstimate.toFixed(1)}h GP to buy the next shop slot (${formatCompact(nextShopSlot.costGp)} GP).`
        : `Buy the next shop slot (${formatCompact(nextShopSlot.costGp)} GP).`;
    } else if (cap.atHardcoreShopCap) {
      reason = `Hardcore GP shop cap reached (${HARDCORE_GP_SHOP_CAP}/${HARDCORE_GP_SHOP_CAP}); fastest remaining path is ~${best.hoursEstimate.toFixed(1)}h for +${best.slotsGranted} ${best.slotsGranted === 1 ? "slot" : "slots"}.`;
    } else {
      reason = `Lowest expected active time: ~${best.hoursEstimate.toFixed(1)}h for +${best.slotsGranted} ${best.slotsGranted === 1 ? "slot" : "slots"}.`;
    }
    recommended = {
      id: best.id,
      label: best.label,
      reason,
      slotsGranted: best.slotsGranted,
      ...(Number.isFinite(best.hoursEstimate) ? { hoursEstimate: best.hoursEstimate } : {}),
    };
  }

  return {
    current: cap,
    nextShopSlot,
    ...(nextAbyssalShopSlot ? { nextAbyssalShopSlot } : {}),
    tokenSources: available,
    completedSources,
    recommended,
  };
}
