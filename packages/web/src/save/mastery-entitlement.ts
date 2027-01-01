import type { SkillStaticTemplate } from "./catalog-capture.ts";

/** Recover the v2 Melvor action groups only when their complete captured ordering is provable. */
export function masteryForNamespaces(template: SkillStaticTemplate, activeNamespaces: readonly string[]): {
  levels: number[];
  total: number;
  poolCap: number;
  verified: boolean;
} {
  const fallback = {
    levels: template.realmActionLevels,
    total: template.realmTotalMasteryActions ?? template.actions.length,
    poolCap: template.baseMasteryPoolCap ?? Math.max(1, template.actions.length * 500_000),
    verified: false,
  };
  if (!template.hasMastery) return fallback;
  const base = template.actions;
  const levels = template.realmActionLevels;
  const toth = template.totalMasteryActionsByNamespace?.melvorTotH ?? 0;
  const aod = template.totalMasteryActionsByNamespace?.melvorAoD ?? 0;
  const baseCount = (template.totalMasteryActionsByNamespace?.melvorD ?? 0) + (template.totalMasteryActionsByNamespace?.melvorF ?? 0);
  const baseMastery = base.filter((action) => action.hasMastery !== false);
  const tothLevels = levels.slice(base.length, base.length + toth);
  const aodLevels = levels.slice(base.length + toth);
  const total = baseCount + toth + aod;
  if (baseMastery.length !== baseCount || levels.length !== base.length + toth + aod ||
      base.some((action, index) => action.level !== levels[index]) ||
      tothLevels.some((level) => level <= 99) || aodLevels.some((level) => level > 99) ||
      template.realmTotalMasteryActions !== total || template.baseMasteryPoolCap !== total * 500_000) {
    return fallback;
  }
  const active = new Set(activeNamespaces);
  const included = baseMastery.map((action) => action.level);
  if (active.has("melvorTotH")) included.push(...tothLevels);
  if (active.has("melvorAoD")) included.push(...aodLevels);
  return { levels: included, total: included.length, poolCap: included.length * 500_000, verified: true };
}
