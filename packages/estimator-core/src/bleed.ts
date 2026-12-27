import { BLEED_SECONDS } from "./rates.ts";
import type { MonsterSnapshot } from "./types.ts";

const TICKS = 20;
const TICK_SECONDS = BLEED_SECONDS / TICKS;

// The shipped base-game catalog predates scoped passive capture. Bone Plate and Purity
// still rule out bleeds in that catalog, just as they do in a live snapshot.
const immuneTargets: Record<string, true> = {
  "melvorF:GreaterSkeletalDragon": true,
  "melvorF:MysteriousFigurePhase1": true,
  "melvorF:MysteriousFigurePhase2": true,
  "melvorF:Ahrenia": true,
  "melvorF:MysteriousFigurePhase1Stronghold": true,
  "melvorF:MysteriousFigurePhase2Stronghold": true,
  "melvorF:AhreniaStronghold": true,
};

export function ignoresBleed(monster: MonsterSnapshot): boolean {
  return immuneTargets[monster.id] || !!monster.passives?.some((mod) =>
    mod.effectGroupId === "melvorD:BleedDOT" &&
    ((mod.modifierId === "melvorD:effectImmunity" && mod.value > 0) ||
      (mod.modifierId === "melvorD:effectIgnoreChance" && mod.value >= 100))
  );
}

/** DOT snapshots a single integer per proc when the effect is applied. */
export function bleedTick(total: number): number {
  return Math.max(1, Math.floor(total / TICKS));
}

/** Average after rounding each inclusive integer roll. Stratify unusually wide ranges. */
export function meanRoll(low: number, high: number, value: (roll: number) => number): number {
  const width = high - low + 1;
  const samples = Math.min(width, 128);
  let sum = 0;
  for (let i = 0; i < samples; i++) sum += value(low + Math.floor((i + 0.5) * width / samples));
  return sum / samples;
}

/**
 * Expected number of later turns blocked by an accepted effect. Survival to turn n
 * requires that none of the earlier ticks ended it. A partial ignore is not immunity.
 */
export function blockedTurns(period: number, ignore: number, tickSeconds = TICK_SECONDS): number {
  const turns = Math.ceil(BLEED_SECONDS / period) - 1;
  if (ignore === 0) return turns;
  let total = 0;
  for (let n = 1; n <= turns; n++) total += (1 - ignore) ** Math.floor((n * period) / tickSeconds);
  return total;
}

/** Per opportunity: proc probability and its probability-weighted damage per tick. */
export interface BleedRoll {
  chance: number;
  weightedTick: number;
}

/**
 * Advance both attack clocks against ONE exclusive effect. Each accepted start occupies
 * its probability mass for ten seconds. Attempts during that window cannot extend it.
 * Use mean attack periods and a bounded representative window for long fights.
 */
export function outgoingBleedDps(
  weapon: BleedRoll,
  playerPeriod: number,
  ring: BleedRoll,
  enemyPeriod: number,
  fightSeconds: number
): number {
  if (weapon.chance + ring.chance === 0) return 0;
  const horizon = Math.min(fightSeconds, 120);
  const warmup = fightSeconds > horizon ? 20 : 0;
  let nextWeapon = weapon.chance > 0 ? playerPeriod : Infinity;
  let nextRing = ring.chance > 0 ? enemyPeriod : Infinity;
  let active = 0;
  let damage = 0;
  // Interleaved expiry time and accepted probability, in start order.
  const starts: number[] = [];
  let first = 0;
  while (Math.min(nextWeapon, nextRing) + TICK_SECONDS <= horizon) {
    const fromWeapon = nextWeapon <= nextRing;
    const time = fromWeapon ? nextWeapon : nextRing;
    if (fromWeapon) nextWeapon += playerPeriod;
    else nextRing += enemyPeriod;
    while (first < starts.length && starts[first]! <= time) {
      active -= starts[first + 1]!;
      first += 2;
    }
    const available = Math.max(0, 1 - active);
    if (available === 0) continue;
    const roll = fromWeapon ? weapon : ring;
    const accepted = available * roll.chance;
    starts.push(time + BLEED_SECONDS, accepted);
    active += accepted;
    const ticks = Math.min(TICKS, Math.floor((horizon - time) / TICK_SECONDS));
    const skipped = Math.max(0, Math.floor((warmup - time) / TICK_SECONDS));
    damage += available * roll.weightedTick * Math.max(0, ticks - skipped);
  }
  return damage / (horizon - warmup);
}
