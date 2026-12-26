import type { NavTarget } from "./types.ts";

export interface EstimatorNavigateRuntime {
  game?: typeof game;
  changePage?: typeof changePage;
}

function resolveRuntime(override?: EstimatorNavigateRuntime): EstimatorNavigateRuntime {
  const g = typeof globalThis !== "undefined" ? (globalThis as Record<string, unknown>) : {};
  return {
    game: override?.game ?? (typeof game !== "undefined" ? game : (g.game as typeof game | undefined)),
    changePage:
      override?.changePage ??
      (typeof changePage === "function" ? changePage : (g.changePage as typeof changePage | undefined)),
  };
}

const SKILL_PAGE_IDS: Record<string, string> = {
  "melvorD:Woodcutting": "melvorD:Woodcutting",
  "melvorD:Fishing": "melvorD:Fishing",
  "melvorD:Firemaking": "melvorD:Firemaking",
  "melvorD:Cooking": "melvorD:Cooking",
  "melvorD:Mining": "melvorD:Mining",
  "melvorD:Smithing": "melvorD:Smithing",
  "melvorD:Thieving": "melvorD:Thieving",
  "melvorD:Farming": "melvorD:Farming",
  "melvorD:Fletching": "melvorD:Fletching",
  "melvorD:Crafting": "melvorD:Crafting",
  "melvorD:Runecrafting": "melvorD:Runecrafting",
  "melvorD:Herblore": "melvorD:Herblore",
  "melvorD:Agility": "melvorD:Agility",
  "melvorD:Summoning": "melvorD:Summoning",
  "melvorD:Astrology": "melvorD:Astrology",
  "melvorD:Township": "melvorD:Township",
};

/**
 * Navigates to the relevant Melvor Idle page for an unlock recommendation.
 */
export function navigateToUnlockTarget(
  target: NavTarget,
  runtime?: EstimatorNavigateRuntime
): boolean {
  const rt = resolveRuntime(runtime);
  const g = rt.game;
  if (!g || typeof rt.changePage !== "function") return false;

  if (target.kind === "shop") {
    const shopPage = g.pages?.getObjectByID?.("melvorD:Shop");
    if (!shopPage) return false;
    rt.changePage(shopPage);
    return true;
  }

  if (target.kind === "combat" || target.kind === "dungeon" || target.kind === "slayer") {
    const combatPage = g.pages?.getObjectByID?.("melvorD:Combat");
    if (!combatPage) return false;
    rt.changePage(combatPage);
    return true;
  }

  if (target.kind === "township") {
    const tsSkill = g.skills?.getObjectByID?.("melvorD:Township");
    const tsPage =
      (tsSkill ? g.getPagesForSkill?.(tsSkill)?.[0] : undefined) ??
      g.pages?.getObjectByID?.("melvorD:Township");
    if (!tsPage) return false;
    rt.changePage(tsPage, undefined, tsSkill);
    return true;
  }

  const skillId = target.skillId ?? "melvorD:Woodcutting";
  const skill = g.skills?.getObjectByID?.(skillId);
  const pageId = target.pageId ?? SKILL_PAGE_IDS[skillId] ?? "melvorD:Combat";
  const page =
    (skill ? g.getPagesForSkill?.(skill)?.[0] : undefined) ??
    g.pages?.getObjectByID?.(pageId);
  if (!page) return false;
  rt.changePage(page, undefined, skill);
  return true;
}
