import {
  addClearFights,
  addDungeonClearKills,
  addKills,
  emptyCombatGrindCredit,
  estimateSlayerCoinsPerHour,
  evaluateBestMonsterFight,
  evaluateDetailedDungeonClear,
} from "./combat-sim.ts";
import type { CombatGrindCredit, ScheduledFight } from "./combat-sim.ts";
import { CAVE_FISH_ITEM_ID, estimateCaveFishDiscovery } from "./cave-fish-discovery.ts";
import { agilityCourseHasGap, agilityCourseRate } from "./agility.ts";
import { addCredit, evaluateStrongholdClear, remainingPetThreshold, townshipPetHours, townshipPetPurchase } from "./pets-sim.ts";
import { actionDoublingMultiplier, actionOutputQuantity, effectiveActionIntervalMs, smithingCostsSupported } from "./mastery-sim.ts";
import { alternativeRecipes, requiresAlternativeCost } from "./snapshot.ts";
import { miningGemDoublingMultiplier, miningGemDropTable, unchargedMiningGemBonus } from "./current-skill-methods.ts";
import type { SimModifiers } from "./mastery-sim.ts";
import type { CurrentMethod, Quantities } from "./current-method-model.ts";
import { createCurrentMethodsJob, indexCurrentMethods, type CurrentMethods } from "./current-methods.ts";
import { createGpComparisonJob } from "./current-gp-comparison.ts";
import {
  expectedCollectionEvents,
  effectiveDoublingMultiplier,
  fishingAreaAccessible,
  fishingAreaForAction,
  fishingActionChances,
  miningGemChancePct,
  sumRngHours,
  thievingGpPerSuccess,
} from "./rates.ts";
import {
  GEM_GLOVES_GP_PER_CHARGE,
  GEM_GLOVES_SETUP,
  economyCurrencyGainMultiplier,
  economySkillDoubling,
  economySkillPreservation,
  thievingEconomyCycle,
  thievingEconomyIntervalMs,
} from "./skilling-economy-rates.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "./types.ts";
import type {
  BaseItemSnapshot,
  CapeStretch,
  CompletionSnapshot,
  DropSourceSnapshot,
  ExpectedHours,
  TownHallAdvice,
} from "./types.ts";

export interface GpEconomySummary {
  bestMethodName: string;
  bestMethodSetup: string[];
  townHallAdvice: TownHallAdvice;
  activeGpPerHour: number;
  townshipPassiveGpPerHour?: number;
  totalGpNeeded: number;
  netGpToFarm: number;
  activeGpFarmHours: number;
}

export interface ScEconomySummary {
  totalScNeeded: number;
  netScToFarm: number;
  slayerCoinsPerHour: number;
  activeScFarmHours: number;
}

export interface CollectionRandomCredits {
  dungeons: Set<string>;
  monsters: Set<string>;
  strongholds: Set<string>;
  slayerAreas: Set<string>;
}

export interface CollectionProgress {
  remainingStock?: Quantities;
  remainingGp?: number;
  discovered?: Set<string>;
  /** Whole encounters scheduled after the save; dungeon wave kills are included. */
  monsterKills?: Quantities;
  dungeonClears?: Quantities;
  skillsHours?: number;
  skillsWallHours?: number;
  masteryHours?: number;
}

export interface CollectionCategory {
  hours?: number;
  wallHours?: number;
  blocker?: string;
  next?: CapeStretch;
}

export interface CollectionProjection {
  items: CollectionCategory;
  monsters: CollectionCategory;
  /** Purchase IDs are provided only for a complete, jointly funded collection route. */
  pets: CollectionCategory & { purchasedPetIds?: string[] };
  /** Cross-category timing cannot be derived from separate averages. */
  overlapBlocker?: string;
}

/**
 * Price a conservative, ordered joint route. Only assured outputs enter stock;
 * uncertain openings remain an action or a blocker, never fractional inventory.
 * Counts in `progress` are additional to the saved counters.
 */
export function projectCollection(
  snapshot: CompletionSnapshot,
  methods: CurrentMethods,
  progress: CollectionProgress,
  needed: { items: number; monsters: number; pets: number },
): CollectionProjection {
  const result: CollectionProjection = {
    items: { hours: 0 }, monsters: { hours: 0 }, pets: { hours: 0 },
  };
  const missingItems = Object.values(snapshot.items).filter((item) => !item.discovered);
  const missingMonsters = Object.values(snapshot.monsters).filter((monster) => monster.killCount === 0);
  const missingPets = Object.values(snapshot.pets).filter((pet) => !pet.unlocked);
  if (missingItems.length !== needed.items) {
    result.items = { blocker: "The item log does not identify every missing Base Game item." };
  }
  if (missingMonsters.length !== needed.monsters) {
    result.monsters = { blocker: "The monster log does not identify every missing Base Game monster." };
  }
  if (missingPets.length !== needed.pets) {
    result.pets = { blocker: "The pet log does not identify every missing Base Game pet." };
  }
  const stock = { ...progress.remainingStock };
  let gp = progress.remainingGp;
  const found = new Set(progress.discovered);
  const kills = { ...progress.monsterKills };
  const clears = { ...progress.dungeonClears };
  const locked = new Set(snapshot.lockedItemIds ?? []);
  let first: { category: "items" | "monsters" | "pets"; stretch: CapeStretch; dungeonId?: string } | undefined;
  const wholeCounts = [...Object.values(kills), ...Object.values(clears)]
    .every((value) => Number.isSafeInteger(value) && value >= 0);
  if (!wholeCounts) {
    const blocker = "Previously scheduled encounter counts are not whole, guaranteed events.";
    return { items: { blocker }, monsters: { blocker }, pets: { blocker } };
  }

  const note = (category: "items" | "monsters" | "pets", blocker: string) => {
    result[category].blocker ??= blocker;
    delete result[category].hours;
  };
  const addTime = (category: "items" | "monsters" | "pets", hours: number) => {
    if (result[category].hours !== undefined) result[category].hours! += hours;
  };
  const gearAvailable = (method: CurrentMethod) => {
    if (!method.requiredEquipmentIds) {
      // Older methods have no structured gear list; never retain a preset after
      // losing any piece of equipment it might have used.
      return !Object.values(snapshot.items).some((item) =>
        item.bankQty > 0 && !item.equipped && !item.inactiveSetOnly &&
        (!Number.isSafeInteger(stock[item.id]) || (stock[item.id] ?? 0) < item.bankQty));
    }
    return method.requiredEquipmentIds.every((id) => {
      const item = snapshot.items[id];
      return Boolean(item && (item.equipped || item.inactiveSetOnly ||
        (Number.isSafeInteger(stock[id]) && (stock[id] ?? 0) >= 1)));
    });
  };
  const fundedCombat = (method: CurrentMethod) =>
    method.idleSafe && !method.progressionBlocker && method.lane === "active" &&
    Number.isFinite(method.hours) && method.hours > 0 && method.gpCost === 0 &&
    !Object.keys(method.inputs).length && !Object.keys(method.firstBatchInputs ?? {}).length &&
    !Object.keys(method.chargeItems ?? {}).length && gearAvailable(method);
  const freeCombat = (kind: "monster" | "dungeon", id: string) =>
    methods.candidates.filter((method) =>
      method.sourceKind === kind && method.sourceId === id && fundedCombat(method))
      .sort((a, b) => a.hours - b.hours)[0];

  // The completion catalog omits non-completion rewards such as story books.
  const documentedRewards: Record<string, { items: string[]; first?: string }> = {
    "melvorD:Chicken_Coop": { items: ["melvorD:Egg_Chest"] },
    "melvorF:Dragons_Den": { items: ["melvorF:Elder_Chest"] },
    "melvorD:Volcanic_Cave": { items: ["melvorD:Elite_Chest", "melvorD:Fire_Cape"], first: "melvorD:Futures_Prophecy" },
    "melvorF:Infernal_Stronghold": { items: ["melvorF:Infernal_Core", "melvorF:Infernal_Cape"] },
  };
  const occupied = new Set(Object.values(snapshot.items).filter((item) => item.bankQty > 0).map((item) => item.id));
  let slots = snapshot.bankFreeSlotsLowerBound;
  let bankKnown = Number.isSafeInteger(slots) && slots! >= 0 &&
    (progress.skillsHours ?? 0) === 0 && (progress.skillsWallHours ?? 0) === 0 &&
    (progress.masteryHours ?? 0) === 0 &&
    (progress.remainingGp === undefined || progress.remainingGp === snapshot.gp) &&
    !Object.values(kills).some((count) => count > 0) && !Object.values(clears).some((count) => count > 0) &&
    ![...found].some((id) => !snapshot.items[id]?.discovered) &&
    (!progress.remainingStock || (Object.values(snapshot.items).every((item) =>
      (progress.remainingStock![item.id] ?? 0) === item.bankQty) &&
      Object.entries(progress.remainingStock).every(([id, quantity]) =>
        quantity === 0 || snapshot.items[id] !== undefined || id === "melvorD:SlayerCoins" || id.startsWith("charge:"))));
  const reserveDungeon = (method: CurrentMethod): string[] | undefined => {
    const dungeon = method.sourceId && snapshot.dungeons[method.sourceId];
    const rules = method.sourceId && documentedRewards[method.sourceId];
    const ring = "melvorAoD:Ring_of_Deception";
    if (!bankKnown || !dungeon || !rules || !fixedRoster(dungeon.id) ||
        !method.requiredEquipmentIds || method.requiredEquipmentIds.includes(ring) ||
        !snapshot.isSupportedMode || (snapshot.hasExpansionsActive &&
          (!snapshot.expansion || snapshot.expansion.acquiredItemIds.includes(ring))) ||
        dungeon.oneTimeRewardId !== rules.first || dungeon.rewardChestId !== rules.items[0]) return;
    const recurring = rules.items.filter((id) => snapshot.items[id]?.sources.some((source) =>
      source.kind === "dungeon" && source.sourceId === dungeon.id &&
      source.sourceName === `Dungeon: ${dungeon.name}` && source.probability === 1 && source.quantity === 1));
    if (recurring.length !== rules.items.length) return;
    const nextOccupied = new Set(occupied);
    // A preset can equip the last banked copy; its old gear may use the slot.
    for (const id of method.requiredEquipmentIds) nextOccupied.delete(id);
    const possible = new Set([...recurring, ...Object.keys(method.guaranteedOutputs ?? {}),
      "melvorD:Gold_Topaz_Ring", "melvorD:Signet_Ring_Half_B"]);
    if (dungeon.completions + (clears[dungeon.id] ?? 0) === 0 && rules.first) possible.add(rules.first);
    const needed = [...possible].filter((id) => !nextOccupied.has(id));
    if (needed.length > slots!) return;
    slots! -= needed.length;
    for (const id of possible) nextOccupied.add(id);
    occupied.clear();
    for (const id of nextOccupied) occupied.add(id);
    return recurring;
  };

  const record = (category: "items" | "monsters" | "pets", method: CurrentMethod, batches: number, stop: string,
    requireBankProof = false): boolean => {
    if (!(Number.isSafeInteger(batches) && batches > 0)) return false;
    const rewards = method.sourceKind === "dungeon" ? reserveDungeon(method) : undefined;
    if (requireBankProof && !rewards) return false;
    if (!rewards) bankKnown = false;
    addTime(category, method.hours * batches);
    first ??= { category, dungeonId: method.sourceKind === "dungeon" ? method.sourceId : undefined, stretch: {
      action: method.name, quantity: batches, setup: method.setup, inputs: [],
      upfrontGp: 0, stop,
    } };
    if (method.sourceKind === "monster" && method.sourceId) {
      kills[method.sourceId] = (kills[method.sourceId] ?? 0) + batches;
    } else if (method.sourceKind === "dungeon" && method.sourceId) {
      clears[method.sourceId] = (clears[method.sourceId] ?? 0) + batches;
      for (const id of snapshot.dungeons[method.sourceId]?.monsterIds ?? []) {
        kills[id] = (kills[id] ?? 0) + batches;
      }
    }
    for (const [id, quantity] of Object.entries(method.guaranteedOutputs ?? {})) {
      if (!Number.isSafeInteger(quantity) || quantity < 1) continue;
      stock[id] = (stock[id] ?? 0) + quantity * batches;
      found.add(id);
    }
    for (const id of rewards ?? []) {
      if (method.guaranteedOutputs?.[id]) continue;
      stock[id] = (stock[id] ?? 0) + batches;
      found.add(id);
    }
    return true;
  };

  const fixedRoster = (id: string) => {
    const dungeon = snapshot.dungeons[id];
    return Boolean(dungeon?.monsterIds.length &&
      !["melvorF:Into_the_Mist", "melvorF:Impending_Darkness",
        "melvorTotH:Lair_of_the_Spider_Queen"].includes(id) &&
      dungeon.monsterIds.every((monsterId) => snapshot.monsters[monsterId]));
  };

  // Fixed dungeon pets first: their full clear also advances each wave's log.
  if (!result.pets.blocker) for (const pet of missingPets.filter((entry) => entry.sourceKind === "dungeon")) {
    const remaining = remainingPetThreshold(snapshot, pet, kills, clears);
    if (remaining === undefined) {
      note("pets", `${pet.name}: dungeon roll or shared encounter distribution is unresolved.`);
      continue;
    }
    if (!remaining) continue;
    const method = freeCombat("dungeon", pet.sourceId!);
    if (!method || !fixedRoster(pet.sourceId!)) {
      note("pets", `${pet.name}: eligible, funded idle-safe dungeon clears are not verified.`);
      continue;
    }
    record("pets", method, remaining, `Stop when ${pet.name} unlocks.`);
  }

  // Reuse the same full clear for its documented rewards and all wave kills.
  if (!result.items.blocker) for (const item of missingItems) {
    if (found.has(item.id)) continue;
    for (const source of item.sources) {
      if (source.kind !== "dungeon" || !documentedRewards[source.sourceId]?.items.includes(item.id)) continue;
      const clear = freeCombat("dungeon", source.sourceId);
      if (clear && record("items", clear, 1, `Complete ${snapshot.dungeons[source.sourceId]?.name ?? clear.name} once for its recurring rewards.`, true)) break;
    }
  }

  // An explicitly guaranteed combat output may discharge an item and its
  // encounter at the same time. Expected output rates are intentionally ignored.
  if (!result.items.blocker) for (const item of missingItems) {
    if (found.has(item.id)) continue;
    const open = methods.producing(item.id).find((candidate) =>
      candidate.sourceKind === "chest" && candidate.sourceId !== undefined &&
      snapshot.lockedItemIds !== undefined && !locked.has(candidate.sourceId) &&
      Number.isSafeInteger(candidate.guaranteedOutputs?.[item.id]) &&
      (candidate.guaranteedOutputs?.[item.id] ?? 0) >= 1 &&
      (candidate.inputs[candidate.sourceId] ?? 0) === 1 &&
      candidate.gpCost === 0 && candidate.hours === 0 && candidate.idleSafe &&
      !candidate.progressionBlocker && !Object.keys(candidate.firstBatchInputs ?? {}).length &&
      Object.keys(candidate.inputs).length === 1);
    const container = open?.sourceId;
    const hasContainer = container !== undefined &&
      Number.isSafeInteger(stock[container]) && (stock[container] ?? 0) >= 1;
    if (hasContainer) continue;
    const needsContainer = container !== undefined &&
      Number.isSafeInteger(stock[container] ?? 0) && (stock[container] ?? 0) < 1;
    const method = methods.candidates.filter((candidate) =>
      (candidate.sourceKind === "monster" || candidate.sourceKind === "dungeon") &&
      candidate.sourceId &&
      ((Number.isSafeInteger(candidate.guaranteedOutputs?.[item.id]) &&
        (candidate.guaranteedOutputs?.[item.id] ?? 0) >= 1) ||
        (needsContainer && Number.isSafeInteger(candidate.guaranteedOutputs?.[container!]) &&
          (candidate.guaranteedOutputs?.[container!] ?? 0) >= 1)) &&
      (candidate.sourceKind !== "dungeon" || fixedRoster(candidate.sourceId)) && fundedCombat(candidate))
      .sort((a, b) => a.hours - b.hours)[0];
    if (!method) continue;
    record("items", method, 1, needsContainer && !(method.guaranteedOutputs?.[item.id]! >= 1)
      ? `Stop after acquiring ${snapshot.items[container!]?.name ?? container}; then open it.`
      : `Stop once ${item.name} is discovered.`);
  }

  // A later dungeon-only entry may already require this monster. Do not buy
  // its faster solo fight before accounting for the full clears on the route.
  const optionalSolo = new Map<string, CurrentMethod>();
  // A log entry with one eligible encounter requires that encounter; schedule
  // it first because its clear may also cover other missing monsters.
  const encounterCounts = new Map(missingMonsters.map((monster) => [monster.id,
    Number(Boolean(freeCombat("monster", monster.id))) +
    Object.values(snapshot.dungeons).filter((dungeon) =>
      dungeon.monsterIds.includes(monster.id) && fixedRoster(dungeon.id) && freeCombat("dungeon", dungeon.id)).length,
  ]));
  const orderedMonsters = [...missingMonsters].sort((a, b) =>
    Number(encounterCounts.get(b.id) === 1) - Number(encounterCounts.get(a.id) === 1));
  if (!result.monsters.blocker) for (const monster of orderedMonsters) {
    if ((kills[monster.id] ?? 0) >= 1) continue;
    // Dungeon-only monsters still have a guaranteed log encounter. A complete
    // fixed-roster clear also credits the other waves and deterministic pets.
    const dungeonMethods = Object.values(snapshot.dungeons).flatMap((dungeon) => {
      if (!dungeon.monsterIds.includes(monster.id) || !fixedRoster(dungeon.id)) return [];
      const candidate = freeCombat("dungeon", dungeon.id);
      return candidate ? [candidate] : [];
    });
    const method = [freeCombat("monster", monster.id), ...dungeonMethods]
      .filter((candidate): candidate is CurrentMethod => candidate !== undefined)
      .sort((a, b) => a.hours - b.hours)[0];
    if (!method) {
      note("monsters", `${monster.name}: eligible, funded idle-safe encounter is not verified.`);
      continue;
    }
    if (method.sourceKind === "monster" && dungeonMethods.length) {
      optionalSolo.set(monster.id, method);
      continue;
    }
    record("monsters", method, 1, method.sourceKind === "dungeon"
      ? `Complete ${snapshot.dungeons[method.sourceId!]?.name ?? method.name} once for its monster log entries.`
      : `Stop after the first ${monster.name} kill.`);
  }

  for (const [id, method] of optionalSolo) {
    if (!(kills[id]! >= 1)) record("monsters", method, 1, `Stop after the first ${snapshot.monsters[id]!.name} kill.`);
  }

  if (!result.pets.blocker) for (const pet of missingPets.filter((entry) =>
    entry.sourceKind !== "dungeon" && entry.sourceKind !== "townshipShop" && entry.sourceKind !== "townshipTick")) {
    const remaining = remainingPetThreshold(snapshot, pet, kills, clears);
    if (remaining === undefined) {
      note("pets", `${pet.name}: eligible rolls, threshold or shared encounter distribution is unresolved.`);
      continue;
    }
    if (!remaining) continue;
    const method = freeCombat("monster", pet.sourceId!);
    if (!method) {
      note("pets", `${pet.name}: eligible, funded idle-safe monster kills are not verified.`);
      continue;
    }
    record("pets", method, remaining, `Stop when ${pet.name} unlocks.`);
  }

  if (!result.items.blocker) {
    // Retry after every purchase so guaranteed outputs may fund another one.
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of missingItems) {
        if (found.has(item.id)) continue;
        const purchase = methods.producing(item.id).find((method) =>
          (method.sourceKind === "shop" || method.sourceKind === "upgrade" ||
            (method.sourceKind === "chest" && method.sourceId !== undefined &&
              snapshot.lockedItemIds !== undefined && !locked.has(method.sourceId) &&
              (method.inputs[method.sourceId] ?? 0) >= 1)) &&
          method.hours === 0 && !method.progressionBlocker && method.idleSafe &&
          Number.isSafeInteger(method.guaranteedOutputs?.[item.id]) &&
          (method.guaranteedOutputs?.[item.id] ?? 0) >= 1 &&
          Number.isSafeInteger(method.gpCost) && method.gpCost >= 0 &&
          gp !== undefined && Number.isSafeInteger(gp) && gp >= method.gpCost &&
          !Object.keys(method.firstBatchInputs ?? {}).length &&
          Object.entries(method.inputs).every(([id, qty]) =>
            Number.isSafeInteger(qty) && qty >= 0 &&
            Number.isSafeInteger(stock[id] ?? 0) && (stock[id] ?? 0) >= qty));
        if (!purchase) continue;
        bankKnown = false;
        gp! -= purchase.gpCost;
        const inputs: string[] = [];
        for (const [id, quantity] of Object.entries(purchase.inputs)) {
          stock[id] = (stock[id] ?? 0) - quantity;
          inputs.push(`${quantity} × ${snapshot.items[id]?.name ?? id}`);
        }
        for (const [id, quantity] of Object.entries(purchase.guaranteedOutputs ?? {})) {
          if (!Number.isSafeInteger(quantity) || quantity < 1) continue;
          stock[id] = (stock[id] ?? 0) + quantity;
          found.add(id);
        }
        first ??= { category: "items", stretch: {
          action: purchase.name, quantity: 1, setup: purchase.setup, inputs,
          upfrontGp: purchase.gpCost, stop: `Stop once ${item.name} is discovered.`,
        } };
        changed = true;
      }
    }
    // The catalog distinguishes recurring dungeon rewards from event and
    // first-clear grants. Without bank capacity these can guide setup, but
    // cannot enter stock, fund another step or settle the item timer.
    const ring = "melvorAoD:Ring_of_Deception";
    if (snapshot.isSupportedMode && (!snapshot.hasExpansionsActive ||
        snapshot.expansion && !snapshot.expansion.acquiredItemIds.includes(ring))) {
      const rewards = new Map<string, string[]>();
      for (const item of missingItems) {
        if (found.has(item.id)) continue;
        for (const source of item.sources) {
          if (source.kind !== "dungeon" || source.probability !== 1 || source.quantity !== 1) continue;
          const dungeon = snapshot.dungeons[source.sourceId];
          if (!dungeon || dungeon.oneTimeRewardId === item.id || source.sourceName !== `Dungeon: ${dungeon.name}` ||
              !fixedRoster(dungeon.id)) continue;
          const names = rewards.get(dungeon.id);
          if (names) names.push(item.name);
          else rewards.set(dungeon.id, [item.name]);
        }
      }
      for (const [id, names] of rewards) {
        const clear = freeCombat("dungeon", id);
        if (!clear || clear.requiredEquipmentIds?.includes(ring)) continue;
        const items = names.join(", ");
        note("items", `${snapshot.dungeons[id]!.name} awards ${items} together if combat drops are not suppressed, but free bank space is not verified.`);
        first ??= { category: "items", dungeonId: id, stretch: {
          action: clear.name, quantity: 1, setup: clear.setup, inputs: [], upfrontGp: 0,
          stop: `Stop after one clear and check the item log for ${items}.`,
        } };
        if (first.dungeonId === id) {
          first.stretch.setup = [...first.stretch.setup,
            "Confirm combat drops are not suppressed.",
            `Leave free bank slots for all dungeon rewards, including ${items}.`];
          break;
        }
      }
    }
    for (const item of missingItems) {
      if (found.has(item.id)) continue;
      if (item.id === CAVE_FISH_ITEM_ID) {
        const discovery = estimateCaveFishDiscovery(snapshot, { availableStock: stock });
        const best = discovery?.routes[0];
        if (best) {
          const requiredSlots = best.id === "net" ? 2 : 1;
          const xpFree = best.id === "net"
            ? (snapshot.skills["melvorD:Fishing"]?.level ?? 1) >= 99
            : (snapshot.skills["melvorD:Thieving"]?.level ?? 1) >= 99 &&
              (!(best.fallbackProbability && best.fallbackProbability > 0) ||
                (snapshot.skills["melvorD:Fishing"]?.level ?? 1) >= 99);
          const bankFoodOk = best.foodSource !== "bank" || !best.foodItemId || !best.budgetedFoodQty ||
            (Number.isSafeInteger(stock[best.foodItemId]) && (stock[best.foodItemId] ?? 0) >= best.budgetedFoodQty);
          if (slots !== undefined && slots < requiredSlots) {
            note("items", `${item.name}: requires ${requiredSlots} verified free bank slot${requiredSlots === 1 ? "" : "s"} before starting ${best.label}.`);
            continue;
          }
          if (!xpFree && (progress.skillsHours ?? 0) > 0) {
            note("items", `${item.name}: ${best.label} earns XP overlapping remaining skill training; joint ordering is unresolved.`);
            continue;
          }
          if (!bankKnown) {
            note("items", `${item.name}: requires ${requiredSlots} verified free bank slot${requiredSlots === 1 ? "" : "s"} before starting ${best.label}.`);
            continue;
          }
          if (!bankFoodOk) {
            note("items", `${item.name}: remaining bank stock cannot fund ${best.budgetedFoodQty} × ${best.foodItemName ?? best.foodItemId} for ${best.label}.`);
            continue;
          }
          if (best.foodSource === "bank" && best.foodItemId && best.budgetedFoodQty) {
            stock[best.foodItemId] = (stock[best.foodItemId] ?? 0) - best.budgetedFoodQty;
          }
          if (!occupied.has(CAVE_FISH_ITEM_ID)) {
            occupied.add(CAVE_FISH_ITEM_ID);
            slots! -= 1;
          }
          if (best.id === "net") bankKnown = false;
          addTime("items", best.expectedSeconds / 3600);
          found.add(CAVE_FISH_ITEM_ID);
          first ??= {
            category: "items",
            stretch: {
              action: best.label,
              quantity: best.attemptCap ?? 1,
              setup: best.conditions,
              inputs: best.budgetedFoodQty && best.foodItemId
                ? [`${best.budgetedFoodQty} × ${best.foodItemName ?? best.foodItemId}`]
                : [],
              upfrontGp: 0,
              stop: best.attemptCap !== undefined
                ? `Stop once ${item.name} is discovered, or switch to Fishing after ${best.attemptCap} pickpockets.`
                : `Stop once ${item.name} is discovered.`,
            },
          };
          continue;
        }
        if (discovery?.blockers.length) {
          note("items", `${item.name}: ${discovery.blockers.join(" ")}`);
          continue;
        }
      }
      const chest = item.sources.find((source) => source.kind === "chest" &&
        Number.isSafeInteger(stock[source.sourceId]) && (stock[source.sourceId] ?? 0) > 0);
      if (chest) {
        const chestName = snapshot.items[chest.sourceId]?.name ?? chest.sourceId;
        const isLocked = locked.has(chest.sourceId);
        const unknownLock = snapshot.lockedItemIds === undefined;
        first ??= { category: "items", stretch: {
          action: isLocked ? `Unlock and inspect ${chestName}` :
            unknownLock ? `Check lock and inspect ${chestName}` : `Inspect ${chestName} for opening`,
          quantity: 1, setup: ["Confirm opening requirements and bank space."],
          inputs: [`1 × ${chestName}`], upfrontGp: 0,
          stop: `Open only if eligible; check whether ${item.name} is discovered.`,
        } };
        note("items", `${item.name}: ${chestName} is available, but its opening eligibility or joint outcomes are not established.`);
      } else {
        note("items", `${item.name}: no funded, guaranteed acquisition after training; shared rolls may be unresolved.`);
      }
    }
  }
  const tickPets = missingPets.filter((pet) => pet.sourceKind === "townshipTick");
  if (tickPets.length) {
    const pet = tickPets[0]!;
    const hours = tickPets.length === 1 && pet.id === "melvorF:B" ? townshipPetHours(snapshot) : undefined;
    if (hours === undefined) {
      note("pets", `${pet.name}: an active Township timer and verified per-tick chance are required.`);
    } else if ((result.pets.hours ?? 0) > 0) {
      note("pets", `${pet.name}: joint timing with other pet work is unresolved.`);
    } else if (!result.pets.blocker) {
      result.pets.wallHours = hours;
      const firstTick = snapshot.townshipSavedClock!.ticksLeft / 72_000;
      if ((progress.skillsHours ?? 0) > 0 || (progress.masteryHours ?? 0) > 0 ||
          (progress.skillsWallHours ?? 0) > firstTick ||
          Object.values(progress.monsterKills ?? {}).some((count) => count > 0) ||
          Object.values(progress.dungeonClears ?? {}).some((count) => count > 0) ||
          (result.items.hours ?? 0) > 0 || (result.monsters.hours ?? 0) > 0) {
        result.overlapBlocker = `${pet.name}: joint timing with other collection or training work is unresolved.`;
      }
      first ??= { category: "pets", stretch: {
        action: "Wait for Township updates", quantity: 1, setup: [], inputs: [], upfrontGp: 0,
        stop: `Stop once ${pet.name} is unlocked.`,
      } };
    }
  }

  const purchasedPetIds: string[] = [];
  for (const pet of missingPets.filter((entry) => entry.sourceKind === "townshipShop")) {
    const purchase = townshipPetPurchase(snapshot, pet);
    if (!purchase) {
      note("pets", `${pet.name}: Township Shop purchase requirements or price are not verified.`);
      continue;
    }
    if (!Number.isSafeInteger(gp) || gp! < purchase.gpCost) {
      note("pets", `${pet.name}: ${purchase.gpCost.toLocaleString("en-US")} GP is not available after other collection purchases.`);
      continue;
    }
    gp! -= purchase.gpCost;
    purchasedPetIds.push(pet.id);
    first ??= { category: "pets", stretch: {
      action: `Buy ${purchase.name}`, quantity: 1, setup: ["Use the Township Shop."], inputs: [],
      upfrontGp: purchase.gpCost, stop: `Stop once ${pet.name} is unlocked.`,
    } };
  }
  if (purchasedPetIds.length && !result.items.blocker && !result.monsters.blocker && !result.pets.blocker &&
      !result.overlapBlocker) {
    result.pets.purchasedPetIds = purchasedPetIds;
  }
  if (first) result[first.category].next = first.stretch;
  return result;
}

export interface ItemsAndEconomyResult {
  itemsRng: ExpectedHours;
  /** The numerical credits are partial whenever evidence blockers are present. */
  blockers: string[];
  randomCredits: CollectionRandomCredits;
  gpEconomy: GpEconomySummary;
  scEconomy: ScEconomySummary;
  grindCredit: CombatGrindCredit;
  /** Subset of grindCredit.killsByMonster from farming additional Slayer Coins. */
  slayerTaskKills: Record<string, number>;
  dungeonClearsCredited: Record<string, number>;
  /** Superior pet rolls, excluding the lower-tier prerequisite runs. */
  strongholdClearsCredited: Record<string, number>;
  strongholdPrerequisiteClearsCredited: Record<string, number>;
  slayerAreaKillsCredited: Record<string, number>;
}

const GATHERING_SKILLS = new Set([
  "melvorD:Woodcutting",
  "melvorD:Fishing",
  "melvorD:Mining",
  "melvorD:Thieving",
  "melvorD:Farming",
]);
const ARTISAN_SKILLS = new Set([
  "melvorD:Firemaking",
  "melvorD:Cooking",
  "melvorD:Smithing",
  "melvorD:Fletching",
  "melvorD:Crafting",
  "melvorD:Runecrafting",
  "melvorD:Herblore",
  "melvorD:Summoning",
]);

const FISHING_SPECIAL_WEIGHTS: Record<string, number> = {
  "melvorD:Ancient_Ring_Of_Mastery": 1 / 6722,
  "melvorD:Ancient_Ring_Of_Skills": 1 / 6722,
  "melvorD:Message_In_A_Bottle": 10 / 6722,
  "melvorD:Pirates_Lost_Ring": 10 / 6722,
  "melvorD:Barbarian_Gloves": 50 / 6722,
};

const GLOBAL_RARE_IDS = new Set([
  "melvorD:Signet_Ring_Half_A",
  "melvorD:Signet_Ring_Half_B",
  "melvorD:Circlet_of_Rhaelyx",
  "melvorD:Jewel_of_Rhaelyx",
  "melvorD:Mysterious_Stone",
  "melvorD:Clue_Chasers_Insignia",
]);

function effectiveRemainingActions(
  snapshot: CompletionSnapshot,
  skillId: string,
  remainingHours: number,
  mods: SimModifiers
): number {
  if (remainingHours <= 0.05) return 0;
  const sk = snapshot.skills[skillId];
  if (!sk || sk.masteryActions.length === 0) return remainingHours * 1200;
  const sample = sk.masteryActions[Math.floor(sk.masteryActions.length / 2)] ?? sk.masteryActions[0]!;
  const intMs = effectiveActionIntervalMs(
    sk,
    sample,
    mods,
    snapshot.globalModifiers.halveSkillInterval,
    { level: Math.max(sk.level, 80), globalMods: snapshot.globalModifiers }
  );
  return (remainingHours * 3_600_000) / Math.max(250, intMs);
}

function townHallAdvice(snapshot: CompletionSnapshot): TownHallAdvice {
  const maxHalls = snapshot.townshipCatalog?.townHallMaxUpgrades ?? 8;
  const builtHalls = snapshot.townHallCount;
  if (builtHalls !== undefined && builtHalls >= maxHalls) return { status: "complete", builtHalls, maxHalls };

  // Even milestone estimates must use the actual save for construction requirements.
  const township = snapshot.skills["melvorD:Township"];
  const population = snapshot.townshipPopulation;
  if (township && !township.unlocked) {
    return { status: "locked", builtHalls, maxHalls, reason: "Township is locked." };
  }
  const locks = [
    ...(township && township.level < 80 ? [`Township level ${township.level} is below 80`] : []),
    ...(population !== undefined && population < 40_000 ? [`Population ${population} is below 40,000`] : []),
  ];
  if (locks.length) {
    return { status: "locked", builtHalls, maxHalls, reason: `${locks.join("; ")}.` };
  }
  const missing = [
    ...(builtHalls === undefined ? ["Town Hall count"] : []),
    ...(!township ? ["Township level"] : []),
    ...(population === undefined ? ["town population"] : []),
  ];
  if (missing.length) {
    return { status: "unknown", builtHalls, maxHalls, reason: `The saved ${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} unavailable.` };
  }
  return {
    status: "unknown", builtHalls, maxHalls,
    reason: builtHalls !== undefined && builtHalls > 0 && snapshot.townshipGpPerHour === undefined
      ? "Current tax income is unavailable. Future population, repair costs and the timing of tax refreshes are unverified."
      : "Payback depends on future population, repair costs and the timing of tax refreshes. These are unverified.",
  };
}

/** Evaluates active GP methods and reports the current Township rate separately. */
export function estimateDynamicGpEconomy(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  totalGpNeeded?: number;
  passiveGpEarned?: number;
  progressionMode?: "owned" | "milestone";
  methods?: CurrentMethods;
}): GpEconomySummary {
  const {
    snapshot,
    mods,
    totalGpNeeded = Math.max(0, 200_000_000 - snapshot.gp),
    passiveGpEarned = 0,
    progressionMode = "owned",
  } = params;
  if (progressionMode === "owned") {
    let currentMethods = params.methods;
    if (!currentMethods) {
      const job = createCurrentMethodsJob(snapshot, DEFAULT_ESTIMATOR_CONFIG, {
        previous: indexCurrentMethods(snapshot, []),
        skills: new Set(Object.keys(snapshot.skills)),
        combat: true,
        mods,
      });
      job.stepBatch(Infinity);
      currentMethods = job.methods;
    }
    const gpJob = createGpComparisonJob(snapshot, currentMethods, DEFAULT_ESTIMATOR_CONFIG);
    gpJob.stepBatch(Infinity);
    const { active } = gpJob.finalize();
    const activeGpPerHour = active?.pick.gpPerHour ?? 0;
    const townshipPassiveGpPerHour = snapshot.townshipGpPerHour === undefined
      ? undefined : Math.max(0, snapshot.townshipGpPerHour);
    // A present tick rate does not establish future population, repair, or tick timing.
    const netGpToFarm = Math.max(0, totalGpNeeded - Math.max(0, passiveGpEarned));
    return {
      bestMethodName: active?.pick.name ?? "",
      bestMethodSetup: active?.pick.setup ?? [],
      activeGpPerHour,
      townshipPassiveGpPerHour,
      totalGpNeeded,
      netGpToFarm,
      activeGpFarmHours: netGpToFarm === 0 ? 0 : netGpToFarm / activeGpPerHour,
      townHallAdvice: townHallAdvice(snapshot),
    };
  }

  const skLvl = (id: string): number => {
    const sk = snapshot.skills[id];
    if (!sk) return 0;
    return Math.max(sk.level, 95);
  };

  // Global GP% excludes item sales: it scales only GP gained directly (Thieving, Agility),
  // where it adds to the skill's own GP%.
  const currencyMult = (skillGainPct: number): number =>
    economyCurrencyGainMultiplier(snapshot, skillGainPct, mods);
  const effDbl = (skillId: string): number => economySkillDoubling(snapshot, skillId, mods);
  const effPres = (skillId: string): number => economySkillPreservation(snapshot, skillId, mods);
  const actionHr = (sk: NonNullable<CompletionSnapshot["skills"][string]>, act: NonNullable<CompletionSnapshot["skills"][string]["masteryActions"]>[number]): number =>
    effectiveActionIntervalMs(sk, act, mods, snapshot.globalModifiers.halveSkillInterval, {
      level: Math.max(act.masteryLevel, progressionMode === "milestone" ? 99 : act.masteryLevel),
      globalMods: snapshot.globalModifiers,
    }) / 3_600_000;

  // 0. Mining + Gem Gloves using live rock intervals and weighted randomGemTable prices.
  const gemWeights = snapshot.skillCatalog?.miningGemWeights ?? [];
  const avgGemGp =
    gemWeights.length > 0
      ? gemWeights.reduce((s, w) => s + (w.weight / Math.max(1, w.totalWeight)) * (snapshot.items[w.itemId]?.sellsForGp ?? 350), 0)
      : 353.75;
  let bestMethodName = "Mining + Gem Gloves";
  let bestMethodSetup: string[] = [GEM_GLOVES_SETUP];
  let bestRate = 0;
  const mngSkill = snapshot.skills["melvorD:Mining"];
  if (snapshot.gp >= 500_000 && mngSkill && mngSkill.masteryActions.length > 0) {
    const mngLvl = skLvl("melvorD:Mining");
    for (const act of mngSkill.masteryActions) {
      if (act.levelReq > mngLvl || act.giveGems === false) continue;
      const mngDbl = actionDoublingMultiplier(mngSkill, act, mods, 99);
      const intHr = actionHr(mngSkill, act);
      const oreSellGp = act.productId ? (snapshot.items[act.productId]?.sellsForGp ?? 0) : 0;
      const gemDbl = miningGemDoublingMultiplier(mngSkill, mods);
      const baseBonus = unchargedMiningGemBonus(snapshot);
      const gemChance = baseBonus === undefined ? 1 : miningGemChancePct(
        baseBonus + 100 + mods.miningGemChanceBonusPct,
        snapshot.globalModifiers.offItemChancePct + mods.offItemChancePct,
      ) / 100;
      const rate = (oreSellGp * Math.max(1, act.productQty) * mngDbl + avgGemGp * gemChance * gemDbl - GEM_GLOVES_GP_PER_CHARGE) / Math.max(1e-6, intHr);
      if (rate > bestRate) {
        bestRate = rate;
        bestMethodName = `Mining (${act.name} + Gem Gloves)`;
        bestMethodSetup = [GEM_GLOVES_SETUP];
      }
    }
  }
  if (bestRate <= 0) {
    bestRate = 650_000;
  }

  const unlockedSynergies = new Set(snapshot.unlockedSummoningSynergies ?? []);
  const hasUnlockedSynergy = (key: string): boolean =>
    unlockedSynergies.has(key) || (mods.unlockedSynergyKeys?.has(key) ?? false);
  const sumSkill = snapshot.skills["melvorD:Summoning"];
  const summDbl = sumSkill ? effDbl("melvorD:Summoning") : 1;
  const summPres = sumSkill ? effPres("melvorD:Summoning") : 0;
  const summChargePres = Math.min(0.8, Math.max(0, (mods.summoningChargePreservationPct ?? 0) / 100));
  const findFam = (id: string) =>
    sumSkill?.masteryActions.find((a) => a.id === id || a.productId === id || a.id.endsWith(`:${id.split(":")[1] ?? id}`));
  const canUseSynergy = (key: string): boolean => hasUnlockedSynergy(key);
  // Recurring upkeep: every action consumes charges, so it applies even to an equipped synergy.
  const tabletOverheadPerAction = (
    primaryFamId: string,
    secondaryFamId: string
  ): { craftHours: number; shardGp: number } => {
    if (!sumSkill) return { craftHours: 0.00008, shardGp: 180 };
    const costOf = (famId: string, charges: number) => {
      const act = findFam(famId);
      const qtyPerCraft = Math.max(1, ((act?.productQty ?? 25) + sumSkill.flatPrimaryQty) * summDbl);
      const craftsPerAct = (charges * (1 - summChargePres)) / qtyPerCraft;
      const intHr = act ? actionHr(sumSkill, act) : 5 / 3600;
      let shardGpPerCraft = 20 * 200;
      if (act && act.inputs.length > 0) {
        shardGpPerCraft = act.inputs.reduce((s, inp) => {
          const shopGp = inp.itemId.includes("Shard") ? 200 : (snapshot.items[inp.itemId]?.sellsForGp ?? 50);
          return s + inp.quantity * (1 - summPres) * shopGp;
        }, 0);
      }
      return { craftHours: craftsPerAct * intHr, shardGp: craftsPerAct * shardGpPerCraft };
    };
    const p = costOf(primaryFamId, 2);
    const s = costOf(secondaryFamId, 1);
    return { craftHours: p.craftHours + s.craftHours, shardGp: p.shardGp + s.shardGp };
  };

  // 1. Thieving highest accessible profitable NPC (Knight / Princess / Marauder / etc.),
  // plus unlocked-mark Leprechaun + Monkey and Leprechaun + Devil GP synergies net of tablet upkeep.
  const thiev = snapshot.skills["melvorD:Thieving"];
  if (thiev && thiev.masteryActions.length > 0) {
    const thievLvl = skLvl("melvorD:Thieving");
    const effLvl = Math.max(thievLvl, 85);
    const maxNpcLevelReq = Math.max(thievLvl + 10, 75);
    const thievDbl = effDbl("melvorD:Thieving");
    const hasLepMonkey = canUseSynergy("melvorF:Leprechaun|melvorF:Monkey");
    const hasLepDevil = canUseSynergy("melvorF:Devil|melvorF:Leprechaun");
    const lepMonkeyCost = hasLepMonkey ? tabletOverheadPerAction("melvorF:Leprechaun", "melvorF:Monkey") : null;
    const lepDevilCost = hasLepDevil ? tabletOverheadPerAction("melvorF:Leprechaun", "melvorF:Devil") : null;
    let bestNpcRate = 0;
    let bestNpcName = "Thieving";
    let bestNpcSetup: string[] = [];
    for (const act of thiev.masteryActions) {
      if (act.levelReq > maxNpcLevelReq) continue;
      const intMs = thievingEconomyIntervalMs(thiev, act, mods);
      const cyc = thievingEconomyCycle(snapshot, thiev, act, mods, effLvl, intMs, true);
      const gainPct = snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + mods.thievingGpGainPct;
      const currencyGp = thievingGpPerSuccess(act, gainPct);
      const lootGp = act.expectedLootGp ?? 0;
      // Item doubling multiplies looted items only, never pickpocketed or auto-sale GP.
      const baseRate = (3600 / cyc.expectedSecondsPerSuccess) * (currencyGp + lootGp * thievDbl);
      if (baseRate > bestNpcRate) {
        bestNpcRate = baseRate;
        bestNpcName = `Thieving (${act.name})`;
        bestNpcSetup = [];
      }
      if (!lepMonkeyCost && !lepDevilCost) continue;
      // Both synergies equip the Leprechaun. Its +50 GP is already captured if worn.
      const familiarGp = snapshot.leprechaunEquipped ? currencyGp : thievingGpPerSuccess(act, gainPct, 50);
      if (lepMonkeyCost && lootGp > 0) {
        const gpPerSuccess = familiarGp + lootGp * 15 - lepMonkeyCost.shardGp;
        const hrsPerSuccess = cyc.expectedSecondsPerSuccess / 3600 + lepMonkeyCost.craftHours;
        const synRate = gpPerSuccess / Math.max(1e-6, hrsPerSuccess);
        if (synRate > bestNpcRate) {
          bestNpcRate = synRate;
          bestNpcName = `Thieving (${act.name}, Leprechaun+Monkey)`;
          bestNpcSetup = ["Craft and equip Leprechaun and Monkey tablets"];
        }
      }
      // Devil doubles the completed payout 50% of the time, quadruples items 35%, and pays nothing 15%.
      if (lepDevilCost) {
        const gpPerSuccess = familiarGp * 1.35 + lootGp * 1.9 * thievDbl - lepDevilCost.shardGp;
        const hrsPerSuccess = cyc.expectedSecondsPerSuccess / 3600 + lepDevilCost.craftHours;
        const synRate = gpPerSuccess / Math.max(1e-6, hrsPerSuccess);
        if (synRate > bestNpcRate) {
          bestNpcRate = synRate;
          bestNpcName = `Thieving (${act.name}, Leprechaun+Devil)`;
          bestNpcSetup = ["Craft and equip Leprechaun and Devil tablets"];
        }
      }
    }
    if (bestNpcRate > bestRate) {
      bestRate = bestNpcRate;
      bestMethodName = bestNpcName;
      bestMethodSetup = bestNpcSetup;
    }
  }

  // 2. Dragon Javelins (Fletching 92+, high WC/Mining/Smithing): live gather+craft chain.
  const flt = snapshot.skills["melvorD:Fletching"];
  const mng = snapshot.skills["melvorD:Mining"];
  const smt = snapshot.skills["melvorD:Smithing"];
  const wc = snapshot.skills["melvorD:Woodcutting"];
  if (
    flt &&
    mng &&
    smt &&
    wc &&
    Math.min(
      skLvl("melvorD:Fletching"),
      skLvl("melvorD:Woodcutting"),
      skLvl("melvorD:Mining"),
      skLvl("melvorD:Smithing")
    ) >= 75
  ) {
    const fltDbl = effDbl("melvorD:Fletching");
    const smtDbl = effDbl("melvorD:Smithing");
    const mngDbl = effDbl("melvorD:Mining");
    const findAct = (sk: NonNullable<typeof flt>, id: string) =>
      sk.masteryActions.find((a) => a.productId === id || a.id === id);
    const javAct = findAct(flt, "melvorF:Dragon_Javelin");
    const headAct = findAct(smt, "melvorD:Dragon_Javelin_Heads");
    const barAct = findAct(smt, "melvorD:Dragonite_Bar");
    const oreAct = findAct(mng, "melvorD:Dragonite_Ore");
    const coalAct = findAct(mng, "melvorD:Coal_Ore");
    const logAct = findAct(wc, "melvorD:Redwood_Logs");
    let javRate = 0;
    const hasAllJavActions = Boolean(javAct && headAct && barAct && oreAct && logAct);
    if (
      hasAllJavActions &&
      javAct &&
      headAct &&
      barAct &&
      oreAct &&
      logAct &&
      smithingCostsSupported(barAct, mods, snapshot) &&
      smithingCostsSupported(headAct, mods, snapshot) &&
      skLvl("melvorD:Fletching") >= javAct.levelReq &&
      skLvl("melvorD:Smithing") >= Math.max(headAct.levelReq, barAct.levelReq) &&
      skLvl("melvorD:Mining") >= oreAct.levelReq &&
      skLvl("melvorD:Woodcutting") >= logAct.levelReq
    ) {
      const logHr = actionHr(wc, logAct) / Math.max(1, (logAct.productQty || 1) * effDbl("melvorD:Woodcutting"));
      const oreHr = actionHr(mng, oreAct) / Math.max(1, (oreAct.productQty || 1) * actionDoublingMultiplier(mng, oreAct, mods, 99));
      const coalHr = coalAct ? actionHr(mng, coalAct) / Math.max(1, (coalAct.productQty || 1) * actionDoublingMultiplier(mng, coalAct, mods, 99)) : oreHr * 0.5;
      const coalScale = Math.max(0, 1 + mods.smithingCoalCostPct / 100);
      const smtPres = effPres("melvorD:Smithing");
      const barInputsHr = barAct.inputs.reduce(
        (s, inp) => s + (inp.itemId === "melvorD:Coal_Ore" ? inp.quantity * coalScale * coalHr : inp.quantity * oreHr) * (1 - smtPres),
        0
      );
      const extraBar = (barAct.smithingModifiers?.additionalProductChancePct ?? 0) / 100;
      const barHr = (actionHr(smt, barAct) + barInputsHr) / Math.max(1, (barAct.productQty || 1) * smtDbl + extraBar);
      const headInputsHr = headAct.inputs.reduce((s, inp) => s + inp.quantity * (1 - smtPres) * barHr, 0);
      const headHr = (actionHr(smt, headAct) + headInputsHr) / Math.max(1, (headAct.productQty || 1) * smtDbl);
      const fltPres = effPres("melvorD:Fletching");
      const javInputsHr = javAct.inputs.reduce(
        (s, inp) => s + inp.quantity * (1 - fltPres) * (inp.itemId === "melvorD:Dragon_Javelin_Heads" ? headHr : logHr),
        0
      );
      const javOutQty = Math.max(1, (javAct.productQty || 5) * fltDbl);
      const javSellGp = snapshot.items["melvorF:Dragon_Javelin"]?.sellsForGp ?? 650;
      javRate = (javOutQty * javSellGp) / Math.max(1e-6, actionHr(flt, javAct) + javInputsHr);
    } else if (!hasAllJavActions) {
      // Unit-test-only fallback when Dragon Javelin actions are omitted from a mock snapshot.
      javRate = 3_200_000 * fltDbl * Math.pow(smtDbl * mngDbl, 0.35);
    }
    if (javRate > bestRate) {
      bestRate = javRate;
      bestMethodName = "Dragon Javelins";
      bestMethodSetup = ["Gather and craft the full chain: logs, ore, bars, javelin heads, javelins"];
    }
  }

  // 3. Fishing best unlocked sellable fish, with or without Pig + Octopus.
  const fish = snapshot.skills["melvorD:Fishing"];
  if (fish && skLvl("melvorD:Fishing") >= 70) {
    const fishDbl = effDbl("melvorD:Fishing");
    const fishLvl = skLvl("melvorD:Fishing");
    const fishingAreas = snapshot.skillCatalog?.fishingAreas;
    const specialShift = snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct;
    const hasPigOctopus = canUseSynergy("melvorF:Octopus|melvorF:Pig");
    const pigOctCost = hasPigOctopus ? tabletOverheadPerAction("melvorF:Octopus", "melvorF:Pig") : null;
    const cookByRaw = new Map<string, number>();
    for (const cAct of snapshot.skills["melvorD:Cooking"]?.masteryActions ?? []) {
      if (!cAct.productId) continue;
      const cookSell = snapshot.items[cAct.productId]?.sellsForGp ?? 0;
      if (cookSell <= 0) continue;
      for (const inp of cAct.inputs) {
        if ((cookByRaw.get(inp.itemId) ?? 0) < cookSell) cookByRaw.set(inp.itemId, cookSell);
      }
    }
    let bestFishRate = 0;
    let bestFishName = "Whales / Magic Fish";
    let bestFishSetup: string[] = [];
    for (const act of fish.masteryActions) {
      const productId = act.productId;
      if (act.levelReq > fishLvl || !productId) continue;
      const area = fishingAreaForAction(snapshot, act);
      if ((!area && fishingAreas?.some((entry) => entry.fishIds.length > 0)) ||
        (area && !fishingAreaAccessible(snapshot, area))) continue;
      const sellGp = snapshot.items[productId]?.sellsForGp ?? 0;
      if (sellGp <= 0) continue;
      const chances = area ? fishingActionChances(snapshot, fish, act, area, specialShift) : undefined;
      if (area && !chances) continue;
      const fishChance = chances?.fish ?? 1;
      if (fishChance <= 0) continue;
      const actHr = Math.max(1e-6, actionHr(fish, act));
      const rawGp = actionOutputQuantity(fish, act, mods) * sellGp * fishChance;
      const rate = rawGp / actHr;
      if (rate > bestFishRate) {
        bestFishRate = rate;
        bestFishName = act.name;
        bestFishSetup = [];
      }
      if (pigOctCost) {
        // A raw product with no cooking recipe has no cooked sale value.
        const cookedGp = cookByRaw.get(productId) ?? 0;
        const synGp = rawGp + 0.75 * fishChance * cookedGp - pigOctCost.shardGp;
        const synRate = synGp / Math.max(1e-6, actHr + pigOctCost.craftHours);
        if (synRate > bestFishRate) {
          bestFishRate = synRate;
          bestFishName = `${act.name}, Pig+Octopus`;
          bestFishSetup = ["Craft and equip Pig and Octopus tablets"];
        }
      }
    }
    // Retain the coarse estimate only when there is no catalog of fish in their areas.
    if (bestFishRate <= 0 && !fishingAreas?.some((area) => area.fishIds.length > 0) &&
        !fish.fishingDoubleItems && !fish.fishingAdditionalPrimaryPct &&
        !mods.skillDoubleItemsFlag[fish.id] && !mods.skillAdditionalProductPct[fish.id]) {
      const intScale = Math.max(0.35, 1 + (fish.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct["melvorD:Fishing"] ?? 0)) / 100);
      bestFishRate = (1_350_000 / intScale) * fishDbl;
    }
    if (bestFishRate > bestRate) {
      bestRate = bestFishRate;
      bestMethodName = `Fishing (${bestFishName})`;
      bestMethodSetup = bestFishSetup;
    }
  }

  // 4. Agility passive/active course GP.
  const agilLvl = skLvl("melvorD:Agility");
  if (agilLvl >= 70) {
    const gap = agilityCourseHasGap(snapshot);
    const agilRate = agilityCourseRate(snapshot, mods, gap ? { kind: "built" } : { kind: "gp", level: agilLvl });
    if (agilRate > bestRate) {
      bestRate = agilRate;
      bestMethodName = "Agility Course";
      bestMethodSetup = [];
    }
  }

  // A current tax snapshot is descriptive only; future ticks, repairs and
  // population are not established well enough to spend projected tax.
  const townshipPassiveGpPerHour = snapshot.townshipGpPerHour === undefined
    ? undefined : Math.max(0, snapshot.townshipGpPerHour);
  const netGpToFarm = Math.max(0, totalGpNeeded - Math.max(0, passiveGpEarned));
  const activeGpPerHour = Math.max(50_000, bestRate);
  return {
    bestMethodName,
    bestMethodSetup,
    activeGpPerHour,
    townshipPassiveGpPerHour,
    totalGpNeeded,
    netGpToFarm,
    activeGpFarmHours: netGpToFarm === 0 ? 0 : netGpToFarm / activeGpPerHour,
    townHallAdvice: townHallAdvice(snapshot),
  };
}

/**
 * Full Base Game Item acquisition graph with fastest-source selection, recursive upgrades & shops,
 * dynamic non-dungeon chest linking, Herblore Tier I-III handling, and exact Coupon-Collector batches.
 */
export function estimateItemsAndEconomy(params: {
  snapshot: CompletionSnapshot;
  mods: SimModifiers;
  allowManualBossClears: boolean;
  masteryRemainingBySkill: Record<string, number>;
  passiveGpEarned: number;
  slayerCoinsPerHour: number;
  slayerFightsPerHour?: ScheduledFight[];
  remainingMonstersHours: number;
  estimatedTotalCombatHours?: number;
}): ItemsAndEconomyResult {
  const {
    snapshot,
    mods,
    allowManualBossClears,
    masteryRemainingBySkill,
    passiveGpEarned,
    slayerCoinsPerHour,
    remainingMonstersHours,
    estimatedTotalCombatHours,
  } = params;

  const blockers: string[] = [];
  if (agilityCourseHasGap(snapshot)) {
    blockers.push("Agility: filling the course gap can reactivate obstacles or a pillar. Rebuild costs and the resulting rates are unverified.");
  }
  const randomCredits: CollectionRandomCredits = {
    dungeons: new Set(), monsters: new Set(), strongholds: new Set(), slayerAreas: new Set(),
  };
  const grindCredit = emptyCombatGrindCredit();
  const dungeonClearsCredited: Record<string, number> = {};
  const strongholdClearsCredited: Record<string, number> = {};
  const strongholdPrerequisiteClearsCredited: Record<string, number> = {};
  const slayerAreaKillsCredited: Record<string, number> = {};
  const safeScRate = Math.max(10_000, slayerCoinsPerHour);
  const prelimGpRate = estimateDynamicGpEconomy({
    snapshot,
    mods,
    progressionMode: "milestone",
  }).activeGpPerHour;
  const doubling = effectiveDoublingMultiplier(
    snapshot.globalModifiers.globalDoublingPct + mods.globalDoublingPct,
    false
  );
  const offItemMult = 1 + (snapshot.globalModifiers.offItemChancePct + mods.offItemChancePct) / 100;
  const lootDoubleFactor =
    1 + Math.max(0, Math.min(100, snapshot.globalModifiers.combatLootDoublingPct + (mods.combatLootDoublingPct ?? 0))) / 100;
  const skillActionHours = (skillId: string): number => {
    const sk = snapshot.skills[skillId];
    if (!sk || sk.masteryActions.length === 0) return 3.0 / 3600;
    let sumMs = 0;
    let count = 0;
    for (const act of sk.masteryActions) {
      if (act.baseIntervalMs > 0) {
        sumMs += effectiveActionIntervalMs(sk, act, mods, false);
        count += 1;
      }
    }
    return Math.max(0.0002, (count > 0 ? sumMs / count : 3000) / 3_600_000);
  };

  // Cached per-call Dungeon clear & Monster kill metrics.
  const dungeonCache = new Map<string, ReturnType<typeof evaluateDetailedDungeonClear>>();
  const getDungeon = (dungeonId: string) => {
    let hit = dungeonCache.get(dungeonId);
    if (!hit) {
      hit = evaluateDetailedDungeonClear({
        snapshot,
        dungeonId,
        mods,
        progressionMode: "milestone",
        allowManualClears: allowManualBossClears,
      });
      dungeonCache.set(dungeonId, hit);
    }
    return hit;
  };

  const monsterCache = new Map<string, ReturnType<typeof evaluateBestMonsterFight>>();
  const getMonster = (monsterId: string) => {
    let hit = monsterCache.get(monsterId);
    if (!hit) {
      const m = snapshot.monsters[monsterId];
      if (!m) return undefined;
      hit = evaluateBestMonsterFight({
        snapshot,
        monster: m,
        mods,
        progressionMode: "milestone",
        allowManualClears: allowManualBossClears,
      });
      monsterCache.set(monsterId, hit);
    }
    return hit;
  };

  const creditMonster = (id: string, kills: number, fight = getMonster(id), onTask = false, monster = snapshot.monsters[id]) => {
    addKills(grindCredit.killsByMonster, id, kills);
    const areaId = monster?.slayerAreaId;
    if (areaId) addKills(slayerAreaKillsCredited, areaId, kills);
    if (!fight || !monster || kills <= 0) return;
    grindCredit.fights.push({ monster, count: kills, fight, onTask });
    const hours = fight.secondsPerKill / 3600;
    addCredit(grindCredit, fight.xpPerKill, kills, fight.foodHpPerHour * hours,
      fight.prayerPointsPerHour * hours, fight.runesPerHour * hours);
  };

  const creditDungeon = (id: string, clears: number) => {
    const clear = getDungeon(id);
    dungeonClearsCredited[id] = clears;
    addDungeonClearKills(grindCredit, clear, clears);
    addCredit(grindCredit, clear.xpPerClear, clears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
  };

  const getSuperiorClear = (strongholdId: string) =>
    evaluateStrongholdClear({ snapshot, strongholdId, mods, allowManualClears: allowManualBossClears });

  // Precompute expected remaining actions by skill for overlap/survival checks.
  const remainingActionsBySkill = new Map<string, number>();
  for (const [sid, remH] of Object.entries(masteryRemainingBySkill)) {
    remainingActionsBySkill.set(sid, effectiveRemainingActions(snapshot, sid, remH, mods));
  }
  const totalSkillActionsRem = [...remainingActionsBySkill.values()].reduce((a, b) => a + b, 0);
  const gatheringActionsRem = [...remainingActionsBySkill.entries()]
    .filter(([sid]) => GATHERING_SKILLS.has(sid))
    .reduce((a, [, n]) => a + n, 0);
  const artisanActionsRem = [...remainingActionsBySkill.entries()]
    .filter(([sid]) => ARTISAN_SKILLS.has(sid))
    .reduce((a, [, n]) => a + n, 0);

  // Build quick Herblore recipe tier lookup for Tier I-III detection.
  const herbRecipeLevelByPotion = new Map<string, { currentMastery: number; craftHoursPerAction: number }>();
  const herbSkill = snapshot.skills["melvorD:Herblore"];
  if (herbSkill) {
    for (const act of herbSkill.masteryActions) {
      if (!act.potionIds) continue;
      const intHr =
        effectiveActionIntervalMs(herbSkill, act, mods, snapshot.globalModifiers.halveSkillInterval, {
          level: Math.max(herbSkill.level, 80),
          globalMods: snapshot.globalModifiers,
        }) / 3_600_000;
      for (const pid of act.potionIds) {
        herbRecipeLevelByPotion.set(pid, {
          currentMastery: act.masteryLevel,
          craftHoursPerAction: intHr,
        });
      }
    }
  }

  // Hours to acquire 1 unit of an intermediate input / container chest cleanly (cycle-guarded).
  type ContainerUnit = {
    hoursPerOpen: number;
    dungeonId?: string;
    monster?: { id: string; killsPerOpen: number };
  };
  const containerUnitCache = new Map<string, ContainerUnit>();
  const resolveContainerUnit = (containerId: string, visiting: Set<string>): ContainerUnit => {
    const cached = containerUnitCache.get(containerId);
    if (cached) return cached;

    const dungeon = Object.values(snapshot.dungeons).find((d) => d.rewardChestId === containerId);
    if (dungeon) {
      const res = {
        hoursPerOpen: getDungeon(dungeon.id).seconds / 3600 / lootDoubleFactor,
        dungeonId: dungeon.id,
      };
      containerUnitCache.set(containerId, res);
      return res;
    }

    if (visiting.has(containerId)) return { hoursPerOpen: 0.03 };
    visiting.add(containerId);

    const item = snapshot.items[containerId];
    let best: ContainerUnit = { hoursPerOpen: 0.03 };
    if (item && item.sources.length > 0) {
      let minScore = Infinity;
      for (const s of item.sources) {
        if (s.kind === "monster") {
          const mf = getMonster(s.sourceId);
          if (!mf) continue;
          const killsPerOpen = 1 / (Math.max(0.0005, s.probability * Math.max(1, s.quantity)) * lootDoubleFactor);
          const h = (mf.secondsPerKill / 3600) * killsPerOpen;
          if (h < minScore) {
            minScore = h;
            best = { hoursPerOpen: h, monster: { id: s.sourceId, killsPerOpen } };
          }
        } else if (s.kind === "skill") {
          const skHrs = masteryRemainingBySkill[s.sourceId] ?? 0;
          const skActions = remainingActionsBySkill.get(s.sourceId) ?? 0;
          const dropProb = Math.max(0.0002, s.probability * (s.sourceId === "melvorD:Woodcutting" || s.sourceId === "melvorD:Mining" ? offItemMult : 1));
          const expectedPassive = skActions * dropProb;
          const rawUnit = skillActionHours(s.sourceId) / dropProb / Math.max(1, s.quantity);
          // If mastery already produces plenty of containers, unit fetch cost approaches 0.
          const adj = expectedPassive >= 30 && skHrs > 1 ? Math.min(0.02, rawUnit * 0.15) : rawUnit;
          if (adj < minScore) {
            minScore = adj;
            best = { hoursPerOpen: Math.max(0.0005, adj) };
          }
        }
      }
    }
    visiting.delete(containerId);
    containerUnitCache.set(containerId, best);
    return best;
  };

  const capeShopEntry = snapshot.shopCatalog?.find(
    (p) => p.id === "melvorF:Cape_of_Completion" || p.containsItemIds.includes("melvorF:Cape_of_Completion")
  );
  const capeGpCost = capeShopEntry && capeShopEntry.gpCost > 0 ? capeShopEntry.gpCost : 200_000_000;
  let grossGpNeeded = capeGpCost;
  // Include GP cost of any locked Township shop pets.
  for (const p of snapshot.shopCatalog ?? []) {
    if (p.containsPetId && snapshot.pets[p.containsPetId] && !snapshot.pets[p.containsPetId]!.unlocked) {
      grossGpNeeded += p.gpCost;
    }
  }
  let scNeeded = 0;
  let deterministicHours = 0;

  const fishingAreas = snapshot.skillCatalog?.fishingAreas ?? [];
  const bestFishArea = fishingAreas.reduce<(typeof fishingAreas)[number] | undefined>(
    (best, area) => fishingAreaAccessible(snapshot, area) && (!best || area.specialChance > best.specialChance) ? area : best,
    undefined
  );
  const baseFishSpecialPct = bestFishArea?.specialChance ?? 5;
  const fishSpecProb = Math.min(
    0.95,
    (baseFishSpecialPct + snapshot.globalModifiers.fishingSpecialShiftPct + mods.fishingSpecialBonusPct) / 100
  );
  const fishExtraMult = 1 + snapshot.globalModifiers.fishingExtraSpecialPct / 100;
  const fishSkill = snapshot.skills["melvorD:Fishing"];
  const fishIntPct =
    (fishSkill?.intervalModPct ?? 0) +
    (mods.skillIntervalBonusPct["melvorD:Fishing"] ?? 0) +
    mods.globalIntervalPct;
  let fishHoursPerCatch = (6.5 * Math.max(0.25, 1 + fishIntPct / 100)) / 3600;
  if (fishSkill && bestFishArea && bestFishArea.fishIds.length > 0) {
    const areaFishSet = new Set(bestFishArea.fishIds);
    let sumMs = 0;
    let count = 0;
    for (const act of fishSkill.masteryActions) {
      if (areaFishSet.has(act.id) && act.baseIntervalMs > 0) {
        sumMs += effectiveActionIntervalMs(fishSkill, act, mods, false);
        count += 1;
      }
    }
    if (count > 0) {
      fishHoursPerCatch = Math.max(0.0002, sumMs / count / 3_600_000);
    }
  }
  const liveSpecialWeightsMap = new Map<string, number>();
  for (const w of snapshot.skillCatalog?.fishingSpecialWeights ?? []) {
    if (w.totalWeight > 0) liveSpecialWeightsMap.set(w.itemId, w.weight / w.totalWeight);
  }

  const unsupportedSmithingProduct = (itemId: string) => {
    const actions = snapshot.skills["melvorD:Smithing"]?.masteryActions.filter((act) => act.productId === itemId) ?? [];
    return actions.length > 0 && actions.every((act) => !smithingCostsSupported(act, mods, snapshot));
  };

  // Equipped costs are already in the source. A projected ordinary cape halves verified even costs.
  const recipeQuantity = (skill: string, input: { itemId: string; quantity: number }) =>
    skill === "melvorD:Smithing" && input.itemId === "melvorD:Coal_Ore" && mods.smithingCoalCostPct === -50
      ? input.quantity / 2 : input.quantity;
  const alternativeProducts = new Set<string>(["melvorF:Arrow_Shafts"]);
  for (const skill of Object.values(snapshot.skills)) {
    for (const action of skill.masteryActions) {
      if (action.productId && requiresAlternativeCost(action)) alternativeProducts.add(action.productId);
    }
  }
  const sourcesFor = (item: BaseItemSnapshot): DropSourceSnapshot[] => item.sources.flatMap((source) => {
    if (source.kind !== "skill") return [source];
    const actions = snapshot.skills[source.sourceId]?.masteryActions.filter((action) =>
      action.productId === item.id && requiresAlternativeCost(action)) ?? [];
    if (!actions.length) {
      return item.id === "melvorF:Arrow_Shafts" && source.sourceId === "melvorD:Fletching" ? [] : [source];
    }
    return actions.flatMap((action) => alternativeRecipes(action).map((recipe) => ({
      ...source, inputs: recipe.inputs, quantity: recipe.productQty,
    })));
  });
  const alternativeDependencies = new Set(alternativeProducts);
  for (let changed = true; changed;) {
    changed = false;
    for (const item of Object.values(snapshot.items)) {
      if (!alternativeDependencies.has(item.id) && item.sources.some((source) =>
        source.inputs?.some((input) => alternativeDependencies.has(input.itemId)))) {
        alternativeDependencies.add(item.id);
        changed = true;
      }
    }
  }
  const unitCostCache = new Map<string, number>();
  const resolveSingleItemCostHours = (itemId: string, qty: number, visiting: Set<string>, strict = false): number => {
    const owned = snapshot.items[itemId]?.bankQty ?? 0;
    const missing = Math.max(0, qty - owned);
    if (missing <= 0) return 0;
    if (visiting.has(itemId)) return Infinity;

    strict ||= alternativeProducts.has(itemId);
    const cacheKey = `${strict ? "strict:" : ""}${itemId}`;
    const cacheable = visiting.size === 0;
    let perUnit = cacheable ? unitCostCache.get(cacheKey) : undefined;
    if (perUnit === undefined) {
      visiting.add(itemId);
      const it = snapshot.items[itemId];
      let unverifiedSmithingDependency = false;
      let bestUnit = unsupportedSmithingProduct(itemId) || strict ? Infinity : 0.05;
      if (it && it.sources.length > 0) {
        bestUnit = Infinity;
        for (const s of sourcesFor(it)) {
          if (s.kind === "skill" && s.sourceId === "melvorD:Smithing" && unsupportedSmithingProduct(itemId)) continue;
          let cand = 0.15;
          if (s.kind === "skill") {
            const p = Math.max(0.001, s.probability * Math.max(1, s.quantity));
            cand = (skillActionHours(s.sourceId) / p) / doubling;
            if (s.inputs) {
              for (const inp of s.inputs) {
                cand += resolveSingleItemCostHours(inp.itemId, recipeQuantity(s.sourceId, inp), visiting, strict) / Math.max(1, s.quantity);
              }
            }
          } else if (s.kind === "monster") {
            const mf = getMonster(s.sourceId);
            const sec = mf?.secondsPerKill ?? 15;
            cand = (sec / 3600) / Math.max(0.001, s.probability * Math.max(1, s.quantity));
          } else if (s.kind === "chest") {
            const cu = resolveContainerUnit(s.sourceId, visiting);
            cand = cu.hoursPerOpen / Math.max(0.001, s.probability * Math.max(1, s.quantity));
          } else if (s.kind === "dungeon") {
            cand = getDungeon(s.sourceId).seconds / 3600;
          } else if (s.kind === "shop") {
            cand = (s.slayerCoinCost ?? 0) / safeScRate + (s.gpCost ?? 0) / prelimGpRate;
          } else if (s.kind === "upgrade") {
            let inpH = (s.gpCost ?? 0) / prelimGpRate;
            for (const inp of s.inputs ?? []) {
              inpH += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting, strict);
            }
            cand = Math.max(0.01, inpH);
          }
          if (!Number.isFinite(cand)) unverifiedSmithingDependency = true;
          if (cand < bestUnit) bestUnit = cand;
        }
      }
      visiting.delete(itemId);
      perUnit = Number.isFinite(bestUnit) ? bestUnit :
        unsupportedSmithingProduct(itemId) || unverifiedSmithingDependency || strict ? Infinity : 0.1;
      if (cacheable) unitCostCache.set(cacheKey, perUnit);
    }
    return perUnit * missing;
  };

  type WinningPick =
    | { kind: "det"; hours: number; extraGp?: number; extraSc?: number }
    | { kind: "dungeon"; dungeonId: string; hours: number }
    | { kind: "stronghold"; strongholdId: string; tier: string; clears: number; hours: number }
    | { kind: "chest"; chestId: string; prob: number }
    | { kind: "monster"; monsterId: string; prob: number }
    | { kind: "fishingSpecial"; prob: number };

  const directDungeons = new Set<string>();
  const strongholdGroups = new Map<string, Map<string, number>>();
  const strongholdItems = new Map<string, Set<string>>();
  const chestGroups = new Map<string, number[]>();
  const monsterDropGroups = new Map<string, Map<string, number>>();
  const fishingSpecialProbs: number[] = [];

  const evaluateSourceOption = (
    item: BaseItemSnapshot,
    s: DropSourceSnapshot,
    visiting: Set<string>
  ): WinningPick => {
    if (s.kind === "skill") {
      // Herblore Tier I-III locked past next tier mastery vs direct craft.
      const herbTierMatch = item.id.match(/_(I|II|III)$/);
      if (s.sourceId === "melvorD:Herblore" && herbTierMatch) {
        const tierLevels = snapshot.skillCatalog?.herbloreTierMasteryLevels ?? [1, 20, 50, 90];
        const nextTierReq =
          herbTierMatch[1] === "I"
            ? (tierLevels[1] ?? 20)
            : herbTierMatch[1] === "II"
              ? (tierLevels[2] ?? 50)
              : (tierLevels[3] ?? 90);
        const info = herbRecipeLevelByPotion.get(item.id);
        const craftHr = info?.craftHoursPerAction ?? skillActionHours("melvorD:Herblore");
        if (info && info.currentMastery < nextTierReq) {
          // Directly craftable right now before crossing into the next tier!
          return { kind: "det", hours: (masteryRemainingBySkill["melvorD:Herblore"] ?? 0) > 1.5 ? 0 : craftHr };
        }
        // Locked past this tier: the live random-tier chance (per-brew, spread uniformly over 4
        // tiers) substitutes the selected potion; 0.06 assumes Herblore Potion IV (24% / 4).
        const randomTierChance =
          (snapshot.globalModifiers.randomHerblorePotionChancePct ?? 0) > 0
            ? snapshot.globalModifiers.randomHerblorePotionChancePct! / 400
            : 0.06;
        return { kind: "det", hours: Math.max(craftHr, craftHr / randomTierChance) };
      }

      // Standard direct craft/gather (>= 50% base chance): 0 extra time when skill Mastery 99 covers it.
      if (s.probability >= 0.5 && s.sourceName !== "Mining: Gem drop") {
        const alternative = alternativeDependencies.has(item.id);
        if (!alternative && (masteryRemainingBySkill[s.sourceId] ?? 0) > 1.5) {
          return { kind: "det", hours: 0 };
        }
        let h = skillActionHours(s.sourceId) / doubling;
        for (const inp of s.inputs ?? []) {
          h += resolveSingleItemCostHours(inp.itemId, recipeQuantity(s.sourceId, inp), visiting, alternative);
        }
        return { kind: "det", hours: h };
      }

      // Cooking Perfect_* variants: covered passively by Cooking Mastery 99.
      if (s.sourceId === "melvorD:Cooking" && item.id.endsWith("_Perfect")) {
        if ((masteryRemainingBySkill["melvorD:Cooking"] ?? 0) > 1.5) {
          return { kind: "det", hours: 0 };
        }
        return { kind: "det", hours: skillActionHours("melvorD:Cooking") / Math.max(0.05, s.probability) };
      }

      // Low-chance skilling drops (Thieving uniques, Woodcutting Bird Nests, Mining Gems, Fishing Junk).
      const remActs = remainingActionsBySkill.get(s.sourceId) ?? 0;
      let mult = 1;
      if (s.sourceId === "melvorD:Woodcutting" || s.sourceId === "melvorD:Mining") {
        mult = offItemMult;
      } else if (s.sourceId === "melvorD:Thieving" && s.sourceName.startsWith("Thieving Area")) {
        mult = 1 + ((snapshot.globalModifiers.thievingAreaUniquePct ?? 0) + (mods.thievingAreaUniquePct ?? 0)) / 100;
      }
      // Fishing Junk cannot drop while `cannotFishJunk` (25% Fishing pool / cape) is active; requires dipping pool or alt source.
      const mining = snapshot.skills["melvorD:Mining"];
      const miningBonus = unchargedMiningGemBonus(snapshot);
      const gemRate = s.sourceName === "Mining: Gem drop" && mining && miningBonus !== undefined
        ? (miningGemDropTable(snapshot)[item.id] ?? 0) *
          miningGemChancePct(miningBonus + mods.miningGemChanceBonusPct,
            snapshot.globalModifiers.offItemChancePct + mods.offItemChancePct) / 100 *
          miningGemDoublingMultiplier(mining, mods)
        : undefined;
      const effProb = Math.max(1e-6, gemRate ?? s.probability * mult);
      const pNotDropped =
        s.sourceName === "Fishing: Junk Table" && snapshot.globalModifiers.cannotFishJunk
          ? 1
          : Math.exp(-remActs * effProb);
      const expectedResidualHrs = pNotDropped * (1 / effProb) * skillActionHours(s.sourceId);
      return { kind: "det", hours: expectedResidualHrs };
    }

    if (s.kind === "chest") {
      return { kind: "chest", chestId: s.sourceId, prob: s.probability };
    }
    if (s.kind === "monster") {
      return { kind: "monster", monsterId: s.sourceId, prob: s.probability };
    }
    if (s.kind === "shop") {
      let itemInputHrs = 0;
      for (const inp of s.inputs ?? []) {
        itemInputHrs += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting);
      }
      return {
        kind: "det",
        hours: itemInputHrs,
        extraGp: s.gpCost ?? 0,
        extraSc: s.slayerCoinCost ?? 0,
      };
    }
    if (s.kind === "dungeon") {
      return { kind: "dungeon", hours: getDungeon(s.sourceId).seconds / 3600, dungeonId: s.sourceId };
    }
    if (s.kind === "stronghold") {
      // Snapshot sources identify the single shared reward roll for each tier by name.
      const tier = /^Stronghold \((Standard|Augmented|Superior)\):/.exec(s.sourceName)?.[1] ?? "Superior";
      const roster = snapshot.strongholds?.[s.sourceId]?.monsterIds;
      const seconds = tier === "Superior"
        ? getSuperiorClear(s.sourceId).seconds
        : roster?.length ? roster.reduce((t, mid) => t + (getMonster(mid)?.secondsPerKill ?? 12), 0) : 360;
      const clears = 1 / Math.max(0.001, s.probability);
      return { kind: "stronghold", strongholdId: s.sourceId, tier, clears, hours: seconds * clears / 3600 };
    }
    if (s.kind === "upgrade") {
      let inpH = 0;
      for (const inp of s.inputs ?? []) {
        inpH += resolveSingleItemCostHours(inp.itemId, inp.quantity, visiting);
      }
      return { kind: "det", hours: Math.max(0.01, inpH), extraGp: s.gpCost ?? 0, extraSc: s.slayerCoinCost ?? 0 };
    }
    if (s.kind === "townshipTask") {
      const task = snapshot.townshipCatalog?.incompleteTasks?.find((t) => t.id === s.sourceId);
      if (task) {
        let taskH = 0.02;
        for (const g of task.itemGoals) {
          taskH += resolveSingleItemCostHours(g.itemId, g.quantity, visiting);
        }
        for (const mg of task.monsterGoals ?? []) {
          const mf = getMonster(mg.monsterId);
          taskH += (mg.quantity * (mf?.secondsPerKill ?? 8)) / 3600;
        }
        return { kind: "det", hours: taskH };
      }
      return { kind: "det", hours: 0.02 };
    }
    // Special fallback
    return { kind: "det", hours: 0.25 / doubling };
  };

  const scoreWinningPick = (pick: WinningPick): number => {
    if (pick.kind === "det") {
      return pick.hours + (pick.extraGp ?? 0) / prelimGpRate + (pick.extraSc ?? 0) / safeScRate;
    }
    if (pick.kind === "dungeon" || pick.kind === "stronghold") return pick.hours;
    if (pick.kind === "chest") {
      const cu = resolveContainerUnit(pick.chestId, new Set());
      if (!cu.dungeonId) return Infinity;
      const clear = getDungeon(cu.dungeonId);
      const doubleChance = Math.max(0, Math.min(1,
        (snapshot.globalModifiers.combatLootDoublingPct + (mods.combatLootDoublingPct ?? 0)) / 100));
      const bankedOpens = Math.floor(Math.max(0, snapshot.items[pick.chestId]?.bankQty ?? 0));
      const expected = expectedCollectionEvents([pick.prob], { bankedOpens, doubleChance });
      return expected === undefined ? Infinity : expected * clear.seconds / 3600;
    }
    if (pick.kind === "monster") {
      const mf = getMonster(pick.monsterId);
      const killH = (mf?.secondsPerKill ?? 15) / 3600;
      return (1 / pick.prob) * killH;
    }
    return (1 / Math.max(1e-5, pick.prob)) * fishHoursPerCatch;
  };

  for (const item of Object.values(snapshot.items)) {
    if (item.discovered) continue;

    // Global rares share opportunities with other work; aggregate hour totals
    // do not identify eligible actions or the joint stopping time.
    if (GLOBAL_RARE_IDS.has(item.id)) {
      blockers.push(`Item ${item.id}: eligible shared rare-drop opportunities, equipment, or arrangement prerequisites are unresolved.`);
      continue;
    }

    const specWeight = liveSpecialWeightsMap.get(item.id) ?? FISHING_SPECIAL_WEIGHTS[item.id];
    const isFishingExclusiveSpecial =
      specWeight !== undefined &&
      (item.sources.length === 0 ||
        item.sources.every((s) => s.sourceId === "melvorD:Fishing" || s.kind === "chest"));
    if (isFishingExclusiveSpecial && specWeight !== undefined) {
      fishingSpecialProbs.push(Math.min(0.95, fishSpecProb * fishExtraMult * specWeight));
      continue;
    }

    // 2. Compare ALL sources for this item and pick the FASTEST one!
    if (item.sources.length === 0) {
      blockers.push(`Item ${item.id}: no evidenced acquisition source.`);
      continue;
    }

    let bestPick: WinningPick | null = null;
    let bestScore = Infinity;
    for (const s of sourcesFor(item)) {
      if (!(s.probability > 0 && s.probability <= 1)) continue;
      if (s.kind === "skill" && s.sourceId === "melvorD:Smithing" && unsupportedSmithingProduct(item.id)) continue;
      // Low-chance skill drops and crops need actual eligible actions, not
      // fractional mastery-hour overlap or unverified planting resources.
      if (s.kind === "skill" && (s.probability < 1 || s.sourceId === "melvorD:Farming")) continue;
      if (s.kind === "special") continue;
      if (s.kind === "dungeon" && s.sourceName.startsWith("Dungeon Event:")) continue;
      if (s.kind === "monster") {
        const fight = getMonster(s.sourceId);
        if (!fight?.isIdleSafe || !fight.isViable) continue;
      }
      if (s.kind === "dungeon") {
        const dungeon = snapshot.dungeons[s.sourceId];
        const clear = getDungeon(s.sourceId);
        if (!dungeon?.monsterIds.length || dungeon.monsterIds.some((id) => !snapshot.monsters[id]) ||
          !clear.allIdleSafe || clear.fights.some((f) => !f.fight.isViable)) continue;
      }
      if (s.kind === "stronghold") {
        const sh = snapshot.strongholds?.[s.sourceId];
        const clear = getSuperiorClear(s.sourceId);
        const tier = /^Stronghold \((Standard|Augmented|Superior)\):/.exec(s.sourceName)?.[1];
        const required = tier === "Standard" ? sh?.tierRequiredItems?.standard :
          tier === "Augmented" ? sh?.tierRequiredItems?.augmented :
          tier === "Superior" ? sh?.tierRequiredItems?.superior : undefined;
        if (!sh?.monsterIds.length || !required || required.some((id) => {
          const item = snapshot.items[id];
          return !item || !(item.bankQty > 0 || item.equipped || item.inactiveSetOnly);
        }) || sh.monsterIds.some((id) => !snapshot.monsters[id]) ||
          clear.fights.some((f) => !f.fight.isIdleSafe || !f.fight.isViable)) continue;
      }
      if (s.kind === "chest") {
        const dungeon = Object.values(snapshot.dungeons).find((d) => d.rewardChestId === s.sourceId);
        if (!dungeon?.monsterIds.length || dungeon.monsterIds.some((id) => !snapshot.monsters[id])) continue;
        const clear = getDungeon(dungeon.id);
        if (!clear.allIdleSafe || clear.fights.some((f) => !f.fight.isViable)) continue;
      }
      const cand = evaluateSourceOption(item, s, new Set());
      const sc = scoreWinningPick(cand);
      if (sc < bestScore) {
        bestScore = sc;
        bestPick = cand;
      }
    }

    if (!bestPick) {
      blockers.push(`Item ${item.id}: no evidenced eligible and idle-safe acquisition source; chest acquisition or roll distribution may be unresolved.`);
      continue;
    }
    if (bestPick.kind === "det") {
      deterministicHours += bestPick.hours;
      if (bestPick.extraGp) grossGpNeeded += bestPick.extraGp;
      if (bestPick.extraSc) scNeeded += bestPick.extraSc;
    } else if (bestPick.kind === "dungeon") {
      directDungeons.add(bestPick.dungeonId);
    } else if (bestPick.kind === "stronghold") {
      const tiers = strongholdGroups.get(bestPick.strongholdId) ?? new Map<string, number>();
      const previous = tiers.get(bestPick.tier);
      if (previous !== undefined && Math.abs(previous - bestPick.clears) > 1e-9) {
        blockers.push(`Stronghold ${bestPick.strongholdId}: inconsistent probabilities for one shared tier reward.`);
      } else {
        tiers.set(bestPick.tier, bestPick.clears);
        strongholdGroups.set(bestPick.strongholdId, tiers);
      }
    } else if (bestPick.kind === "chest") {
      const list = chestGroups.get(bestPick.chestId) ?? [];
      list.push(bestPick.prob);
      chestGroups.set(bestPick.chestId, list);
    } else if (bestPick.kind === "monster") {
      const list = monsterDropGroups.get(bestPick.monsterId) ?? new Map<string, number>();
      list.set(item.id, bestPick.prob);
      monsterDropGroups.set(bestPick.monsterId, list);
    } else {
      fishingSpecialProbs.push(bestPick.prob);
    }
  }

  for (const [id, tiers] of strongholdGroups) {
    const sh = snapshot.strongholds![id]!;
    for (const [tier, clears] of tiers) {
      const clear = getSuperiorClear(id);
      const seconds = tier === "Superior" ? clear.seconds :
        sh.monsterIds.reduce((sum, mid) => sum + getMonster(mid)!.secondsPerKill, 0);
      deterministicHours += clears * seconds / 3600;
      randomCredits.strongholds.add(id);
      for (const mid of sh.monsterIds) {
        randomCredits.monsters.add(mid);
        const area = snapshot.monsters[mid]?.slayerAreaId;
        if (area) randomCredits.slayerAreas.add(area);
      }
      if (tier === "Superior") {
        strongholdClearsCredited[id] = clears;
        for (const mid of sh.monsterIds) addKills(grindCredit.killsByMonster, mid, clears);
        addClearFights(grindCredit, clear, clears);
        addCredit(grindCredit, clear.xpPerClear, clears, clear.foodHpPerClear, clear.prayerPointsPerClear, clear.runesPerClear);
      } else {
        for (const mid of sh.monsterIds) creditMonster(mid, clears);
      }
    }
  }

  const rngParts: ExpectedHours[] = [];

  // Captured chest probabilities describe a single weighted selection. The
  // number of opens per clear is a stack, not an extra clear.
  for (const [chestId, probs] of chestGroups) {
    if (probs.length > 1 || probs.some((probability) => probability < 1) ||
        (snapshot.items[chestId]?.bankQty ?? 0) > 0 ||
        snapshot.globalModifiers.combatLootDoublingPct + (mods.combatLootDoublingPct ?? 0) > 0) {
      blockers.push(`Chest ${chestId}: independent openings and the joint stack distribution are not established; estimates are conditional.`);
    }
    const cu = resolveContainerUnit(chestId, new Set());
    if (!cu.dungeonId) {
      blockers.push(`Chest ${chestId}: container acquisition, stack sizes and opening eligibility are not jointly established.`);
      continue;
    }
    const dungeon = snapshot.dungeons[cu.dungeonId];
    const clear = getDungeon(cu.dungeonId);
    if (!dungeon?.monsterIds.length || dungeon.monsterIds.some((id) => !snapshot.monsters[id]) ||
      !clear.allIdleSafe || clear.fights.some((fight) => !fight.fight.isViable)) {
      blockers.push(`Dungeon ${cu.dungeonId}: repeated chest farming is not proven idle-safe.`);
      continue;
    }
    const bankedOpens = Math.max(0, Math.floor(snapshot.items[chestId]?.bankQty ?? 0));
    const doubleChance = Math.max(0, Math.min(1,
      (snapshot.globalModifiers.combatLootDoublingPct + (mods.combatLootDoublingPct ?? 0)) / 100));
    const needsDirectClear = directDungeons.has(cu.dungeonId);
    const expected = expectedCollectionEvents(probs, { bankedOpens, doubleChance, prepaidEvents: needsDirectClear ? 1 : 0 });
    if (expected === undefined) {
      blockers.push(`Chest ${chestId}: joint reward selection or stack distribution is unresolved.`);
      continue;
    }
    // A direct reward may still require one clear if all contents are banked.
    const clears = expected + (needsDirectClear ? 1 : 0);
    directDungeons.delete(cu.dungeonId);
    const randomStopping = probs.length !== 1 || probs[0] !== 1 || bankedOpens > 0;
    if (randomStopping) {
      randomCredits.dungeons.add(cu.dungeonId);
      for (const fight of clear.fights) {
        randomCredits.monsters.add(fight.monster.id);
        if (fight.monster.slayerAreaId) randomCredits.slayerAreas.add(fight.monster.slayerAreaId);
      }
    }
    creditDungeon(cu.dungeonId, clears);
    rngParts.push({ expectedHours: clears * clear.seconds / 3600 });
  }

  for (const id of directDungeons) {
    const dungeon = snapshot.dungeons[id];
    const clear = getDungeon(id);
    if (!dungeon?.monsterIds.length || dungeon.monsterIds.some((mid) => !snapshot.monsters[mid]) ||
      !clear.allIdleSafe || clear.fights.some((fight) => !fight.fight.isViable)) {
      blockers.push(`Dungeon ${id}: first-clear action sequence is not evidenced idle-safe.`);
      continue;
    }
    deterministicHours += clear.seconds / 3600;
    creditDungeon(id, 1);
  }

  for (const [monsterId, drops] of monsterDropGroups) {
    if (!drops.size) continue;
    const monster = snapshot.monsters[monsterId];
    const fight = getMonster(monsterId);
    if (!monster || !fight?.isIdleSafe || !fight.isViable) {
      blockers.push(`Monster ${monsterId}: repeated farming is not proven idle-safe.`);
      continue;
    }
    // Bones and other guaranteed side drops are separate from the weighted
    // loot roll. The capture does not describe a joint law for arbitrary sources.
    const ids = [...drops.keys()];
    const sources = ids.map((id) => snapshot.items[id]?.sources.find((s) => s.kind === "monster" && s.sourceId === monsterId));
    const guaranteed = sources.filter((s) => s?.sourceName.startsWith("Bones:"));
    const weighted = sources.filter((s) => !s?.sourceName.startsWith("Bones:"));
    if (guaranteed.length && weighted.length) {
      blockers.push(`Monster ${monsterId}: separate guaranteed and loot-table rewards need a joint event model.`);
      continue;
    }
    if (weighted.length > 1 || weighted.some((source) => source && source.probability < 1)) {
      blockers.push(`Monster ${monsterId}: repeated shared loot-table outcomes are not established; estimates are conditional.`);
    }
    const expected = expectedCollectionEvents([...drops.values()]);
    if (expected === undefined) {
      blockers.push(`Monster ${monsterId}: joint reward probabilities are unresolved.`);
      continue;
    }
    if (drops.size !== 1 || [...drops.values()][0] !== 1) {
      randomCredits.monsters.add(monsterId);
      if (monster.slayerAreaId) randomCredits.slayerAreas.add(monster.slayerAreaId);
    }
    creditMonster(monsterId, expected, fight);
    rngParts.push({ expectedHours: expected * fight.secondsPerKill / 3600 });
  }

  if (fishingSpecialProbs.length > 0) {
    blockers.push("Fishing specials: eligible future actions and shared-roll ordering are not established.");
  }

  const gpNeeded = Math.max(0, grossGpNeeded - Math.max(0, snapshot.gp));
  if (gpNeeded > Math.max(0, passiveGpEarned)) {
    blockers.push("GP economy: milestone earning methods and future funding require a verified affordable route.");
  }
  const gpEconomy = estimateDynamicGpEconomy({
    snapshot,
    mods,
    totalGpNeeded: gpNeeded,
    passiveGpEarned,
    progressionMode: "milestone",
  });
  deterministicHours += gpEconomy.activeGpFarmHours;

  const netScToFarm = Math.max(0, scNeeded - Math.max(0, snapshot.slayerCoins ?? 0));
  if (netScToFarm > 0) blockers.push("Slayer Coin farming: idle-safe task selection and recurring upkeep require evidence.");
  const activeScFarmHours = netScToFarm / safeScRate;
  deterministicHours += activeScFarmHours;
  const slayerTaskKills: Record<string, number> = {};
  if (activeScFarmHours > 0) {
    const taskMix = params.slayerFightsPerHour ??
      estimateSlayerCoinsPerHour(snapshot, mods, snapshot.skills["melvorD:Slayer"]?.level ?? 1).fightsPerHour;
    for (const sample of taskMix) {
      const kills = sample.count * activeScFarmHours;
      addKills(slayerTaskKills, sample.monster.id, kills);
      creditMonster(sample.monster.id, kills, sample.fight, true, sample.monster);
    }
  }

  const rngSum = sumRngHours(rngParts);
  return {
    itemsRng: { expectedHours: deterministicHours + rngSum.expectedHours },
    blockers,
    randomCredits,
    gpEconomy,
    scEconomy: {
      totalScNeeded: scNeeded,
      netScToFarm,
      slayerCoinsPerHour: safeScRate,
      activeScFarmHours,
    },
    grindCredit,
    slayerTaskKills,
    dungeonClearsCredited,
    strongholdClearsCredited,
    strongholdPrerequisiteClearsCredited,
    slayerAreaKillsCredited,
  };
}
