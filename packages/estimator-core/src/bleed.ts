import { BLEED_SECONDS, DOTS, type DotKind } from "./rates.ts";
import type { MonsterSnapshot } from "./types.ts";

const TICKS = 20;
const TICK_SECONDS = BLEED_SECONDS / TICKS;

// The shipped catalog predates scoped passive capture. Use the same immunities
// as the live snapshot (wiki GameData/data3, monsters and combatPassives).
const purity: Record<string, true> = {
  "melvorF:MysteriousFigurePhase1": true,
  "melvorF:MysteriousFigurePhase2": true,
  "melvorF:Ahrenia": true,
  "melvorF:MysteriousFigurePhase1Stronghold": true,
  "melvorF:MysteriousFigurePhase2Stronghold": true,
  "melvorF:AhreniaStronghold": true,
};

const purityGroups: Record<string, true> = {
  "melvorD:BurnDOT": true,
  "melvorD:BleedDOT": true,
  "melvorD:PoisonDOT": true,
  "melvorD:Debuff": true,
  "melvorD:StunLike": true,
  "melvorD:Sleep": true,
  "melvorD:Curse": true,
};
const afflictedMight = ["melvorF:Bane", "melvorF:BaneInstrumentOfFear"];
const immuneTargets: Record<string, readonly string[]> = {
  "melvorD:BleedDOT": ["melvorF:GreaterSkeletalDragon"],
  "melvorD:BurnDOT": ["melvorF:CursedLich"],
  "melvorD:Frostburn": ["melvorF:CursedLich"],
  "melvorD:StunLike": [...afflictedMight, "melvorF:GreaterSkeletalDragon"],
  "melvorD:Sleep": afflictedMight,
  "melvorD:Slow": [...afflictedMight, "melvorF:SpikedRedClaw"],
  "melvorD:PoisonDOT": ["melvorF:LegaranWurm", "melvorF:NoxiousSerpent", "melvorF:VenomousSnake", "melvorF:GiantMoth"],
};

/** Check scoped immunity and full ignore before estimating an effect. */
export function ignoresCombatEffect(monster: MonsterSnapshot, groupId: string): boolean {
  return (purity[monster.id] === true && purityGroups[groupId] === true) ||
    immuneTargets[groupId]?.includes(monster.id) === true || !!monster.passives?.some((mod) =>
    mod.effectGroupId === groupId &&
    ((mod.modifierId === "melvorD:effectImmunity" && mod.value > 0) ||
      (mod.modifierId === "melvorD:effectIgnoreChance" && mod.value >= 100))
  );
}

/** Round the capped, resisted damage group separately for each proc. */
export function dotTick(kind: DotKind, hp: number, resistance: number, numberMultiplier: number): number {
  const { maxHpPct, cap, ticks } = DOTS[kind];
  const total = Math.min(cap * numberMultiplier, hp * maxHpPct / 100);
  return Math.max(1, Math.floor(total * resistance / ticks));
}

/** DOT snapshots a single integer per proc when the effect is applied. */
export function bleedTick(total: number): number {
  return Math.max(1, Math.floor(total / TICKS));
}

/** Later ticks require the prior ticks not to end the effect. The first tick always deals damage. */
export function expectedDotTicks(ticks: number, ignore: number): number {
  return ignore > 0 ? (1 - (1 - ignore) ** ticks) / ignore : ticks;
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
export function blockedTurns(period: number, ignore: number, tickSeconds = TICK_SECONDS, duration = BLEED_SECONDS): number {
  const turns = Math.ceil(duration / period) - 1;
  if (ignore === 0) return turns;
  let total = 0;
  for (let n = 1; n <= turns; n++) total += (1 - ignore) ** Math.floor((n * period) / tickSeconds);
  return total;
}

/**
 * Applications during one special, conditional on starting without the effect.
 * Only channels spanning expiry can accept more than one start without ignore.
 */
export function dotStarts(
  chance: number, strikes: number, spacing: number, seconds: number, tickSeconds: number,
  ignore = 0, openingChance = chance
): number {
  if ((chance <= 0 && openingChance <= 0) || strikes === 0) return 0;
  if ((strikes - 1) * spacing < (ignore > 0 ? tickSeconds : seconds)) {
    return 1 - (1 - openingChance) * (1 - chance) ** (strikes - 1);
  }
  const starts: number[] = [];
  let total = 0;
  for (let i = 0; i < strikes; i++) {
    let blocked = 0;
    for (let j = i - 1; j >= 0; j--) {
      const elapsed = (i - j) * spacing;
      if (elapsed >= seconds) break;
      blocked += starts[j]! * (1 - ignore) ** Math.floor(elapsed / tickSeconds);
    }
    const accepted = Math.max(0, 1 - blocked) * (i === 0 ? openingChance : chance);
    starts.push(accepted);
    total += accepted;
  }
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
