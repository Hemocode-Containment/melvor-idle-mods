/**
 * Browser-side generator for the synthetic Melvor Idle v1.3.1 checkpoint saves.
 *
 * Built as an IIFE library (`CapeCheckpoints`) by `vite.checkpoints.config.ts` and
 * pasted into the console of a logged-in Melvor Idle page running a disposable
 * character in save slot `CHECKPOINT_SLOT`. `generate(id)` runs `preflight(id)`,
 * resolves every registry id, applies the version-controlled recipe from `recipes.ts`,
 * asserts the postconditions and returns `game.generateSaveString()` directly.
 *
 * Melvor declares `let game` (and `currentCharacter`, `gameVersion`, `mod`) at classic-script
 * top level, so they are bare global lexical bindings. The game typings
 * (`melvor-idle-mod-dts`) are ambient under the repo tsconfig and vanish from this bundle.
 *
 * This module must never import Node built-ins or the Node-only `replay.ts` / `read.ts`.
 *
 * Start from a clean, idle Standard character in disposable local slot 8 with cloud
 * saving disabled and cloud writes blocked. Skip Tutorial Island in the UI; for
 * economy, also found a town with no worship before running the generator.
 */
import { xpForLevel } from "@melvor-idle-mods/estimator-core";
import {
  CHECKPOINT_GAME_VERSION,
  CHECKPOINT_GAMEMODE_ID,
  CHECKPOINT_NAMES,
  CHECKPOINT_NAMESPACES,
  CHECKPOINT_SAVE_VERSION,
  CHECKPOINT_SLOT,
  COMBAT_RECIPE,
  ECONOMY_RECIPE,
  FRESH_BASELINE,
  isCheckpointId,
  type CheckpointId,
  type RecipeBankEntry,
  type RecipeTownship,
} from "./recipes.ts";

/** `MonsterStats.KilledByPlayer`; the dts enum is not part of this runtime bundle. */
const MONSTER_STATS_KILLED_BY_PLAYER = 2;
/** `ItemStats.TimesFound`; the dts enum is not part of this runtime bundle. */
const ITEM_STATS_TIMES_FOUND = 0;
/** `ItemStats.TimesOpened`; the dts enum is not part of this runtime bundle. */
const ITEM_STATS_TIMES_OPENED = 16;

/** v1.3.1 stays at the previous level at the exact threshold; add one XP. */
const XP_BOUNDARY_MARGIN_XP = 1;

/** Never apply another recipe after generation starts, including after a failed attempt. */
let attempted = false;

/** Character state captured by the last successful preflight of the current recipe. */
let baseline: CharacterState | undefined;

interface CharacterState {
  readonly skillXp: ReadonlyMap<string, number>;
  readonly gp: number;
  readonly bank: readonly string[];
  readonly equipment: readonly string[];
}

interface ResolvedLevel {
  readonly skill: AnySkill;
  readonly level: number;
}

interface ResolvedBankItem {
  readonly item: AnyItem;
  readonly quantity: number;
}

interface ResolvedEquip {
  readonly item: EquipmentItem;
  readonly slot: EquipmentSlot;
}

interface ResolvedTownBuilding {
  readonly building: TownshipBuilding;
  readonly biome: TownshipBiome;
}

interface ResolvedEconomy {
  readonly levels: readonly ResolvedLevel[];
  readonly bank: readonly ResolvedBankItem[];
  readonly townHall: TownshipBuilding;
  readonly buildings: readonly ResolvedTownBuilding[];
}

interface ResolvedCombat {
  readonly levels: readonly ResolvedLevel[];
  readonly bank: readonly ResolvedBankItem[];
  readonly equipment: readonly ResolvedEquip[];
  readonly equipmentSet: number;
  readonly dungeons: readonly Dungeon[];
  readonly eventMap: ShopPurchase;
  readonly ringContainer: OpenableItem;
  readonly ringShard: AnyItem;
  readonly essenceSource: Monster;
  readonly staffSource: Monster;
  readonly openedRewards: readonly OpenableItem[];
  readonly upgradeTarget: AnyItem;
  readonly upgrade: ItemUpgrade;
  /** Number of times the recorded bank quantity was produced by the upgrade. */
  readonly upgradeCount: number;
  readonly passiveSlot: EquipmentSlot;
}

function fail(message: string): never {
  throw new Error(`CapeCheckpoints: ${message}`);
}

function requireThat(condition: unknown, message: string): asserts condition {
  if (!condition) fail(message);
}

function lookup<T>(registry: { getObjectByID(id: string): T | undefined }, id: string, what: string): T {
  const found = registry.getObjectByID(id);
  if (found === undefined) fail(`${what} "${id}" is not registered in the live game`);
  return found;
}

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function readCharacterState(): CharacterState {
  const skillXp = new Map<string, number>();
  for (const skill of game.skills.allObjects) skillXp.set(skill.id, skill.xp);

  const bank: string[] = [];
  for (const [item, qty] of game.bank.getSnapShot()) {
    if (qty > 0) bank.push(`${item.id} x${qty}`);
  }
  bank.sort();

  const equipment: string[] = [];
  for (const [setIndex, set] of game.combat.player.equipmentSets.entries()) {
    for (const slot of game.equipmentSlots.allObjects) {
      if (set.equipment.isSlotEmpty(slot.id)) continue;
      equipment.push(`set ${setIndex} ${slot.id}: ${set.equipment.getItemInSlot(slot.id).id}`);
    }
  }
  equipment.sort();

  return { skillXp, gp: game.gp.amount, bank, equipment };
}

function assertIdle(label: string): void {
  requireThat(
    game.activeAction === undefined && game.pausedAction === undefined,
    `${label}: an action is active or paused; stop every skill and combat action first`,
  );
}

function assertFreshBaseline(): void {
  const state = readCharacterState();
  const problems: string[] = [];
  for (const skill of game.skills.allObjects) {
    const level = FRESH_BASELINE.skillLevels[skill.id] ?? 1;
    const xp = skill.id === "melvorD:Hitpoints" ? 1155 : 0;
    if (skill.level !== level || skill.xp !== xp) {
      problems.push(`${skill.id} is level ${skill.level} with ${skill.xp} XP, expected ${level} with ${xp} XP`);
    }
  }
  if (state.gp !== FRESH_BASELINE.gp) problems.push(`GP is ${state.gp}, expected ${FRESH_BASELINE.gp}`);
  const expectedBank = FRESH_BASELINE.bank.map((entry) => `${entry.itemId} x${entry.quantity}`).sort();
  if (!sameStrings(state.bank, expectedBank)) {
    problems.push(`bank is [${state.bank.join(", ")}], expected [${expectedBank.join(", ")}]`);
  }
  const expectedEquipment = FRESH_BASELINE.equipment
    .map((entry) => `set ${entry.set} ${entry.slotId}: ${entry.itemId}`)
    .sort();
  if (!sameStrings(state.equipment, expectedEquipment)) {
    problems.push(`equipment is [${state.equipment.join(", ")}], expected [${expectedEquipment.join(", ")}]`);
  }
  if (problems.length > 0) {
    fail(
      `fresh: character is not at the post-tutorial starting state (${problems.join("; ")}). ` +
        `Observed state: ${JSON.stringify({
          skillXp: Object.fromEntries(state.skillXp),
          gp: state.gp,
          bank: state.bank,
          equipment: state.equipment,
        })}`,
    );
  }
}

function assertTownshipPristine(recipe: RecipeTownship): void {
  const township = game.township;
  requireThat(
    township.townData.townCreated,
    "economy: no town exists; create it through the normal no-worship flow first",
  );
  requireThat(
    township.townData.worship.id === recipe.noWorshipId,
    `economy: the town must have no worship (is ${township.townData.worship.id})`,
  );
  requireThat(
    township.townData.season?.id === recipe.seasonId,
    `economy: season must be ${recipe.seasonId} (is ${township.townData.season?.id ?? "none"})`,
  );
  requireThat(
    township.townData.health === recipe.health,
    `economy: town health must be ${recipe.health} (is ${township.townData.health})`,
  );
  const townHall = lookup(township.buildings, recipe.townHallId, "township building");
  requireThat(township.countNumberOfBuildings(townHall) === 0, "economy: a Town Hall is already built");
  for (const step of recipe.buildings) {
    const biome = lookup(township.biomes, step.biomeId, "township biome");
    const building = lookup(township.buildings, step.buildingId, "township building");
    requireThat(
      biome.getBuildingCount(building) === 0,
      `economy: ${building.id} is already built in ${biome.id}`,
    );
  }
}

function runPreflight(id: CheckpointId): CharacterState {
  requireThat(isCheckpointId(id), `unknown checkpoint id "${String(id)}"`);
  requireThat(!attempted, `${id} was already attempted on this page; reload with a fresh character`);
  requireThat(typeof game === "object" && game !== null, "no Melvor game is running on this page");

  const slot = typeof currentCharacter === "number" ? currentCharacter : Number.NaN;
  requireThat(slot === CHECKPOINT_SLOT, `wrong save slot: ${slot} is loaded, slot ${CHECKPOINT_SLOT} is required`);

  const name = CHECKPOINT_NAMES[id];
  // The live header holds a Gamemode object; only the parsed export uses the string gameMode.
  const header = game.getSaveHeader();
  requireThat(header.characterName === name, `header character name is "${header.characterName}", expected "${name}"`);
  requireThat(game.characterName === name, `character name is "${game.characterName}", expected "${name}"`);
  requireThat(
    header.saveVersion === CHECKPOINT_SAVE_VERSION,
    `save version is ${header.saveVersion}, expected ${CHECKPOINT_SAVE_VERSION}`,
  );

  const liveVersion: string = gameVersion;
  requireThat(liveVersion === CHECKPOINT_GAME_VERSION, `game version is ${liveVersion}, expected ${CHECKPOINT_GAME_VERSION}`);

  requireThat(
    game.currentGamemode.id === CHECKPOINT_GAMEMODE_ID && header.currentGamemode.id === CHECKPOINT_GAMEMODE_ID,
    `gamemode is ${game.currentGamemode.id}, expected ${CHECKPOINT_GAMEMODE_ID}`,
  );

  const expectedNamespaces = new Set(CHECKPOINT_NAMESPACES[id]);
  const liveNamespaces = new Set(header.activeNamespaces);
  requireThat(
    liveNamespaces.size === expectedNamespaces.size && [...expectedNamespaces].every((ns) => liveNamespaces.has(ns)),
    `active namespaces are [${[...liveNamespaces].sort().join(", ")}], expected [${[...expectedNamespaces].sort().join(", ")}]`,
  );
  const modded = [...game.registeredNamespaces.registeredNamespaces.values()].filter((ns) => ns.isModded);
  requireThat(modded.length === 0, `modded namespaces are registered: ${modded.map((ns) => ns.name).join(", ")}`);
  requireThat(header.modProfile === null, "the save carries a mod profile");
  const manager = typeof mod === "undefined" ? undefined : mod.manager;
  if (manager !== undefined) {
    requireThat(manager.activeProfile === null, "a mod profile is active");
    const loadedMods = manager.getLoadedModList();
    requireThat(loadedMods.length === 0, `mods are loaded: ${loadedMods.join(", ")}`);
  }

  requireThat(game.tutorial.complete, "the tutorial is not complete");
  requireThat(game.settings.autoCloudSave === false, "automatic cloud saving is still enabled");
  requireThat(header.offlineAction === undefined, "the save has a pending offline action");
  assertIdle(id);

  assertFreshBaseline();
  requireThat(
    game.stats.Items.statsMap.size === 0 &&
      game.stats.Monsters.statsMap.size === 0 &&
      game.shop.upgradesPurchased.size === 0 &&
      game.petManager.unlocked.size === 0 &&
      game.combat.getDungeonCompletionSnapshot().size === 0,
    "the character already has discovery, combat, purchase or pet progress",
  );
  if (id === "economy") assertTownshipPristine(ECONOMY_RECIPE.township);
  else requireThat(!game.township.townData.townCreated, "the character already founded a town");

  const state = readCharacterState();
  baseline = state;
  return state;
}

/**
 * Rejects unless the loaded character is an unused disposable character in slot
 * `CHECKPOINT_SLOT`, named for `id`, on v1.3.1 in Standard mode with exactly the
 * recipe's namespaces, no mods, a completed tutorial and no active or paused action.
 * Never mutates game state.
 */
export function preflight(id: CheckpointId): void {
  runPreflight(id);
}

function resolveLevels(levels: Readonly<Record<string, number>>): ResolvedLevel[] {
  return Object.entries(levels).map(([skillId, level]) => ({
    skill: lookup(game.skills, skillId, "skill"),
    level,
  }));
}

function resolveBank(entries: readonly RecipeBankEntry[]): ResolvedBankItem[] {
  return entries.map((entry) => ({
    item: lookup(game.items, entry.itemId, "item"),
    quantity: entry.quantity,
  }));
}

function resolveEconomy(): ResolvedEconomy {
  const recipe = ECONOMY_RECIPE;
  const township = game.township;
  return {
    levels: resolveLevels(recipe.levels),
    bank: resolveBank(recipe.bank),
    townHall: lookup(township.buildings, recipe.township.townHallId, "township building"),
    buildings: recipe.township.buildings.flatMap((step) => {
      const cap = lookup(township.buildings, step.buildingId, "township building");
      const biome = lookup(township.biomes, step.biomeId, "township biome");
      const chain: TownshipBuilding[] = [];
      for (let building: TownshipBuilding | undefined = cap; building !== undefined; building = building.upgradesFrom) {
        requireThat(building.biomes.includes(biome), `${building.id} cannot be built in ${biome.id}`);
        chain.unshift(building);
      }
      return chain.map((building) => ({ building, biome }));
    }),
  };
}

function resolveCombat(): ResolvedCombat {
  const recipe = COMBAT_RECIPE;
  const equipment = recipe.equipment.map((entry) => {
    const item = lookup(game.items.equipment, entry.itemId, "equipment item");
    const slot = lookup(game.equipmentSlots, entry.slotId, "equipment slot");
    requireThat(item.validSlots.includes(slot), `${item.id} cannot be equipped in ${slot.id}`);
    return { item, slot };
  });
  const bank = resolveBank(recipe.bank);
  const upgradeTarget = lookup(game.items, recipe.upgradedItemId, "item");
  const upgrade = [...game.bank.itemUpgrades.values()]
    .flat()
    .find((candidate) => candidate.upgradedItem.id === upgradeTarget.id && !candidate.isDowngrade);
  requireThat(upgrade !== undefined, `no upgrade produces ${upgradeTarget.id}`);
  const ringEntry = bank.find((entry) => entry.item.id === upgradeTarget.id);
  requireThat(ringEntry !== undefined, `${upgradeTarget.id} must be granted by the recipe bank`);
  requireThat(
    ringEntry.quantity % upgrade.upgradedQuantity === 0,
    `${upgradeTarget.id} quantity ${ringEntry.quantity} is not a multiple of the upgrade quantity ${upgrade.upgradedQuantity}`,
  );
  return {
    levels: resolveLevels(recipe.levels),
    bank,
    equipment,
    equipmentSet: recipe.equipmentSet,
    dungeons: recipe.dungeonIds.map((dungeonId) => lookup(game.dungeons, dungeonId, "dungeon")),
    eventMap: lookup(game.shop.purchases, recipe.eventMapPurchaseId, "shop purchase"),
    ringContainer: lookup(game.items.openables, recipe.ringContainerId, "openable item"),
    ringShard: lookup(game.items, recipe.ringShardId, "item"),
    essenceSource: lookup(game.monsters, recipe.essenceSourceId, "monster"),
    staffSource: lookup(game.monsters, recipe.staffSourceId, "monster"),
    openedRewards: recipe.openedRewardIds.map((itemId) => lookup(game.items.openables, itemId, "openable item")),
    upgradeTarget,
    upgrade,
    upgradeCount: ringEntry.quantity / upgrade.upgradedQuantity,
    passiveSlot: lookup(game.equipmentSlots, recipe.passiveSlotId, "equipment slot"),
  };
}

function applyLevels(levels: readonly ResolvedLevel[]): void {
  for (const { skill, level } of levels) {
    skill.setXP(xpForLevel(level) + XP_BOUNDARY_MARGIN_XP);
    requireThat(skill.level === level, `${skill.id} reached level ${skill.level}, expected ${level}`);
  }
}

function applyGp(amount: number): void {
  game.gp.set(amount);
  requireThat(game.gp.amount === amount, `GP is ${game.gp.amount}, expected ${amount}`);
}

/** Raises `stat` for `item` to at least `target`, recording only the missing history. */
function creditItemStat(item: AnyItem, stat: number, target: number): void {
  const current = game.stats.Items.get(item, stat);
  if (current < target) game.stats.Items.add(item, stat, target - current);
}

/** Raises the player-kill count for `monster` to at least `target`, recording only the missing kills. */
function creditMonsterKills(monster: Monster, target: number): void {
  const current = game.stats.Monsters.get(monster, MONSTER_STATS_KILLED_BY_PLAYER);
  if (current < target) game.stats.Monsters.add(monster, MONSTER_STATS_KILLED_BY_PLAYER, target - current);
}

function grantBankItem(item: AnyItem, quantity: number): void {
  const quantityBefore = game.bank.getQty(item);
  const foundBefore = game.stats.itemFindCount(item);
  requireThat(game.bank.addItem(item, quantity, false, true, true), `bank rejected ${item.id} x${quantity}`);
  requireThat(
    game.bank.getQty(item) === quantityBefore + quantity,
    `bank holds ${game.bank.getQty(item)} ${item.id}, expected ${quantityBefore + quantity}`,
  );
  creditItemStat(item, ITEM_STATS_TIMES_FOUND, foundBefore + quantity);
  requireThat(
    game.stats.itemFindCount(item) === foundBefore + quantity,
    `${item.id} find count is ${game.stats.itemFindCount(item)}, expected ${foundBefore + quantity}`,
  );
}

function applyEconomy(resolved: ResolvedEconomy): void {
  const recipe = ECONOMY_RECIPE.township;
  const township = game.township;
  applyLevels(resolved.levels);
  applyGp(ECONOMY_RECIPE.gp);
  for (const { item, quantity } of resolved.bank) grantBankItem(item, quantity);

  // A normal upgrade retains the lower tier's count. Fill each tier only once
  // its prerequisites are met; a later biome can unlock a deferred tier here.
  let pending = resolved.buildings;
  while (pending.length > 0) {
    const deferred = pending.filter(({ building, biome }) => {
      const previous = building.upgradesFrom;
      if (!township.isBiomeUnlocked(biome) || !township.canBuildTierOfBuilding(building) ||
          (previous !== undefined && !township.isBuildingMaxed(previous, biome))) return true;

      const missing = township.getBuildingCountRemainingForLevelUp(building, biome);
      if (missing > 0) biome.addBuildings(building, missing);
      biome.setBuildingEfficiency(building, recipe.efficiency);
      township.updateForBuildingChange();
      township.computeTownStats();
      return false;
    });
    requireThat(
      deferred.length < pending.length,
      `economy: construction requirements block ${deferred.map(({ building, biome }) => `${building.id} in ${biome.id}`).join(", ")}`,
    );
    pending = deferred;
  }
}

/** Required clears for a recorded dungeon, including source and entry prerequisites. */
function dungeonClears(dungeon: Dungeon): number {
  return 1 + (COMBAT_RECIPE.extraDungeonClears[dungeon.id] ?? 0);
}

/** Minimum encountered kills from the registered dungeon rosters and event bosses. */
function dungeonKills(dungeons: readonly Dungeon[]): Map<Monster, number> {
  const kills = new Map<Monster, number>();
  const add = (monster: Monster, count: number) => kills.set(monster, (kills.get(monster) ?? 0) + count);
  for (const dungeon of dungeons) {
    const clears = dungeonClears(dungeon);
    for (const monster of dungeon.monsters) add(monster, clears);
    if (dungeon.event !== undefined) {
      // The fifth stage uses the final boss already in the dungeon roster.
      add(dungeon.event.firstBossMonster, 4 * clears);
      for (const area of dungeon.event.slayerAreas) {
        for (const monster of area.monsters) add(monster, clears);
      }
    }
  }
  return kills;
}

function equipRecipeItems(resolved: ResolvedCombat): void {
  const player = game.combat.player;
  for (const { item, slot } of resolved.equipment) {
    requireThat(
      player.equipItem(item, resolved.equipmentSet, slot),
      `${item.id} could not be equipped in ${slot.id}`,
    );
    const set = player.equipmentSets[resolved.equipmentSet];
    requireThat(set !== undefined, `equipment set ${resolved.equipmentSet} does not exist`);
    requireThat(
      !set.equipment.isSlotEmpty(slot.id) && set.equipment.getItemInSlot(slot.id).id === item.id,
      `${slot.id} does not hold ${item.id} after equipping`,
    );
    requireThat(game.bank.getQty(item) === 0, `${item.id} must leave the bank when equipped`);
  }
}

function recordDungeonClears(resolved: ResolvedCombat): void {
  for (const dungeon of resolved.dungeons) {
    const completions = dungeonClears(dungeon);
    requireThat(
      game.checkRequirements(dungeon.entryRequirements, false),
      `${dungeon.id} entry requirements are not met by the recipe`,
    );
    if (dungeon.unlockRequirement !== undefined) {
      requireThat(
        game.checkRequirements(dungeon.unlockRequirement, false),
        `${dungeon.id} unlock requirements are not met by the recipe`,
      );
    }
    game.combat.setDungeonCompleteCount(dungeon, completions);
    requireThat(
      game.combat.getDungeonCompleteCount(dungeon) === completions,
      `${dungeon.id} completion count is ${game.combat.getDungeonCompleteCount(dungeon)}, expected ${completions}`,
    );
    for (const reward of dungeon.rewards) creditItemStat(reward, ITEM_STATS_TIMES_FOUND, completions);
    if (dungeon.oneTimeReward !== undefined) {
      creditItemStat(dungeon.oneTimeReward, ITEM_STATS_TIMES_FOUND, 1);
    }
    if (dungeon.event !== undefined) {
      requireThat(game.checkRequirements(resolved.eventMap.purchaseRequirements, false), "the event map purchase is locked");
      game.shop.upgradesPurchased.set(resolved.eventMap, 1);
      for (const reward of dungeon.event.itemRewards) creditItemStat(reward, ITEM_STATS_TIMES_FOUND, 1);
      game.petManager.unlockPet(dungeon.event.pet);
    }
  }
  for (const [monster, kills] of dungeonKills(resolved.dungeons)) creditMonsterKills(monster, kills);
  creditMonsterKills(resolved.staffSource, 1);
  const ringInputs = resolved.upgrade.itemCosts;
  const rings = ringInputs.find(({ item }) => item.id === "melvorF:Warlock_Ring")!.quantity * resolved.upgradeCount;
  const essence = ringInputs.find(({ item }) => item.id === "melvorF:Burning_Essence")!.quantity * resolved.upgradeCount;
  // One ring or essence per recorded drop, and one hundred shards per Water Chest.
  creditItemStat(resolved.ringShard, ITEM_STATS_TIMES_FOUND, rings * 100);
  creditItemStat(resolved.ringContainer, ITEM_STATS_TIMES_FOUND, rings);
  creditItemStat(resolved.ringContainer, ITEM_STATS_TIMES_OPENED, rings);
  creditMonsterKills(resolved.essenceSource, essence);
  for (const openable of resolved.openedRewards) {
    creditItemStat(openable, ITEM_STATS_TIMES_FOUND, 1);
    creditItemStat(openable, ITEM_STATS_TIMES_OPENED, 1);
    requireThat(game.bank.getQty(openable) === 0, `${openable.id} was opened and must not remain in the bank`);
  }
  for (const cost of resolved.upgrade.itemCosts) {
    creditItemStat(cost.item, ITEM_STATS_TIMES_FOUND, cost.quantity * resolved.upgradeCount);
    requireThat(
      game.bank.getQty(cost.item) === 0,
      `${cost.item.id} was consumed by the ${resolved.upgradeTarget.id} upgrade and must not remain in the bank`,
    );
  }
  requireThat(
    game.checkRequirements(resolved.passiveSlot.requirements, false),
    "the passive slot is still locked after the recorded dungeon clears",
  );
}

function applyCombat(resolved: ResolvedCombat): void {
  applyLevels(resolved.levels);
  applyGp(COMBAT_RECIPE.gp);
  for (const { item, quantity } of resolved.bank) grantBankItem(item, quantity);
  equipRecipeItems(resolved);
  recordDungeonClears(resolved);
}

function assertEconomyPostconditions(resolved: ResolvedEconomy): void {
  const recipe = ECONOMY_RECIPE.township;
  const township = game.township;
  for (const { skill, level } of resolved.levels) {
    requireThat(skill.level === level, `${skill.id} is level ${skill.level}, expected ${level}`);
  }
  requireThat(game.gp.amount === ECONOMY_RECIPE.gp, `GP is ${game.gp.amount}, expected ${ECONOMY_RECIPE.gp}`);
  for (const { item, quantity } of resolved.bank) {
    requireThat(game.bank.getQty(item) === quantity, `bank holds ${game.bank.getQty(item)} ${item.id}, expected ${quantity}`);
    requireThat(
      game.stats.itemFindCount(item) >= quantity,
      `${item.id} find count is ${game.stats.itemFindCount(item)}, expected at least ${quantity}`,
    );
  }
  requireThat(township.townData.townCreated, "economy: the town does not exist");
  requireThat(township.townData.worship.id === recipe.noWorshipId, `economy: worship is ${township.townData.worship.id}`);
  requireThat(township.townData.season?.id === recipe.seasonId, `economy: season is ${township.townData.season?.id ?? "none"}`);
  requireThat(township.townData.health === recipe.health, `economy: town health is ${township.townData.health}`);
  requireThat(township.countNumberOfBuildings(resolved.townHall) === 0, "economy: a Town Hall is built");
  requireThat(
    township.currentPopulation === recipe.expectedPopulation,
    `economy: population is ${township.currentPopulation}, expected ${recipe.expectedPopulation}`,
  );
  for (const { building, biome } of resolved.buildings) {
    requireThat(biome.getBuildingCount(building) > 0, `economy: no ${building.id} in ${biome.id}`);
    requireThat(
      township.isBuildingMaxed(building, biome),
      `economy: ${building.id} in ${biome.id} is not at its per-biome maximum`,
    );
    requireThat(
      biome.getBuildingEfficiency(building) === recipe.efficiency,
      `economy: ${building.id} efficiency in ${biome.id} is ${biome.getBuildingEfficiency(building)}, expected ${recipe.efficiency}`,
    );
  }
}

function assertCombatPostconditions(resolved: ResolvedCombat): void {
  for (const { skill, level } of resolved.levels) {
    requireThat(skill.level === level, `${skill.id} is level ${skill.level}, expected ${level}`);
  }
  requireThat(game.gp.amount === COMBAT_RECIPE.gp, `GP is ${game.gp.amount}, expected ${COMBAT_RECIPE.gp}`);
  const equippedIds = new Set(resolved.equipment.map((entry) => entry.item.id));
  for (const { item, quantity } of resolved.bank) {
    const expectedBank = quantity - (equippedIds.has(item.id) ? 1 : 0);
    requireThat(game.bank.getQty(item) === expectedBank, `bank holds ${game.bank.getQty(item)} ${item.id}, expected ${expectedBank}`);
    requireThat(
      game.stats.itemFindCount(item) === quantity,
      `${item.id} find count is ${game.stats.itemFindCount(item)}, expected ${quantity}`,
    );
  }
  const set = game.combat.player.equipmentSets[resolved.equipmentSet];
  requireThat(set !== undefined, `equipment set ${resolved.equipmentSet} does not exist`);
  for (const { item, slot } of resolved.equipment) {
    requireThat(
      !set.equipment.isSlotEmpty(slot.id) && set.equipment.getItemInSlot(slot.id).id === item.id,
      `${slot.id} does not hold ${item.id}`,
    );
  }
  for (const dungeon of resolved.dungeons) {
    const completions = dungeonClears(dungeon);
    requireThat(
      game.combat.getDungeonCompleteCount(dungeon) === completions,
      `${dungeon.id} completion count is ${game.combat.getDungeonCompleteCount(dungeon)}, expected ${completions}`,
    );
    for (const reward of dungeon.rewards) {
      requireThat(game.stats.itemFindCount(reward) >= completions, `${reward.id} clear reward was not discovered`);
    }
    if (dungeon.oneTimeReward !== undefined) {
      requireThat(game.stats.itemFindCount(dungeon.oneTimeReward) >= 1, `${dungeon.oneTimeReward.id} was not discovered`);
    }
    if (dungeon.event !== undefined) {
      requireThat(game.shop.getPurchaseCount(resolved.eventMap) === 1, "the event map was not purchased");
      requireThat(game.petManager.unlocked.has(dungeon.event.pet), "the event pet was not unlocked");
      for (const reward of dungeon.event.itemRewards) {
        requireThat(game.stats.itemFindCount(reward) >= 1, `${reward.id} event reward was not discovered`);
      }
    }
  }
  for (const [monster, count] of dungeonKills(resolved.dungeons)) {
    const kills = game.stats.Monsters.get(monster, MONSTER_STATS_KILLED_BY_PLAYER);
    requireThat(kills >= count, `${monster.id} has ${kills} player kills, expected at least ${count}`);
  }
  for (const openable of resolved.openedRewards) {
    requireThat(game.stats.itemFindCount(openable) >= 1, `${openable.id} was never found`);
    requireThat(
      game.stats.Items.get(openable, ITEM_STATS_TIMES_OPENED) >= 1,
      `${openable.id} TimesOpened is ${game.stats.Items.get(openable, ITEM_STATS_TIMES_OPENED)}, expected at least 1`,
    );
    requireThat(game.bank.getQty(openable) === 0, `${openable.id} must not remain in the bank`);
  }
  for (const cost of resolved.upgrade.itemCosts) {
    const expected = cost.quantity * resolved.upgradeCount;
    requireThat(
      game.stats.itemFindCount(cost.item) >= expected,
      `${cost.item.id} find count is ${game.stats.itemFindCount(cost.item)}, expected at least ${expected}`,
    );
    requireThat(game.bank.getQty(cost.item) === 0, `${cost.item.id} must not remain in the bank`);
  }
  requireThat(game.checkRequirements(resolved.passiveSlot.requirements, false), "the passive slot is not unlocked");
}

/** Verifies the live character against the recipe of `id`; requires a preflight first. */
export function assertPostconditions(id: CheckpointId): void {
  requireThat(baseline !== undefined, "preflight must run before assertPostconditions");
  const before = baseline;
  assertIdle(id);
  if (id === "fresh") {
    const state = readCharacterState();
    requireThat(
      state.gp === before.gp &&
        state.skillXp.size === before.skillXp.size &&
        [...state.skillXp].every(([skillId, xp]) => before.skillXp.get(skillId) === xp) &&
        sameStrings(state.bank, before.bank) &&
        sameStrings(state.equipment, before.equipment),
      "fresh: character state changed",
    );
    assertFreshBaseline();
    return;
  }
  if (id === "economy") {
    assertEconomyPostconditions(resolveEconomy());
    return;
  }
  assertCombatPostconditions(resolveCombat());
}

/**
 * Applies the recipe of `id` to the loaded disposable character and returns the save
 * string to write to `fixtures/saves/<id>.txt`. Throws before mutating anything when
 * preflight or id resolution fails; afterwards the character must be discarded.
 */
export function generate(id: CheckpointId): string {
  runPreflight(id);
  if (id === "economy") {
    const resolved = resolveEconomy();
    attempted = true;
    applyEconomy(resolved);
  } else if (id === "combat") {
    const resolved = resolveCombat();
    attempted = true;
    applyCombat(resolved);
  } else {
    attempted = true;
  }
  assertPostconditions(id);
  assertIdle(id);
  return game.generateSaveString();
}
