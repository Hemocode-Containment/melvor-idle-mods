import { rawActionIntervalMs, type SimModifiers } from "./mastery-sim.ts";
import { modifyInterval, modifyXp } from "./rates.ts";
import type { CompletionSnapshot } from "./types.ts";

/** GP per obstacle after the game's percentage rounding and flat reward. */
export function agilityObstacleGp(
  snapshot: CompletionSnapshot,
  obstacle: NonNullable<CompletionSnapshot["agilityCatalog"]>["obstacles"][number],
  mods: SimModifiers,
): number {
  const action = snapshot.skills["melvorD:Agility"]?.masteryActions.find((a) => a.id === obstacle.id);
  const gpPct = snapshot.globalModifiers.currencyGainPct + mods.currencyGainPct + mods.agilityGpGainPct;
  return Math.max(0, Math.floor(obstacle.gpReward * (1 + (gpPct + (action?.agilityGpGainPct ?? 0)) / 100))
    + (action?.agilityFlatGp ?? 0));
}

type CourseGoal =
  | { kind: "built" }
  | { kind: "gp"; level: number }
  | { kind: "xp"; level: number; xpPct: number };

/** GP/h on the built course, or GP/h or XP/h with the best unlocked obstacle per slot. */
export function agilityCourseRate(snapshot: CompletionSnapshot, mods: SimModifiers, goal: CourseGoal): number {
  const skill = snapshot.skills["melvorD:Agility"];
  const obstacles = snapshot.agilityCatalog?.obstacles;
  if (!skill || !obstacles?.length) return 0;
  const built = snapshot.agilityBuiltObstacleIds;
  if (goal.kind === "built" && !built?.length) return 0;

  const best = goal.kind === "built" ? undefined : new Map<number, { reward: number; ms: number }>();
  const { halveSkillInterval, halveSkillXp } = snapshot.globalModifiers;
  let lapReward = 0;
  let lapMs = 0;
  for (const obstacle of obstacles) {
    if (goal.kind === "built" ? !built.includes(obstacle.id) : obstacle.level > goal.level) continue;
    const action = skill.masteryActions.find((a) => a.id === obstacle.id);
    // A captured interval already includes the live skill and obstacle bonuses. Only the
    // catalog-only fallback needs to reconstruct the interval from skill-wide modifiers.
    const ms = action
      ? rawActionIntervalMs(skill, action, mods, halveSkillInterval)
      : modifyInterval(
          obstacle.baseIntervalMs,
          skill.intervalModPct + mods.globalIntervalPct + (mods.skillIntervalBonusPct[skill.id] ?? 0),
          skill.flatIntervalModMs + (mods.skillFlatIntervalMs[skill.id] ?? 0),
          halveSkillInterval
        );
    // Skill.modifyCurrencyReward rounds the percentage-adjusted GP down before adding flat GP.
    const reward = goal.kind === "xp"
      ? Math.max(1, modifyXp(obstacle.baseXp, goal.xpPct, halveSkillXp))
      : agilityObstacleGp(snapshot, obstacle, mods);
    if (best) {
      const prev = best.get(obstacle.category);
      if (!prev || reward / ms > prev.reward / prev.ms) best.set(obstacle.category, { reward, ms });
    } else {
      lapReward += reward;
      lapMs += ms;
    }
  }
  if (best) {
    for (const { reward, ms } of best.values()) {
      lapReward += reward;
      lapMs += ms;
    }
  }
  return lapMs > 0 ? (lapReward * 3_600_000) / lapMs : 0;
}
