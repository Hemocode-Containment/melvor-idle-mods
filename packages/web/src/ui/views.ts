import type {
  CapeRoute,
  CapeStep,
  CapeTarget,
  CompletionEstimatePlan,
  GpComparison,
  GpPick,
  PetFarmPick,
  SkillcapeAdvice,
  SkillcapeSkillAdvice,
} from "@melvor-idle-mods/estimator-core";
import type { BankSlotRecommendation, BankSlotSourceKind } from "../advice/bank-slot.ts";
import type { DisplayNameMaps, SnapshotSummary } from "../worker/protocol.ts";
import {
  createCard,
  createFilterableTable,
  createTable,
  disposeScrollCues,
  el,
  fmt,
  humanizeId,
  type FilterableTableState,
} from "./dom.ts";

export interface DashboardRenderData {
  plan: CompletionEstimatePlan;
  snapshot: SnapshotSummary;
  bankAdvice: BankSlotRecommendation;
  names: DisplayNameMaps;
  dailyUptimeHours: number;
  searchBudgetMs?: number;
  petsTableState?: FilterableTableState;
  /** Open Skillcape and mastery disclosures for this estimate, including when Skills is off-screen. */
  openSkillDisclosures?: Set<string>;
  /** Deep-route search buttons for a completed plan; without it no skill offers a search. */
  skillcapeActions?: {
    search: (skillId: string) => void;
    resume: () => void;
    busy: boolean;
    pausedBy?: "cancel";
  };
}

export type TabKey =
  | "roadmap"
  | "skills"
  | "items"
  | "combat"
  | "monsters"
  | "pets"
  | "bank";

const BANK_KIND_LABELS: Record<BankSlotSourceKind, string> = {
  bankToken: "Token in bank",
  shop: "GP Shop",
  abyssalShop: "Abyssal Shop (AP)",
  agilityPillar: "Agility Pillar",
  astrology: "Astrology",
  museumMilestone: "Archaeology Museum",
  cartographyMastery: "Cartography Mastery",
  townshipTask: "Township Task",
  dungeonChest: "God Dungeon Chest",
};

function formatItemSource(rawSource: string, names: DisplayNameMaps): string {
  const colonIdx = rawSource.indexOf(":");
  if (colonIdx === -1) return rawSource;
  const kind = rawSource.slice(0, colonIdx);
  const targetId = rawSource.slice(colonIdx + 1);
  const label =
    names.monsters[targetId] ??
    names.dungeons[targetId] ??
    names.skills[targetId] ??
    names.items[targetId] ??
    names.slayerAreas[targetId] ??
    humanizeId(targetId);
  const kindLabel = kind.charAt(0).toUpperCase() + kind.slice(1);
  return `${kindLabel}: ${label}`;
}

function buildSummaryPanel(data: DashboardRenderData): HTMLElement {
  const { plan, snapshot } = data;
  const panel = el("section", { className: "summary-panel", "aria-label": "Completion summary" });

  const titleRow = el(
    "div",
    { className: "summary-title-row" },
    el(
      "h2",
      undefined,
      snapshot.characterName ? `${snapshot.characterName} — Summary` : "Summary"
    ),
    plan.unlocksPending
      ? el("span", { className: "pill pill-pending" }, "Evaluating unlock roadmap…")
      : el("span", { className: "pill pill-done" }, "Complete")
  );
  panel.appendChild(titleRow);

  if (!plan.isSupportedMode) {
    panel.appendChild(
      el(
        "div",
        { className: "banner banner-warn", role: "alert" },
        el("strong", undefined, "Unsupported gamemode: "),
        plan.unsupportedReason ??
          `${plan.gamemodeName} is outside the Standard/Hardcore base-game model, so estimates are approximate.`
      )
    );
  }

  if (plan.isComplete) {
    panel.appendChild(
      el(
        "div",
        { className: "banner banner-success" },
        el("strong", undefined, "Base Game 100% Complete: "),
        plan.assumptionsNote ?? "Ready to purchase the Cape of Completion."
      )
    );
  }

  const cards = el(
    "div",
    { className: "grid" },
    createCard("Progress", `${fmt(plan.progressPercent, 1)}%`),
    createCard("Expected hours", `${fmt(plan.totalExpectedHours, 1)} h`),
    createCard("Active hours", `${fmt(plan.totalActiveHours, 1)} h`),
    createCard("Concurrent wall", `${fmt(plan.totalConcurrentWallHours, 1)} h`),
    createCard(
      "RNG P50 / P90",
      `${fmt(plan.rngRange.p50Hours, 0)} / ${fmt(plan.rngRange.p90Hours, 0)} h`
    ),
    createCard(
      "Gamemode",
      plan.gamemodeName,
      snapshot.passiveSlotUnlocked ? "Passive slot unlocked" : "Passive slot locked"
    ),
    createCard("Fidelity", plan.fidelityTier ?? (plan.unlocksPending ? "baseline" : "—")),
    createCard("GP", fmt(snapshot.gp, 0))
  );
  panel.appendChild(cards);

  if (plan.categories.length > 0) {
    const catRows = plan.categories.map((cat) => {
      const pct = cat.maximum > 0 ? (cat.current / cat.maximum) * 100 : 100;
      return [
        cat.label,
        `${cat.current.toLocaleString()} / ${cat.maximum.toLocaleString()}`,
        `${fmt(pct, 1)}%`,
        fmt(cat.remainingActiveHours, 1),
        fmt(cat.remainingWallHours, 1),
      ];
    });
    panel.appendChild(
      createTable(
        ["Category", "Progress", "%", "Active h", "Wall h"],
        catRows,
        "None.",
        { numericCols: [2, 3, 4] }
      )
    );
  }

  return panel;
}

/** Whether the steps use the same method, rate, supplies, and safety lane. */
function sameCapeActivity(a: CapeStep, b: CapeStep): boolean {
  return a.action === b.action && a.kind === b.kind && a.skillId === b.skillId
    && fmt(a.xpPerHour, 0) === fmt(b.xpPerHour, 0) && Boolean(a.manual) === Boolean(b.manual)
    && a.supplies.length === b.supplies.length && a.supplies.every((name, i) => name === b.supplies[i]);
}

const CAPE_TIME_EPSILON = 1e-8;

/** Join adjacent repeats without hiding purchases, unlocks, waiting, or changes in setup or reason. */
function mergeCapeSteps(steps: CapeStep[], activeScale: number): CapeStep[] {
  const merged: CapeStep[] = [];
  for (const step of steps) {
    const prior = merged.at(-1);
    const priorElapsedHours = prior ? (prior.kind === "passive" ? prior.hours : prior.hours * activeScale) : 0;
    if (
      prior && sameCapeActivity(prior, step) && prior.reason === step.reason
      && step.kind !== "unlock" && step.kind !== "purchase" && prior.toLevel === step.fromLevel
      && Math.abs(step.startsAtHour - (prior.startsAtHour + priorElapsedHours)) < CAPE_TIME_EPSILON
    ) {
      merged[merged.length - 1] = { ...prior, toLevel: step.toLevel, hours: prior.hours + step.hours };
    } else {
      merged.push(step);
    }
  }
  return merged;
}

/** Ignore explanatory wording differences when two routes prescribe the same work. */
function sameCapeRoute(a: CapeRoute, b: CapeRoute, activeScale: number): boolean {
  if (
    a.blockedBy !== b.blockedBy || fmt(a.elapsedHours, 2) !== fmt(b.elapsedHours, 2)
    || fmt(a.trainingHours, 2) !== fmt(b.trainingHours, 2) || fmt(a.prepHours, 2) !== fmt(b.prepHours, 2)
  ) return false;
  const left = mergeCapeSteps(a.steps, activeScale);
  const right = mergeCapeSteps(b.steps, activeScale);
  return left.length === right.length && left.every((step, i) => {
    const other = right[i]!;
    return sameCapeActivity(step, other) && step.fromLevel === other.fromLevel && step.toLevel === other.toLevel
      && fmt(step.hours, 2) === fmt(other.hours, 2) && fmt(step.startsAtHour, 2) === fmt(other.startsAtHour, 2);
  });
}

/** Format the step's skill and stopping level, including any virtual levels. */
function capeStepTarget(step: CapeStep, names: DisplayNameMaps): string {
  const skill = step.skillId ? humanizeId(step.skillId, names.skills) : undefined;
  const levels = step.toLevel === undefined ? undefined
    : step.fromLevel === undefined || step.fromLevel === step.toLevel ? `Level ${step.toLevel}`
    : `Level ${step.fromLevel} → ${step.toLevel}`;
  return [skill, levels].filter(Boolean).join(" · ");
}

/** Label time as work or elapsed so passive steps are not added to play time. */
function capeStepDuration(step: CapeStep): string {
  if (step.kind === "purchase" && step.hours === 0) return "Instant";
  return `${fmt(step.hours, 2)} h ${step.kind === "passive" ? "elapsed" : "work"}`;
}

/** Render the ordered instructions, keeping elapsed starts visible for concurrent steps. */
function buildCapeStepTable(steps: CapeStep[], names: DisplayNameMaps, showXp: boolean): HTMLElement {
  return createTable(
    ["Step", "Activity", "Target", ...(showXp ? ["XP/h"] : []), "Supplies", "Time", "Why"],
    steps.map((step, i) => [
      String(i + 1),
      step.manual ? `${step.action} (manual)` : step.action,
      capeStepTarget(step, names) || "—",
      ...(showXp ? [fmt(step.xpPerHour, 0)] : []),
      step.supplies.join(", ") || "—",
      `At ${fmt(step.startsAtHour, 2)} h · ${capeStepDuration(step)}`,
      step.reason,
    ]),
    "No steps.",
    { numericCols: showXp ? [0, 3] : [0] }
  );
}

/** Show work separately from the elapsed finish predicted by the route. */
function capeWorkSummary(route: CapeRoute): string {
  return `${fmt(route.trainingHours, 2)} h training + ${fmt(route.prepHours, 2)} h preparation`;
}

/** Render a single optional skill route without claiming that blocked work will finish it. */
function buildCapeRouteDetails(
  title: string,
  route: CapeRoute,
  names: DisplayNameMaps,
  activeScale: number,
  showXp = true,
  note?: string,
): HTMLElement {
  return el("section", undefined,
    el("h5", undefined, title),
    route.blockedBy ? el("p", { className: "muted" }, `Stops here: ${route.blockedBy}`) : null,
    note ? el("p", { className: "muted" }, note) : null,
    route.steps.length > 0 ? el("p", undefined,
      `${capeWorkSummary(route)} · ${fmt(route.elapsedHours, 2)} h elapsed${route.blockedBy ? " before stopping" : ""}`
    ) : null,
    route.steps.length > 0 ? buildCapeStepTable(mergeCapeSteps(route.steps, activeScale), names, showXp) : null
  );
}

/** Whether passive work overlaps the next step's elapsed window (or starts at the same instant). */
function capeRunsAlongside(step: CapeStep, next: CapeStep, activeScale: number): boolean {
  if (step.kind !== "passive") return false;
  if (Math.abs(step.startsAtHour - next.startsAtHour) < CAPE_TIME_EPSILON) return true;
  if (step.hours <= 0 || next.hours <= 0) return false;
  const nextElapsedHours = next.kind === "passive" ? next.hours : next.hours * activeScale;
  return step.startsAtHour < next.startsAtHour + nextElapsedHours - CAPE_TIME_EPSILON
    && next.startsAtHour < step.startsAtHour + step.hours - CAPE_TIME_EPSILON;
}

/** Render the next action and any passive work that genuinely runs alongside it. */
function buildCapeActionCard(title: string, steps: CapeStep[], names: DisplayNameMaps): HTMLElement {
  return el("div", { className: "card rec-card" },
    el("span", { className: "label" }, title),
    ...steps.map((step) => el("div", undefined,
      el("div", { className: "value" }, step.action),
      el("p", undefined, step.reason),
      el("p", { className: "muted" },
        [capeStepTarget(step, names), capeStepDuration(step)].filter(Boolean).join(" · ")
      ),
      step.supplies.length > 0 ? el("p", { className: "muted" }, `Setup: ${step.supplies.join(", ")}`) : null,
      step.manual ? el("p", { className: "muted" }, "Manual play required — not idle-safe") : null,
    ))
  );
}

/** Use the ordered Max route itself to choose the recommendation, not a second ranking. */
function buildMaxSkillcapeRoadmap(
  max: SkillcapeAdvice["max"],
  names: DisplayNameMaps,
  activeScale: number,
  searchBudgetMs: number | undefined
): HTMLElement {
  const section = el("section", undefined, el("h3", undefined, "Max Skillcape roadmap"));
  if (max.owned) {
    section.append(el("p", undefined, "Max Skillcape owned."));
    return section;
  }

  const { route, searchStopped } = max;
  const budget = searchBudgetMs === undefined
    ? "the selected budget"
    : `the selected budget (${fmt(searchBudgetMs / 1000, 0)} seconds)`;
  if (searchStopped === "safe") {
    section.append(el("p", undefined,
      `Max Skillcape search stopped at ${budget}. No verified finish.`
    ));
  }
  const steps = mergeCapeSteps(route.steps, activeScale);
  const first = steps[0];
  if (first?.kind === "passive") {
    const activeIndex = steps.findIndex((step) => step.kind !== "passive");
    const active = steps[activeIndex];
    if (active && Math.abs(active.startsAtHour - first.startsAtHour) < CAPE_TIME_EPSILON) {
      // Put the first active instruction first only within the initial elapsed-time tie.
      steps.splice(activeIndex, 1);
      steps.unshift(active);
    }
  }
  const next = steps[0];
  if (next) {
    const alongside = steps.filter((step, index) => index > 0 && capeRunsAlongside(step, next, activeScale));
    section.append(el("div", { className: "rec-grid" },
      buildCapeActionCard("What next", [next], names),
      alongside.length > 0 ? buildCapeActionCard("Run alongside", alongside, names) : null
    ));
  }
  if (searchStopped !== "safe") {
    const summary = route.blockedBy
      ? `Blocked: ${route.blockedBy}`
      : `${fmt(route.elapsedHours, 2)} h elapsed to purchase (modeled) · ${capeWorkSummary(route)}`;
    section.append(el("p", undefined, summary));
  }
  section.append(el("p", { className: "muted" }, `Purchase price: ${fmt(max.purchaseGp, 0)} GP`));
  if (steps.length > 0) section.append(buildCapeStepTable(steps, names, false));
  else if (!searchStopped && !route.blockedBy) {
    section.append(el("p", { className: "muted" }, "No Max Skillcape route steps are available."));
  }
  if (searchStopped === "manual") {
    section.append(el("p", { className: "muted" },
      `The manual comparison did not finish within ${budget}.`
    ));
  } else if (!searchStopped && max.manual) {
    section.append(buildCapeRouteDetails("Manual play required — not idle-safe", max.manual, names, activeScale, false));
  }
  return section;
}

/** Summarize the route in the closed skill disclosure: the current-supplies time until the deep search ran. */
function capeTargetStatus(target: CapeTarget, deepState: SkillcapeSkillAdvice["deepSearch"]): string {
  if (target.reached) return "Reached";
  if (deepState === "complete") {
    const primary = target.fastest ?? target.currentStock ?? target.manual;
    if (!primary) return "Unavailable";
    return primary.blockedBy ? "Blocked" : `${fmt(primary.elapsedHours, 2)} h elapsed`;
  }
  if (!target.currentStock) return target.fastest?.blockedBy ? "Blocked" : "Supplies route not searched";
  const { elapsedHours, blockedBy } = target.currentStock;
  return blockedBy
    ? `${fmt(elapsedHours, 2)} h on current supplies, then restock`
    : `${fmt(elapsedHours, 2)} h on current supplies`;
}

/** Display current supplies; the full routes join them once the skill's deep search ran, omitting repeats. */
function buildCapeTarget(
  target: CapeTarget,
  deepState: SkillcapeSkillAdvice["deepSearch"],
  names: DisplayNameMaps,
  activeScale: number
): HTMLElement {
  const { reached, currentStock, fastest, highestXp, manual } = target;
  const searched = deepState !== undefined;
  const sameStock = currentStock && fastest && sameCapeRoute(currentStock, fastest, activeScale);
  const repeatedXp = highestXp && [fastest, currentStock].some((route) => route && sameCapeRoute(highestXp, route, activeScale));
  return el("section", undefined,
    el("h4", undefined, target.level === 99 ? "Level 99 Skillcape" : "120 projection · base-game methods only"),
    reached ? el("p", undefined, "Reached.") : null,
    !reached && currentStock && !(searched && sameStock) ? buildCapeRouteDetails("With your current supplies", currentStock, names, activeScale) : null,
    !reached && fastest ? buildCapeRouteDetails(
      "Fastest modeled route", fastest, names, activeScale, true,
      sameStock && !fastest.blockedBy ? "Your current supplies suffice for this route." : undefined
    ) : null,
    deepState === "complete" && !reached && !fastest ? el("p", { className: "muted" }, "No idle-safe route is available.") : null,
    searched && !reached && highestXp && !repeatedXp ? buildCapeRouteDetails("Highest training XP/h", highestXp, names, activeScale) : null,
    searched && !reached && manual ? buildCapeRouteDetails("Manual play required — not idle-safe", manual, names, activeScale) : null
  );
}

/** One search control per skill: a deep search covers every level, so its button does too. */
function buildDeepSearchControl(skill: SkillcapeSkillAdvice, data: DashboardRenderData): HTMLElement | null {
  const actions = data.skillcapeActions;
  if (!actions || skill.locked || skill.reached || skill.deepSearch === "complete") return null;
  if (skill.targets.length > 0 && skill.targets.every((target) => target.reached)) return null;
  const button = (label: string, attribute: "data-deep-search" | "data-deep-resume", onPress: () => void) => {
    const node = el("button", { type: "button", className: "btn-secondary", [attribute]: "", disabled: actions.busy }, label);
    node.addEventListener("click", onPress);
    return node;
  };
  if (skill.deepSearch === "paused") {
    return el("div", { className: "deep-search" },
      el("p", { className: "muted" }, actions.pausedBy === "cancel" ? "Search paused." : "Search paused at the time limit."),
      button("Keep searching", "data-deep-resume", () => actions.resume())
    );
  }
  const perPress = data.searchBudgetMs === undefined
    ? ""
    : ` Runs up to ${fmt(data.searchBudgetMs / 1000, 0)} seconds per press.`;
  return el("div", { className: "deep-search" },
    skill.summaryStopped
      ? el("p", { className: "muted" }, "Search budget reached before this skill's supplies route was searched.")
      : null,
    el("p", { className: "muted" }, `Searches the fastest, highest-XP and manual routes for this skill.${perPress}`),
    button("Calculate grinding time", "data-deep-search", () => actions.search(skill.skillId))
  );
}

/** Identify a disclosure by section and skill ID, not the repeated display name. */
function skillDisclosureAttrs(section: "skillcape" | "mastery", skillId: string, open?: Set<string>) {
  const key = `${section}:${skillId}`;
  return { className: "skill-details", "data-skill-disclosure": key, open: open?.has(key) };
}

/** Keep individual targets separate from the shared Max Skillcape ledger. */
function buildSkillcapeBreakdowns(
  advice: SkillcapeAdvice,
  names: DisplayNameMaps,
  activeScale: number,
  data: DashboardRenderData
): HTMLElement {
  return el("section", undefined,
    el("h3", undefined, "Per-skill Skillcape breakdowns"),
    el("p", { className: "muted" },
      "Level 120 is a virtual XP projection using base-game methods only, not access to a cape. Elapsed time includes waiting; passive work can run alongside active training."
    ),
    ...advice.skills.map((skill) => el("details", skillDisclosureAttrs("skillcape", skill.skillId, data.openSkillDisclosures),
      el("summary", undefined,
        el("strong", undefined, skill.skillName),
        skill.targets.length > 0
          ? ` — ${skill.targets.map((target) => `${target.level}: ${capeTargetStatus(target, skill.deepSearch)}`).join(" · ")}`
          : skill.reached ? " — Reached" : " — supplies route not searched"
      ),
      ...skill.targets.map((target) => buildCapeTarget(target, skill.deepSearch, names, activeScale)),
      skill.reached && skill.targets.length === 0 ? el("p", undefined, "Reached.") : null,
      buildDeepSearchControl(skill, data)
    ))
  );
}

/** Renders Skillcape advice before the existing filterable mastery overview and breakdowns. */
function buildSkillsTab(data: DashboardRenderData): HTMLElement {
  const { plan, names } = data;
  const wrap = el("div", { className: "tab-content" });
  if (plan.advicePending) {
    wrap.append(
      el("h3", undefined, "Max Skillcape roadmap"),
      el("div", { className: "rec-grid" },
        el("div", { className: "card rec-card" },
          el("p", { className: "muted", role: "status" }, "Calculating current-save recommendations…")
        )
      )
    );
  } else if (plan.skillcapes) {
    const activeScale = 24 / Math.max(1, Math.min(24, data.dailyUptimeHours));
    wrap.append(
      buildMaxSkillcapeRoadmap(plan.skillcapes.max, names, activeScale, data.searchBudgetMs),
      buildSkillcapeBreakdowns(plan.skillcapes, names, activeScale, data)
    );
  }

  wrap.append(el("h3", undefined, "Mastery overview"));
  if (plan.skillMasteryPlans.length === 0) {
    wrap.appendChild(el("p", { className: "muted" }, "No remaining mastery work."));
    return wrap;
  }

  const summaryRows = plan.skillMasteryPlans.map((skill) => {
    const notes = [
      skill.supplyWarning ? `Supply: ${skill.supplyWarning}` : "",
      skill.herbloreWarning ? `Herblore: ${skill.herbloreWarning}` : "",
      skill.whyNote ?? "",
    ]
      .filter(Boolean)
      .join(" ");
    return {
      cells: [
        skill.skillName,
        fmt(skill.totalActiveHours, 1),
        fmt(skill.totalGatherHours, 1),
        fmt(skill.totalWallHours, 1),
        fmt(skill.remainingActionsCount, 0),
        `${fmt(skill.currentPoolPct, 1)}% -> ${fmt(skill.targetPoolPct, 1)}%`,
        skill.nextActionSummary,
        notes,
      ],
    };
  });

  wrap.appendChild(
    createFilterableTable({
      headers: ["Skill", "Active h", "Gather h", "Wall h", "Actions", "Pool %", "Next action", "Notes"],
      rows: summaryRows,
      placeholder: "Filter skills or next actions…",
      numericCols: [1, 2, 3, 4],
    })
  );

  wrap.appendChild(el("h3", undefined, "Per-skill mastery breakdowns"));
  for (const skill of plan.skillMasteryPlans) {
    const stepRows = skill.steps.map((step) => [
      step.actionName,
      `${fmt(step.fromLevel, 0)} -> ${fmt(step.toLevel, 0)}`,
      fmt(step.activeHours, 2),
      fmt(step.gatherHours, 2),
      fmt(step.actionsCount, 0),
      step.usesBankedInputs ? "Yes" : "No",
      step.reason,
    ]);
    const poolRows = skill.poolTargets.map((target) => [
      target.actionName,
      `${fmt(target.fromLevel, 0)} -> ${fmt(target.toLevel, 0)}`,
      fmt(target.poolXpSpent, 0),
      target.reason,
    ]);
    const details = el(
      "details",
      skillDisclosureAttrs("mastery", skill.skillId, data.openSkillDisclosures),
      el(
        "summary",
        undefined,
        el("strong", undefined, skill.skillName),
        ` — ${skill.poolSummary}`
      ),
      createTable(
        ["Action", "Levels", "Active h", "Gather h", "Actions", "Banked", "Reason"],
        stepRows,
        "None.",
        { numericCols: [2, 3, 4] }
      ),
      skill.poolTargets.length > 0
        ? createTable(["Pool target", "Levels", "Pool XP", "Reason"], poolRows, "None.", {
            numericCols: [2],
          })
        : null
    );
    wrap.appendChild(details);
  }
  return wrap;
}

function buildCombatTab(data: DashboardRenderData): HTMLElement {
  const { plan, names } = data;
  const wrap = el("div", { className: "tab-content" });
  const summary = plan.combatSummary;

  const renderLoadouts = (entries: NonNullable<typeof summary>["ownedLoadouts"]) =>
    createTable(
      ["Style", "Mode", "Weapon", "Slots", "Max hit", "Accuracy", "DR %", "Speed ms", "Upkeep h"],
      entries.map((e) => [
        e.style,
        e.mode,
        e.weaponName,
        fmt(e.slotCount, 0),
        fmt(e.maxHit, 1),
        fmt(e.accuracyRating, 0),
        fmt(e.damageReductionPct, 1),
        fmt(e.attackSpeedMs, 0),
        fmt(e.upkeepHours, 2),
      ]),
      "None.",
      { numericCols: [3, 4, 5, 6, 7, 8] }
    );

  if (summary) {
    wrap.append(
      el(
        "div",
        { className: "grid" },
        createCard("Combat skill hours", `${fmt(summary.combatSkillsHours, 1)} h`),
        createCard("Slayer coins / h", fmt(summary.slayerCoinsPerHour, 0)),
        createCard("Upkeep hours", `${fmt(summary.upkeepHours, 1)} h`)
      ),
      el("h3", undefined, "Owned loadouts"),
      renderLoadouts(summary.ownedLoadouts),
      el("h3", undefined, "Milestone loadouts"),
      renderLoadouts(summary.milestoneLoadouts)
    );
  }

  const xp = plan.combatXpDetail;
  const xpRows = xp
    ? Object.entries(xp.bySkillHours).map(([skillId, hours]) => [
        humanizeId(skillId, names.skills),
        fmt(hours, 2),
        fmt(xp.remainingXpBySkill[skillId], 0),
      ])
    : [];
  wrap.append(
    el("h3", undefined, "Combat XP by skill"),
    createTable(["Skill", "Hours", "Remaining XP"], xpRows, "None.", { numericCols: [1, 2] })
  );

  const segRows = (xp?.xpSegments ?? []).map((seg) => [
    seg.label,
    fmt(seg.hours, 2),
    seg.concurrent ? "concurrent" : "solo",
    fmt(seg.attackXp, 0),
    fmt(seg.strengthXp, 0),
    fmt(seg.defenceXp, 0),
    fmt(seg.rangedXp, 0),
    fmt(seg.magicXp, 0),
    fmt(seg.prayerXp, 0),
    fmt(seg.hitpointsXp, 0),
    fmt(seg.slayerXp, 0),
  ]);
  wrap.append(
    el("h3", undefined, "Combat XP segments"),
    createTable(
      [
        "Segment",
        "Hours",
        "Kind",
        "Attack",
        "Strength",
        "Defence",
        "Ranged",
        "Magic",
        "Prayer",
        "Hitpoints",
        "Slayer",
      ],
      segRows,
      "None.",
      { numericCols: [1, 3, 4, 5, 6, 7, 8, 9, 10] }
    )
  );

  const grind = plan.grindCreditDetail;
  wrap.appendChild(el("h3", undefined, "Grind credit"));
  if (grind) {
    const totalXp = Object.values(grind.grindCredit.earnedXp).reduce((a, b) => a + b, 0);
    wrap.append(
      el(
        "div",
        { className: "grid" },
        createCard("Grind XP total", fmt(totalXp, 0)),
        createCard("Food HP used", fmt(grind.grindCredit.foodHpUsed, 0)),
        createCard("Prayer points used", fmt(grind.grindCredit.prayerPointsUsed, 0)),
        createCard("Runes used", fmt(grind.grindCredit.runesUsed, 0))
      ),
      createTable(
        ["Skill", "Credited XP"],
        (Object.entries(grind.grindCredit.earnedXp) as Array<[string, number]>).map(([k, v]) => [
          humanizeId(k, names.skills),
          fmt(v, 0),
        ]),
        "None.",
        { numericCols: [1] }
      ),
      createTable(
        ["Dungeon", "Clears credited"],
        Object.entries(grind.dungeonClearsCredited).map(([k, v]) => [
          humanizeId(k, names.dungeons),
          fmt(v, 0),
        ]),
        "None.",
        { numericCols: [1] }
      ),
      createTable(
        ["Slayer area", "Kills credited"],
        Object.entries(grind.slayerAreaKillsCredited).map(([k, v]) => [
          humanizeId(k, names.slayerAreas),
          fmt(v, 0),
        ]),
        "None.",
        { numericCols: [1] }
      )
    );
  } else {
    wrap.appendChild(el("p", { className: "muted" }, "No combat grind credit recorded."));
  }

  return wrap;
}

function buildMonstersTab(data: DashboardRenderData): HTMLElement {
  const { plan } = data;
  const rows = (plan.monsterRows ?? []).map((row) => ({
    cells: [row.monsterName, fmt(row.killsNeeded, 0), row.bestStyle, row.reason ?? ""],
  }));
  return el(
    "div",
    { className: "tab-content" },
    createFilterableTable({
      headers: ["Monster", "Kills needed", "Best style", "Reason"],
      rows,
      placeholder: "Filter monsters or combat styles…",
      emptyMessage: "All base-game monsters discovered.",
      numericCols: [1],
    })
  );
}

/** Shows the modeled time for a current-save pet method, not its credited completion time. */
function buildPetFarmCard(
  label: string,
  pick?: PetFarmPick,
  emptyText?: string,
  searchStopped?: true
): HTMLElement {
  return el(
    "div",
    { className: "card rec-card" },
    el("span", { className: "label" }, label),
    el("div", { className: "value" }, pick?.petName ?? (
      searchStopped ? "No farm found before the search budget." : "No modeled pet farm available"
    )),
    pick ? el("p", undefined, pick.method) : null,
    pick
      ? el("p", undefined, `~${fmt(pick.expectedHours, 2)} h expected elapsed hours (modeled, not a guarantee).`)
      : !searchStopped && emptyText ? el("p", undefined, emptyText) : null,
    ...(pick?.setup ?? []).map((step) => el("p", { className: "muted" }, `Setup: ${step}`))
  );
}

/** Separates farms available now from the remaining pet contributions in the Cape plan. */
function buildPetsTab({ plan, petsTableState }: DashboardRenderData): HTMLElement {
  const progress = plan.categories.find((category) => category.key === "pets");
  if (progress && progress.maximum > 0 && progress.current >= progress.maximum) {
    return el("div", { className: "tab-content" }, el("p", undefined, "All base-game pets unlocked."));
  }

  const { petFarms } = plan;
  const advice = el(
    "div",
    { className: "rec-grid" },
    ...(plan.advicePending
      ? [
          el(
            "div",
            { className: "card rec-card" },
            el("p", { className: "muted", role: "status" }, "Calculating current-save recommendations…")
          ),
        ]
      : [
          buildPetFarmCard(
            petFarms?.searchStopped ? "Quickest active pet farm found so far" : "Quickest active pet farm now",
            petFarms?.active,
            "No remaining pet has an idle-safe active farm modeled for this save.",
            petFarms?.searchStopped
          ),
          buildPetFarmCard(
            petFarms?.searchStopped ? "Quickest passive pet farm found so far" : "Quickest passive pet now",
            petFarms?.passive,
            "No remaining pet has a passive farm modeled for this save.",
            petFarms?.searchStopped
          ),
          petFarms?.manual
            ? buildPetFarmCard("Manual play required — not idle-safe", petFarms.manual)
            : null,
        ])
  );
  const rows = (plan.petRows ?? []).map((row) => {
    const passiveOnly =
      row.wallHours !== undefined && row.expectedHours === 0 && row.p50Hours === 0 && row.p90Hours === 0;
    const times = [
      passiveOnly ? undefined : row.expectedHours,
      passiveOnly ? undefined : row.p50Hours,
      passiveOnly ? undefined : row.p90Hours,
      row.wallHours,
    ].map((hours) => (Number.isFinite(hours) ? hours : undefined));
    return {
      cells: [row.petName, row.sourceKind, ...times.map((hours) => fmt(hours, 2))],
      sortValues: [row.petName, row.sourceKind, ...times],
    };
  });
  return el(
    "div",
    { className: "tab-content" },
    advice,
    el("h3", undefined, "Remaining pet time in the completion plan"),
    el(
      "p",
      { className: "muted" },
      "The completion plan credits rolls from scheduled training and item grinds before estimating remaining pet time. Expected, P50 and P90 are active hours; concurrent time is shown separately as wall hours."
    ),
    createFilterableTable({
      headers: ["Pet", "Source", "Expected active h", "P50 active h", "P90 active h", "Wall h"],
      rows,
      placeholder: "Filter pets or sources…",
      emptyMessage: "No remaining pet time is listed in this completion plan.",
      numericCols: [2, 3, 4, 5],
      sortable: true,
      state: petsTableState,
    })
  );
}

const GP_NOT_FOUND_BEFORE_BUDGET = "Not found before the search budget";

/** Formats a current-save income pick or the lane's empty state. */
function buildGpMethodCard(
  label: string,
  method?: Pick<GpPick, "name" | "gpPerHour" | "setup">,
  emptyText = "None of the modeled methods is reachable at your current levels.",
  searchStopped = false
): HTMLElement {
  return el(
    "div",
    { className: "card rec-card" },
    el("span", { className: "label" }, label),
    el("div", { className: "value" }, method?.name ?? (
      searchStopped ? GP_NOT_FOUND_BEFORE_BUDGET : "No modeled method available"
    )),
    method
      ? el("p", undefined, `~${fmt(method.gpPerHour, 0)} GP/h at your current levels (modeled).`)
      : !searchStopped ? el("p", undefined, emptyText) : null,
    ...(method?.setup ?? []).map((step) => el("p", { className: "muted" }, `Setup: ${step}`))
  );
}

/** Keeps recurring income, manual alternatives, and Town Hall investment advice distinct. */
function buildGpAdvice(plan: CompletionEstimatePlan): HTMLElement {
  const { advicePending, gpComparison, economySummary: eco } = plan;
  const row = el("div", { className: "rec-grid" });
  if (advicePending) {
    row.appendChild(
      el(
        "div",
        { className: "card rec-card" },
        el("p", { className: "muted", role: "status" }, "Calculating current-save recommendations…")
      )
    );
  } else {
    // A cut comparison ranks only the methods it reached, so its cards promise nothing more.
    const searchStopped = Boolean(gpComparison?.searchStopped);
    row.appendChild(
      buildGpMethodCard(
        searchStopped ? "Best GP method found so far" : "Best GP method now",
        gpComparison ? gpComparison.active : eco?.currentGpMethod,
        undefined,
        searchStopped
      )
    );
    if (gpComparison) {
      row.appendChild(
        buildGpMethodCard(
          searchStopped ? "Best passive GP method found so far" : "Best passive GP method now",
          gpComparison.passive,
          "No profitable passive method is modeled at your current levels.",
          searchStopped
        )
      );
      if (gpComparison.manual) {
        row.appendChild(
          buildGpMethodCard(
            searchStopped ? "Best manual GP method found so far — not idle-safe" : "Manual play required — not idle-safe",
            gpComparison.manual
          )
        );
      }
    }
  }

  if (!eco?.townHallAdvice) return row;
  const advice = eco.townHallAdvice;
  const next = `Town Hall ${advice.builtHalls + 1} of ${advice.maxHalls}`;
  const [value, text] = {
    build: [`Build ${next}`, "Expected to repay its cost before you finish the Cape."],
    save: ["Save your GP", `${next} is not expected to repay its cost before you finish the Cape.`],
    covered: ["No Town Hall needed", "Your projected income already covers the remaining Cape costs."],
    locked: ["Unlock Town Halls", "Requires Township level 80 and 40,000 population."],
    complete: ["All Town Halls built", `${advice.maxHalls} of ${advice.maxHalls} built.`],
    unknown: ["Not enough Township data", "The save does not provide enough data to estimate Town Hall income."],
  }[advice.status] as [string, string];
  const hallCard = el(
    "div",
    { className: "card rec-card" },
    el("span", { className: "label" }, "Next passive GP step"),
    el("div", { className: "value" }, value),
    el("p", undefined, text)
  );
  const { gpPerHourPerHall, paybackHours } = advice;
  if (gpPerHourPerHall !== undefined && paybackHours !== undefined) {
    hallCard.appendChild(
      el(
        "p",
        { className: "muted" },
        `+${fmt(gpPerHourPerHall, 0)} GP/h · ${fmt(advice.hallCostGp, 0)} GP · pays back in ~${fmt(paybackHours, 0)} h · ~${fmt(advice.earningHours, 0)} h of earning time assumed`
      )
    );
  }
  if (advice.status === "build") {
    const gpShort = advice.hallCostGp - eco.currentGp;
    if (gpShort > 0) {
      hallCard.appendChild(el("p", { className: "muted" }, `You need ${fmt(gpShort, 0)} more GP first.`));
    }
    hallCard.appendChild(
      el(
        "p",
        { className: "muted" },
        "Also costs Township resources: 100,000 each of Wood, Stone and Bar, 50,000 each of Herbs and Potions, before cost reductions."
      )
    );
  }
  row.appendChild(hallCard);
  return row;
}

/** Compares picks by their visible method and setup, not their object identity. */
function sameGpMethod(best: GpPick | undefined, direct: GpPick | undefined): boolean {
  if (!best || !direct) return false;
  if (
    best.name !== direct.name ||
    best.gpPerHour !== direct.gpPerHour ||
    best.setup.length !== direct.setup.length
  ) {
    return false;
  }
  const directSetup = direct.setup;
  return best.setup.every((step, index) => step === directSetup[index]);
}

/** Displays the core's picks in lane-specific order without choosing a new winner. */
function buildGpComparison(comparison: GpComparison): HTMLElement {
  const { searchStopped } = comparison;
  const section = el(
    "section",
    { "aria-label": "GP by skill now", className: "gp-skill-comparison" },
    el("h3", undefined, "GP by skill now"),
    el(
      "p",
      { className: "muted" },
      "Net rates include replacing recurring supplies. When suppliers depend on each other, only independently replenishable paths are used. Each skill that leads or supplies a method shows its full rate; repeated rates are not additive."
    ),
    searchStopped
      ? el("p", { className: "muted" },
        `Searched ${fmt(searchStopped.evaluatedMethods, 0)} of ${fmt(searchStopped.totalMethods, 0)} methods before the budget ran out; rates are the best found so far.`
      )
      : null
  );

  for (const lane of ["active", "passive"] as const) {
    const rows = comparison.rows
      .filter((row) => row.lane === lane)
      .sort((a, b) => {
        const aRate = a.best?.gpPerHour;
        const bRate = b.best?.gpPerHour;
        if (aRate === undefined && bRate !== undefined) return 1;
        if (aRate !== undefined && bRate === undefined) return -1;
        if (aRate !== undefined && bRate !== undefined && bRate !== aRate) return bRate - aRate;
        return a.skillName.localeCompare(b.skillName);
      })
      .map(({ skillId, skillName, best, direct, manual, reason }) => {
        const same = sameGpMethod(best, direct);
        const contribution = best?.leadSkillIds.includes(skillId) ? "Leads this method" : "Supplies support";
        let method = best ? `${best.name} (${contribution})` : (reason ?? "No profitable method");
        if (searchStopped && !best && method === "No profitable method") method = GP_NOT_FOUND_BEFORE_BUDGET;
        if (manual) {
          const manualSummary = [
            `${manual.name} (~${fmt(manual.gpPerHour, 0)} GP/h)`,
            ...(manual.setup.length > 0 ? [`Setup: ${manual.setup.join("; ")}`] : []),
          ].join("; ");
          method = best
            ? `${method}\nManual play required — not idle-safe: ${manualSummary}`
            : `Manual only — not idle-safe: ${manualSummary}`;
        }
        return {
          cells: [
            skillName,
            method,
            fmt(best?.gpPerHour, 0),
            same ? "Same" : (direct?.name ?? (
              searchStopped ? GP_NOT_FOUND_BEFORE_BUDGET : "No profitable direct method"
            )),
            fmt(same ? undefined : direct?.gpPerHour, 0),
          ],
        };
      });
    if (rows.length === 0) continue;
    const label = lane === "active" ? "Active methods" : "Passive methods";
    section.appendChild(
      el(
        "section",
        { "aria-label": label },
        el("h4", undefined, label),
        createFilterableTable({
          headers: ["Skill", "Best method including support", "Net GP/h", "Best led by this skill", "Net GP/h"],
          rows,
          placeholder: `Search ${lane} GP skills or methods…`,
          numericCols: [2, 4],
        })
      )
    );
  }

  return section;
}

function buildItemsTab(data: DashboardRenderData): HTMLElement {
  const { plan, names } = data;
  const wrap = el("div", { className: "tab-content" });
  const eco = plan.economySummary;
  if (plan.advicePending || plan.gpComparison || eco) wrap.appendChild(buildGpAdvice(plan));
  if (!plan.advicePending && plan.gpComparison) wrap.appendChild(buildGpComparison(plan.gpComparison));
  if (eco) {
    wrap.appendChild(
      el(
        "div",
        { className: "grid" },
        createCard("Current GP", fmt(eco.currentGp, 0)),
        createCard("GP needed", fmt(eco.totalGpNeeded, 0)),
        createCard("GP deficit", fmt(eco.gpDeficit, 0)),
        createCard("Projected best GP method", eco.bestGpMethodName),
        createCard("Projected active GP / h", fmt(eco.activeGpPerHour, 0)),
        createCard("Projected Township GP / h", fmt(eco.passiveGpPerHour, 0)),
        createCard("GP grind hours", `${fmt(eco.gpGrindHours, 1)} h`),
        createCard(
          "Slayer coins",
          `${fmt(eco.currentSlayerCoins, 0)} / ${fmt(eco.slayerCoinsNeeded, 0)}`
        ),
        createCard("SC grind hours", `${fmt(eco.scGrindHours, 1)} h`)
      )
    );
  }

  const rows = [...(plan.itemDemandRows ?? [])]
    .sort((a, b) => b.hours - a.hours)
    .map((row) => ({
      cells: [
        row.itemName,
        formatItemSource(row.source, names),
        fmt(row.hours, 2),
        row.notes ?? "",
      ],
    }));

  wrap.appendChild(
    createFilterableTable({
      headers: ["Item", "Source", "Hours", "Notes"],
      rows,
      placeholder: "Search missing items or sources…",
      emptyMessage: "All base-game items discovered.",
      numericCols: [2],
    })
  );
  return wrap;
}

function buildRoadmapTab(data: DashboardRenderData): HTMLElement {
  const { plan } = data;
  const wrap = el("div", { className: "tab-content" });

  if (plan.unlocksPending) {
    wrap.appendChild(
      el(
        "p",
        { className: "muted" },
        "Unlock recommendations are still being simulated in the background worker…"
      )
    );
  }

  const renderRecCard = (
    title: string,
    rec: NonNullable<CompletionEstimatePlan["bestLongTermUnlock"]>
  ): HTMLElement => {
    const prereq = rec.prerequisites.length > 0 ? rec.prerequisites.join(", ") : "None";
    const card = el(
      "div",
      { className: "card rec-card" },
      el("span", { className: "label" }, title),
      el("div", { className: "value" }, rec.name),
      el("p", undefined, rec.rationale),
      el(
        "p",
        { className: "muted" },
        `Acquisition: ${fmt(rec.acquisitionHours, 2)} h · Early penalty: ${fmt(rec.earlyPenaltyHours, 2)} h · Net saved: ${fmt(rec.netTimeSavedHours, 2)} h`
      ),
      el("p", { className: "muted" }, `Prerequisites: ${prereq}`)
    );
    if (rec.actionPlan && rec.actionPlan.length > 0) {
      card.appendChild(
        el(
          "ol",
          undefined,
          ...rec.actionPlan.map((step) => el("li", undefined, step))
        )
      );
    }
    return card;
  };

  const recRow = el("div", { className: "rec-grid" });
  if (plan.bestLongTermUnlock) {
    recRow.appendChild(renderRecCard("Best long-term unlock", plan.bestLongTermUnlock));
  }
  if (plan.bestRoiUnlock) {
    recRow.appendChild(renderRecCard("Best ROI unlock", plan.bestRoiUnlock));
  }
  if (recRow.childNodes.length > 0) wrap.appendChild(recRow);

  const roadmapRows = (plan.unlockRoadmap ?? []).map((step) => [
    fmt(step.step, 0),
    step.name,
    step.category,
    fmt(step.acquisitionHours, 2),
    fmt(step.netTimeSavedHours, 2),
    fmt(step.cumulativeSavedHours, 2),
    fmt(step.projectedTotalHours, 1),
    step.rationale,
  ]);
  wrap.append(
    el("h3", undefined, "Unlock roadmap"),
    createTable(
      ["Step", "Unlock", "Category", "Acquire h", "Net saved h", "Cumulative h", "Projected h", "Rationale"],
      roadmapRows,
      plan.unlocksPending ? "Calculating roadmap…" : "No beneficial unlocks remaining.",
      { numericCols: [0, 3, 4, 5, 6] }
    )
  );

  if (plan.runnerUpUnlocks.length > 0) {
    wrap.append(
      el("h3", undefined, "Runner-ups"),
      createTable(
        ["Unlock", "Category", "Acquisition h", "Net saved h", "ROI"],
        plan.runnerUpUnlocks.map((rec) => [
          rec.name,
          rec.category,
          fmt(rec.acquisitionHours, 2),
          fmt(rec.netTimeSavedHours, 2),
          fmt(rec.roiHoursPerHour, 2),
        ]),
        "None.",
        { numericCols: [2, 3, 4] }
      )
    );
  }

  if (plan.assumptionsNote) {
    wrap.appendChild(el("p", { className: "muted" }, plan.assumptionsNote));
  }
  return wrap;
}

function buildBankTab(advice: BankSlotRecommendation): HTMLElement {
  const wrap = el("div", { className: "tab-content" });
  const cur = advice.current;

  const cards = el(
    "div",
    { className: "grid" },
    createCard(
      "Slots used / max",
      `${cur.usedSlots} / ${cur.estimatedMaxSlots}`,
      `${cur.estimatedPercentFull.toFixed(1)}% full`
    ),
    createCard("Free slots", fmt(cur.estimatedFreeSlots, 0)),
    createCard(
      "GP shop slots",
      cur.isHardcore ? `${cur.shopSlotsPurchased} / ${cur.hardcoreShopCap ?? 88}` : fmt(cur.shopSlotsPurchased, 0),
      cur.atHardcoreShopCap ? "Hardcore cap reached" : "Shop open"
    ),
    createCard("Tokens claimed", fmt(cur.tokensClaimed, 0), `${cur.tokensFound} found total`),
    createCard(
      "Modifier / AP slots",
      `+${cur.modifierBankSlots + cur.abyssalShopSlotsPurchased}`,
      `Pillars & Astrology: +${cur.modifierBankSlots} · ItA AP shop: +${cur.abyssalShopSlotsPurchased}`
    )
  );
  wrap.appendChild(cards);

  wrap.appendChild(
    el(
      "div",
      { className: "banner banner-info" },
      el("strong", undefined, `Recommended next path: ${advice.recommended.label}`),
      el("div", undefined, advice.recommended.reason)
    )
  );

  const shopNotes: string[] = [];
  if (advice.nextShopSlot.available) {
    const timeText =
      advice.nextShopSlot.hoursEstimate === 0
        ? "affordable now"
        : advice.nextShopSlot.hoursEstimate !== undefined
          ? `~${advice.nextShopSlot.hoursEstimate.toFixed(1)}h GP`
          : "GP rate unavailable";
    shopNotes.push(
      `Base GP Shop slot available: ${advice.nextShopSlot.costGp.toLocaleString()} GP (${timeText}).`
    );
  } else {
    shopNotes.push("Base GP Shop slot unavailable: Hardcore 88/88 cap reached.");
  }
  if (advice.nextAbyssalShopSlot) {
    if (advice.nextAbyssalShopSlot.available) {
      shopNotes.push(
        `Into the Abyss AP Shop slot available: ${advice.nextAbyssalShopSlot.costAp.toLocaleString()} AP each.`
      );
    } else {
      shopNotes.push("Into the Abyss AP Shop slot unavailable: Hardcore 88/88 AP cap reached.");
    }
  }
  wrap.appendChild(el("p", { className: "muted" }, shopNotes.join(" ")));

  const rows = advice.tokenSources.map((source) => ({
    cells: [
      source.label,
      BANK_KIND_LABELS[source.kind],
      `+${source.slotsGranted}`,
      source.progressLabel ?? "",
      source.claimableNow
        ? "Claimable now (0h)"
        : Number.isFinite(source.hoursEstimate)
          ? `${source.hoursEstimate.toFixed(1)} h`
          : "—",
      source.note ?? "",
    ],
  }));

  wrap.appendChild(
    createFilterableTable({
      headers: ["Source", "Category", "Slots", "Progress / Requirements", "Est. time", "Notes"],
      rows,
      placeholder: "Filter bank-slot sources (shop, pillar, museum, township, astrology)…",
      emptyMessage: "No remaining bank-slot sources.",
      numericCols: [2],
    })
  );

  if (advice.completedSources.length > 0) {
    const completedDetails = el(
      "details",
      { className: "skill-details" },
      el(
        "summary",
        undefined,
        `Already claimed / built / completed (${advice.completedSources.length})`
      ),
      createTable(
        ["Source", "Category", "Slots", "Status"],
        advice.completedSources.map((s) => [
          s.label,
          BANK_KIND_LABELS[s.kind],
          `+${s.slotsGranted}`,
          s.progressLabel ?? "Completed",
        ]),
        "None.",
        { numericCols: [2] }
      )
    );
    wrap.appendChild(completedDetails);
  }

  return wrap;
}

export interface RenderedDashboard {
  element: HTMLElement;
  activeTab: () => TabKey;
  selectTab: (tab: TabKey) => void;
  dispose: () => void;
}

export function renderDashboard(
  data: DashboardRenderData,
  initialTab: TabKey = "roadmap",
  onSelectTab?: (tab: TabKey) => void
): RenderedDashboard {
  const root = el("div", { className: "dashboard" });
  root.appendChild(buildSummaryPanel(data));

  const tabSpecs: Array<{ key: TabKey; label: string; count: number; build: () => HTMLElement }> = [
    {
      key: "roadmap",
      label: "Unlock Roadmap",
      count: data.plan.unlockRoadmap?.length ?? 0,
      build: () => buildRoadmapTab(data),
    },
    {
      key: "skills",
      label: "Skills & Mastery",
      count: data.plan.skillMasteryPlans.length,
      build: () => buildSkillsTab(data),
    },
    {
      key: "items",
      label: "Items & Economy",
      count: data.plan.itemDemandRows?.length ?? 0,
      build: () => buildItemsTab(data),
    },
    {
      key: "combat",
      label: "Combat",
      count: data.plan.combatXpDetail?.xpSegments.length ?? 0,
      build: () => buildCombatTab(data),
    },
    {
      key: "monsters",
      label: "Monsters",
      count: data.plan.monsterRows?.length ?? 0,
      build: () => buildMonstersTab(data),
    },
    {
      key: "pets",
      label: "Pets",
      count: data.plan.petRows?.length ?? 0,
      build: () => buildPetsTab(data),
    },
    {
      key: "bank",
      label: "Bank Slots",
      count: data.bankAdvice.tokenSources.length,
      build: () => buildBankTab(data.bankAdvice),
    },
  ];

  const tabList = el("div", {
    className: "tab-list",
    role: "tablist",
    "aria-label": "Estimator detail sections",
  });
  const panelHost = el("div", { className: "tab-panel-host" });
  const builtPanels = new Map<TabKey, HTMLElement>();
  const buttons = new Map<TabKey, HTMLButtonElement>();
  let currentTab: TabKey = initialTab;

  const selectTab = (key: TabKey, notify = true) => {
    currentTab = key;
    for (const spec of tabSpecs) {
      const btn = buttons.get(spec.key)!;
      const selected = spec.key === key;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
      btn.classList.toggle("active", selected);
      if (selected && typeof btn.scrollIntoView === "function") {
        btn.scrollIntoView({ inline: "nearest", block: "nearest" });
      }
    }
    let panel = builtPanels.get(key);
    if (!panel) {
      const spec = tabSpecs.find((s) => s.key === key) ?? tabSpecs[0]!;
      panel = el(
        "div",
        {
          id: `panel-${spec.key}`,
          role: "tabpanel",
          "aria-labelledby": `tab-${spec.key}`,
          className: "tab-panel",
        },
        spec.build()
      );
      builtPanels.set(key, panel);
    }
    panelHost.replaceChildren(panel);
    if (notify) onSelectTab?.(key);
  };

  tabSpecs.forEach((spec, idx) => {
    const btn = el(
      "button",
      {
        id: `tab-${spec.key}`,
        type: "button",
        role: "tab",
        "aria-controls": `panel-${spec.key}`,
        "aria-selected": "false",
        className: "tab-btn",
      },
      spec.label,
      " ",
      el("span", { className: "badge" }, String(spec.count))
    );
    btn.addEventListener("click", () => selectTab(spec.key));
    btn.addEventListener("keydown", (ev) => {
      let nextIdx: number | undefined;
      if (ev.key === "ArrowRight") nextIdx = (idx + 1) % tabSpecs.length;
      else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + tabSpecs.length) % tabSpecs.length;
      else if (ev.key === "Home") nextIdx = 0;
      else if (ev.key === "End") nextIdx = tabSpecs.length - 1;
      if (nextIdx === undefined) return;
      ev.preventDefault();
      const nextSpec = tabSpecs[nextIdx]!;
      selectTab(nextSpec.key);
      buttons.get(nextSpec.key)?.focus();
    });
    buttons.set(spec.key, btn);
    tabList.appendChild(btn);
  });

  root.append(tabList, panelHost);
  selectTab(currentTab, false);

  return {
    element: root,
    activeTab: () => currentTab,
    selectTab,
    dispose: () => {
      // Skills can be detached while another tab is active, but its cached panel still holds the reader's state.
      const skillsPanel = builtPanels.get("skills");
      const openDisclosures = data.openSkillDisclosures;
      if (skillsPanel && openDisclosures) {
        openDisclosures.clear();
        for (const details of skillsPanel.querySelectorAll<HTMLElement>("details[data-skill-disclosure][open]")) {
          openDisclosures.add(details.dataset.skillDisclosure!);
        }
      }
      disposeScrollCues(root);
      for (const panel of builtPanels.values()) {
        disposeScrollCues(panel);
      }
      builtPanels.clear();
    },
  };
}
