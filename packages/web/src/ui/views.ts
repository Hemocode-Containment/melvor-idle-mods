import type {
  AnalysisGoal,
  AnalysisResult,
  CapeRoute,
  CapeStep,
  CapeTarget,
  CompletionEstimatePlan,
  GpComparison,
  GpPick,
  OverviewResult,
  PetFarmPick,
  SkillcapeSkillAdvice,
  TargetAnalysis,
  TrainingStretch,
} from "@melvor-idle-mods/estimator-core";
import type { BankSlotRecommendation, BankSlotSourceKind } from "../advice/bank-slot.ts";
import { analysisGoalKey, type DisplayNameMaps, type SnapshotSummary } from "../worker/protocol.ts";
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

export interface AnalysisFinding {
  stable?: boolean;
  status: "running" | "paused" | "complete" | "incomplete" | "error";
  result?: AnalysisResult;
  pausedBy?: "cancel";
  error?: string;
}

export interface DashboardAnalysis {
  paused?: boolean;
  enabled: boolean;
  active?: { goal: AnalysisGoal; status: "running" | "paused" };
  findings: ReadonlyMap<string, AnalysisFinding>;
  analyze(goal: AnalysisGoal): void;
  resume(): void;
}

export interface DashboardRenderData {
  plan: CompletionEstimatePlan;
  skills: OverviewResult["skills"];
  phases: OverviewResult["phases"];
  analysis: DashboardAnalysis;
  snapshot: SnapshotSummary;
  bankAdvice: BankSlotRecommendation;
  names: DisplayNameMaps;
  dailyUptimeHours: number;
  petsTableState?: FilterableTableState;
  /** Open Skillcape and mastery disclosures for this estimate, including when Skills is off-screen. */
  openSkillDisclosures?: Set<string>;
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

type OverviewPhase = keyof OverviewResult["phases"];
type PhaseState = OverviewResult["phases"][OverviewPhase];

const OVERVIEW_PHASE_LABELS = {
  roadmap: { name: "roadmap", running: "Evaluating roadmap…" },
  methods: { name: "method indexing", running: "Preparing methods…" },
  gp: { name: "GP comparison", running: "Comparing GP methods…" },
  pets: { name: "pet farms", running: "Checking pet farms…" },
  routes: { name: "current supplies", running: "Checking current supplies…" },
} satisfies Record<OverviewPhase, { name: string; running: string }>;

const OVERVIEW_PHASE_ORDER = ["roadmap", "methods", "gp", "pets", "routes"] as const;

/** Render visible section activity without broadcasting each result or animation frame. */
function buildSectionStatus(label: string, running: boolean): HTMLElement {
  return el("span", { className: "section-status" },
    running ? el("span", { className: "section-spinner", "aria-hidden": "true" }) : null,
    label
  );
}

/** Distinguish an unstarted phase, a running phase and an incomplete comparison. */
function buildPhaseStatus(phase: OverviewPhase, state: PhaseState, hasPick = false): HTMLElement | null {
  if (state === "complete") return null;
  const { name, running } = OVERVIEW_PHASE_LABELS[phase];
  const label = {
    pending: "Waiting",
    running: hasPick ? "Best route found so far · Looking for a better route…" : running,
    partial: `${hasPick ? "Best route found so far · " : ""}Search incomplete: ${name}.`,
    notRun: `${name.charAt(0).toUpperCase()}${name.slice(1)} not evaluated within the minute.`,
  }[state];
  return el("p", { className: "muted", "data-phase-status": phase },
    buildSectionStatus(label, state === "running")
  );
}

/** Use the same wording in the summary pill and the page's live status. */
export function overviewStatusText(phases: OverviewResult["phases"]): string {
  const running = OVERVIEW_PHASE_ORDER.find((phase) => phases[phase] === "running");
  if (running) return OVERVIEW_PHASE_LABELS[running].running;
  if (overviewIsPending(phases)) return "Waiting";

  const incomplete = OVERVIEW_PHASE_ORDER
    .filter((phase) => phases[phase] === "partial" || phases[phase] === "notRun")
    .map((phase) => OVERVIEW_PHASE_LABELS[phase].name);
  return incomplete.length > 0 ? `Overview ready · incomplete: ${incomplete.join(", ")}` : "Overview ready";
}

/** Pending work can still produce useful findings. */
function overviewIsPending(phases: OverviewResult["phases"]): boolean {
  return OVERVIEW_PHASE_ORDER.some((phase) => phaseIsPending(phases[phase]));
}

/** Whether the phase could still produce findings during this overview. */
function phaseIsPending(phase: PhaseState): boolean {
  return phase === "pending" || phase === "running";
}

/** Avoid changing text nodes on duplicate checkpoints. */
function setText(node: Node, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/** Keep busy off settled result regions, including those in detached panels. */
function setBusy(region: HTMLElement, running: boolean): void {
  if (running && region.getAttribute("aria-busy") !== "true") region.setAttribute("aria-busy", "true");
  if (!running && region.hasAttribute("aria-busy")) region.removeAttribute("aria-busy");
}

/** Update the existing pill without creating an additional live region. */
function updateOverviewStatus(pill: HTMLElement, phases: OverviewResult["phases"]): void {
  setText(pill, overviewStatusText(phases));
  const pending = overviewIsPending(phases);
  pill.classList.toggle("pill-pending", pending);
  pill.classList.toggle("pill-done", !pending);
}

/** A partial route has no comparable total, even if an earlier checkpoint had one. */
function capeStatus(plan: CompletionEstimatePlan): "blocked" | "pending" | "ready" {
  if (plan.blockers?.length) return "blocked";
  if (plan.capePending) return "pending";
  return Number.isFinite(plan.totalExpectedHours) && Number.isFinite(plan.totalActiveHours)
    && Number.isFinite(plan.totalConcurrentWallHours) ? "ready" : "blocked";
}

/** Show the funded stretch independently of the availability of a full Cape route. */
function buildNextStretch(stretch: NonNullable<CompletionEstimatePlan["nextStretch"]>): HTMLElement {
  return el("section", { className: "cape-stretch" },
    el("h3", undefined, `Next stretch: ${fmt(stretch.quantity, 0)} × ${stretch.action}`),
    el("p", undefined, el("strong", undefined, "Upfront: "), `${fmt(stretch.upfrontGp, 0)} GP`),
    stretch.setup.length ? el("p", undefined, el("strong", undefined, "Setup: "), stretch.setup.join("; ")) : null,
    stretch.inputs.length ? el("p", undefined, el("strong", undefined, "Inputs for this stretch: "), stretch.inputs.join("; ")) : null,
    el("p", undefined, el("strong", undefined, "Stop or switch: "), stretch.stop)
  );
}

/** Compare only fields that can change the summary, not the ongoing advice searches. */
function summaryFields({ plan, snapshot }: DashboardRenderData) {
  return [
    snapshot.gp, snapshot.passiveSlotUnlocked, plan.isSupportedMode, plan.unsupportedReason, plan.gamemodeName,
    plan.isComplete, plan.isComplete && plan.assumptionsNote, plan.progressPercent, plan.fidelityTier, plan.unlocksPending,
    plan.totalExpectedHours, plan.totalActiveHours, plan.totalConcurrentWallHours, plan.capePending, plan.blockers,
    plan.nextStretch, plan.categories,
  ];
}

function buildSummaryPanel(data: DashboardRenderData): HTMLElement {
  const { snapshot } = data;
  const panel = el("section", { className: "summary-panel", "aria-label": "Completion summary" });
  const pill = el("span", { className: "pill", "data-overview-status": "" });
  updateOverviewStatus(pill, data.phases);
  const titleRow = el(
    "div",
    { className: "summary-title-row" },
    el(
      "h2",
      undefined,
      snapshot.characterName ? `${snapshot.characterName} — Summary` : "Summary"
    ),
    pill
  );
  panel.append(titleRow, buildSummaryBody(data));
  return panel;
}

/** Replace catalog IDs in completion blockers with their display names. */
function explain(reason: string, names: DisplayNameMaps): string {
  return reason.replace(/\bmelvor[A-Za-z]+:[A-Za-z0-9_]+/g, id =>
    names.items[id] ?? names.skills[id] ?? names.monsters[id] ?? names.dungeons[id] ?? humanizeId(id));
}

/** Render the same set of cards and explanations on the baseline and every revision. */
function buildSummaryBody({ plan, snapshot, names }: DashboardRenderData): HTMLElement {
  const panel = el("div", { "data-cape-summary": "" });
  const status = capeStatus(plan);
  const fidelity = createCard("Fidelity", plan.fidelityTier ?? (plan.unlocksPending ? "baseline" : "—"));
  fidelity.querySelector(".value")!.setAttribute("data-fidelity", "");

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
        plan.assumptionsNote || "Base Game 100% complete."
      )
    );
  }

  const cards = el(
    "div",
    { className: "grid" },
    createCard("Progress", `${fmt(plan.progressPercent, 1)}%`),
    status === "ready" && createCard("Average time to Cape", `${fmt(plan.totalExpectedHours, 1)} h`),
    status === "ready" && createCard("Average active time", `${fmt(plan.totalActiveHours, 1)} h`),
    status === "ready" && createCard("Average concurrent time", `${fmt(plan.totalConcurrentWallHours, 1)} h`),
    createCard(
      "Gamemode",
      plan.gamemodeName,
      snapshot.passiveSlotUnlocked ? "Passive slot unlocked" : "Passive slot locked"
    ),
    fidelity,
    createCard("GP", fmt(snapshot.gp, 0))
  );
  panel.appendChild(cards);

  const reasons = new Set(plan.blockers);
  if (!plan.isSupportedMode && plan.unsupportedReason) reasons.delete(plan.unsupportedReason);
  if (status === "pending") {
    panel.appendChild(el("p", { className: "banner banner-info" }, "Cape time pending. The route is still being calculated."));
  }
  if (status === "blocked") {
    panel.appendChild(el("div", { className: "banner banner-warn" },
      el("strong", undefined, "Cape time unavailable."),
      reasons.size ? el("ul", undefined, ...Array.from(reasons, (reason) => el("li", undefined, explain(reason, names))))
        : " A complete route could not be verified."
    ));
  }
  if (plan.nextStretch) panel.appendChild(buildNextStretch(plan.nextStretch));
  panel.appendChild(el("p", { className: "muted" }, "Times are averages, not guarantees."));

  if (plan.categories.length > 0) {
    const notes = plan.categories.map(({ notes }) => notes && !reasons.has(notes) ? explain(notes, names) : "");
    const hasNotes = notes.some(Boolean);
    const catRows = plan.categories.map((cat, index) => {
      const pct = cat.maximum > 0 ? (cat.current / cat.maximum) * 100 : 100;
      return [
        cat.label,
        `${cat.current.toLocaleString()} / ${cat.maximum.toLocaleString()}`,
        `${fmt(pct, 1)}%`,
        fmt(cat.remainingActiveHours, 1),
        fmt(cat.remainingWallHours, 1),
        ...(hasNotes ? [notes[index]!] : []),
      ];
    });
    panel.appendChild(
      createTable(
        ["Category", "Progress", "%", "Avg. active h", "Avg. wall h", ...(hasNotes ? ["Notes"] : [])],
        catRows,
        "None.",
        { numericCols: [2, 3, 4] }
      )
    );
  }

  return panel;
}

/** Compare only the relevant plain data from structured-cloned worker checkpoints. */
function sameViewData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((value, i) => sameViewData(value, b[i]));
  }
  if (Array.isArray(b)) return false;
  const next = b as Record<string, unknown>;
  const entries = Object.entries(a);
  return entries.length === Object.keys(b).length
    && entries.every(([key, value]) => Object.hasOwn(next, key) && sameViewData(value, next[key]));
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

/** Render a stock preview or a supply-only preparation option with its ordered steps. */
function buildCapeRouteDetails(
  title: string,
  route: CapeRoute,
  data: DashboardRenderData,
  kind: "stock" | "supplies",
): HTMLElement {
  const activeScale = 24 / Math.max(1, Math.min(24, data.dailyUptimeHours));
  const elapsed = `${fmt(route.elapsedHours, 2)} h elapsed`;
  const timing = kind === "stock"
    ? `${elapsed}${route.blockedBy ? " before stopping" : " on current supplies"} · ${fmt(route.trainingHours, 2)} h training`
    : `${elapsed} preparation · ${fmt(route.prepHours, 2)} h work`;
  return el("section", undefined,
    el("h5", undefined, title),
    route.blockedBy ? el("p", { className: "muted" }, `Stops here: ${route.blockedBy}`) : null,
    kind === "supplies" && route.steps.some((step) => step.manual)
      ? el("p", { className: "muted" }, "Manual play required — not idle-safe")
      : null,
    route.steps.length > 0 || !route.blockedBy ? el("p", undefined, timing) : null,
    route.steps.length > 0
      ? buildCapeStepTable(mergeCapeSteps(route.steps, activeScale), data.names, kind === "stock")
      : null
  );
}

/** Only the active goal can be busy or offer a continuation. */
function activeAnalysisStatus(analysis: DashboardAnalysis, key: string): "running" | "paused" | undefined {
  const { active } = analysis;
  return active && analysisGoalKey(active.goal) === key ? active.status : undefined;
}

/** Keep status beside its own action and leave all saved findings visible. */
function buildAnalysisStatus(
  kind: AnalysisGoal["kind"],
  status: "running" | "paused" | undefined,
  finding: AnalysisFinding | undefined,
  suspended: boolean,
): HTMLElement | null {
  let label: string;
  const result = finding?.result;
  const hasPick = result?.kind === "supplies" ? result.options.length > 0
    : result?.targets.some((target) => target.stretches.length || target.stock.currentStock?.steps.length);
  if (status === "running" && suspended) {
    label = "Search paused.";
  } else if (status === "running") {
    label = hasPick ? "Looking for a better route…"
      : kind === "skill" ? "Analyzing training…" : "Finding supplies…";
  } else if (status === "paused") {
    label = "Search paused.";
  } else if (finding?.status === "incomplete" || finding?.status === "paused") {
    label = "Search incomplete";
  } else if (finding?.status === "error") {
    label = finding.error ?? "Search failed.";
  } else if (finding?.stable) {
    label = "Unchanged for another round. Search incomplete.";
  } else if (finding?.status === "complete") {
    label = kind === "skill" ? "Analysis complete." : "Supply search complete.";
  } else {
    return null;
  }
  const node = buildSectionStatus(label, status === "running" && !suspended);
  if (hasPick && (status || finding?.stable)) node.prepend("Best route found so far · ");
  node.setAttribute("role", "status");
  return node;
}

/** Scope every action to its selected skill or stretch, with a single resumable goal. */
function buildAnalysisAction(
  analysis: DashboardAnalysis,
  goal: AnalysisGoal,
  context: string,
): HTMLElement {
  const key = analysisGoalKey(goal);
  const status = activeAnalysisStatus(analysis, key);
  const paused = status === "paused";
  const label = paused ? "Resume"
    : goal.kind === "skill" ? "Analyze" : "Find these supplies";
  const button = el("button", {
    type: "button",
    className: "btn-secondary",
    "aria-label": `${label}: ${context}`,
    disabled: !analysis.enabled || analysis.paused || analysis.active?.status === "running",
    ...(paused ? { "data-analysis-resume": "" }
      : goal.kind === "skill" ? { "data-analyze": goal.skillId } : { "data-find-supplies": key }),
  }, label);
  button.addEventListener("click", () => {
    if (paused) analysis.resume();
    else analysis.analyze(goal);
  });
  return el("div", { className: "analysis-action", "data-analysis-action": key },
    button, buildAnalysisStatus(goal.kind, status, analysis.findings.get(key), Boolean(analysis.paused))
  );
}

/** Show only validated preparations and qualify rankings until the search completes. */
function buildSupplyFindings(
  data: DashboardRenderData,
  goal: AnalysisGoal & { kind: "supplies" },
): HTMLElement {
  const key = analysisGoalKey(goal);
  const finding = data.analysis.findings.get(key);
  const result = finding?.result?.kind === "supplies" ? finding.result : undefined;
  const options = result?.options ?? [];
  const container = el("div", {
    "data-supply-findings": key,
    "aria-busy": !data.analysis.paused && activeAnalysisStatus(data.analysis, key) === "running" ? "true" : undefined,
  });
  if (!options.length) {
    if (result && finding?.status === "complete") {
      container.append(el("p", { className: "muted" }, result.reason ?? "No modeled source with this setup."));
    }
    return container;
  }

  // A single basket can have thousands of alternatives. Keep the worker's
  // ranking intact without mounting a table and ResizeObserver for each one.
  const pageSize = 5;
  const results = el("div");
  const previous = el("button", { type: "button", className: "btn-secondary" }, "Previous options");
  const next = el("button", { type: "button", className: "btn-secondary" }, "Next options");
  const range = el("span", { role: "status" });
  let start = 0;
  function showPage(offset: number): void {
    start = offset;
    const end = Math.min(start + pageSize, options.length);
    disposeScrollCues(results);
    results.replaceChildren();
    for (let index = start; index < end; index++) {
      results.append(buildCapeRouteDetails(`Preparation option ${index + 1}`, options[index]!, data, "supplies"));
    }
    range.textContent = `${start + 1}–${end} of ${options.length}`;
    previous.disabled = start === 0;
    next.disabled = end === options.length;
  }
  if (options.length > pageSize) {
    previous.addEventListener("click", () => showPage(start - pageSize));
    next.addEventListener("click", () => showPage(start + pageSize));
    container.append(el("div", { className: "controls" }, previous, range, next));
  }
  container.append(results);
  showPage(0);
  return container;
}

/** Explain the next stretch without implying a time to reach the target. */
function buildTrainingStretch(
  stretch: TrainingStretch,
  index: number,
  skill: SkillcapeSkillAdvice,
  level: CapeTarget["level"],
  data: DashboardRenderData,
): HTMLElement {
  const goal = { kind: "supplies", skillId: skill.skillId, level, methodId: stretch.methodId } as const;
  const needsSupplies = stretch.missing.length > 0 || stretch.missingGp > 0;
  const rank = stretch.manual ? "Manual play required — not idle-safe"
    : index === 0 ? "Highest XP per elapsed hour · Idle-safe" : "Highest training XP/h · Idle-safe";
  return el("div", { className: "card rec-card", "data-training-stretch": analysisGoalKey(goal) },
    el("strong", undefined, stretch.name),
    el("p", { className: "muted" }, rank),
    el("p", undefined,
      `${fmt(stretch.batches, 0)} ${stretch.batches === 1 ? "batch" : "batches"} · ${fmt(stretch.trainingHours, 2)} h elapsed · ${fmt(stretch.xpPerHour, 0)} XP/h (training)`
    ),
    needsSupplies
      ? el("div", undefined,
        el("p", { className: "muted" }, "Expected shortfalls (modeled yields and preservation)"),
        el("ul", undefined,
          ...stretch.missing.map(({ itemId, quantity }) =>
            el("li", undefined, `${fmt(quantity, 0)} × ${humanizeId(itemId, data.names.items)}`)
          ),
          stretch.missingGp > 0 ? el("li", undefined, `${fmt(stretch.missingGp, 2)} GP`) : null
        ),
        buildAnalysisAction(data.analysis, goal, `${skill.skillName} level ${level}, ${stretch.name}`),
        buildSupplyFindings(data, goal)
      )
      : el("p", { className: "muted" }, "No expected shortfall for this stretch.")
  );
}

const CAPE_TARGET_LEVELS = [99, 120] as const;
const NOT_EVALUATED = "Not evaluated within the minute.";

/** Show missing targets as waiting only while this overview could still evaluate them. */
function capeTargetStatus(skill: SkillcapeSkillAdvice, target: CapeTarget | undefined, phase: PhaseState): string {
  if (target?.reached || skill.reached) return "Reached";
  if (skill.locked) return "Locked";
  if (!target) return phase === "pending" || phase === "running" ? "Waiting" : NOT_EVALUATED;
  const stock = target.currentStock;
  if (!stock) return "Unavailable";
  if (stock.blockedBy && stock.steps.length === 0) return "Stopped on current supplies";
  return `${fmt(stock.elapsedHours, 2)} h on current supplies${stock.blockedBy ? ", then stops" : ""}`;
}

/** Update each target independently; a completed analysis can add a preview the overview did not reach. */
function buildCapeTarget(
  skill: SkillcapeSkillAdvice,
  level: CapeTarget["level"],
  stock: CapeTarget | undefined,
  analysis: TargetAnalysis | undefined,
  data: DashboardRenderData,
): HTMLElement {
  const status = capeTargetStatus(skill, stock, data.phases.routes);
  return el("section", { "data-skill-target": String(level) },
    el("h4", undefined, level === 99 ? "Level 99 Skillcape" : "120 projection · base-game methods only"),
    stock?.currentStock && !stock.reached && !skill.reached && !skill.locked
      ? buildCapeRouteDetails("With your current supplies", stock.currentStock, data, "stock")
      : el("p", { className: "muted" }, status === "Reached" ? "Reached." : status === "Locked" ? "Locked in this save." : status),
    analysis?.reason && analysis.reason !== stock?.currentStock?.blockedBy
      ? el("p", { className: "muted" }, analysis.reason)
      : null,
    analysis && analysis.stretches.length > 0
      ? el("div", { "data-training-stretches": "" },
        el("h5", undefined, "Training only · next stretch"),
        ...analysis.stretches.map((stretch, index) => buildTrainingStretch(stretch, index, skill, level, data))
      )
      : null
  );
}

/** Identify a disclosure by section and skill ID, not the repeated display name. */
function skillDisclosureAttrs(section: "skillcape" | "mastery", skillId: string, open?: Set<string>) {
  const key = `${section}:${skillId}`;
  return { className: "skill-details", "data-skill-disclosure": key, open: open?.has(key) };
}

/** Keep the action outside the disclosure summary so pressing it never toggles the row. */
function buildSkillcapeRow(skill: SkillcapeSkillAdvice, data: DashboardRenderData): HTMLElement {
  const goal = { kind: "skill", skillId: skill.skillId } as const;
  const key = analysisGoalKey(goal);
  const result = data.analysis.findings.get(key)?.result;
  const targets = CAPE_TARGET_LEVELS.map((level) => {
    const analysis = result?.kind === "skill" ? result.targets.find((target) => target.level === level) : undefined;
    const stock = analysis?.stock ?? skill.targets.find((target) => target.level === level);
    return { level, stock, analysis };
  });
  return el("div", { className: "skillcape-row", "data-skill-row": skill.skillId },
    el("details", skillDisclosureAttrs("skillcape", skill.skillId, data.openSkillDisclosures),
      el("summary", undefined,
        el("strong", undefined, skill.skillName),
        ` — ${targets.map(({ level, stock }) => `${level}: ${capeTargetStatus(skill, stock, data.phases.routes)}`).join(" · ")}`
      ),
      el("div", {
        "data-skill-analysis-results": key,
        "aria-busy": !data.analysis.paused && activeAnalysisStatus(data.analysis, key) === "running" ? "true" : undefined,
      }, ...targets.map(({ level, stock, analysis }) => buildCapeTarget(skill, level, stock, analysis, data)))
    ),
    skill.locked || skill.reached || targets.every(({ stock }) => stock?.reached)
      ? null
      : buildAnalysisAction(data.analysis, goal, skill.skillName)
  );
}

/** Build the bounded overview separately from the unchanged mastery tables. */
function buildSkillcapeBreakdowns(data: DashboardRenderData): HTMLElement {
  const phase = data.phases.routes;
  const completed = data.skills.reduce((count, skill) =>
    count + (skill.locked || skill.reached ? CAPE_TARGET_LEVELS.length : skill.targets.length), 0);
  return el("section", { "data-skill-overview": "", "aria-busy": phase === "running" ? "true" : undefined },
    el("h3", undefined, "Per-skill Skillcape breakdowns"),
    el("p", { className: "muted" },
      "Level 120 is a virtual XP projection using base-game methods only, not access to a cape. Elapsed time includes waiting; passive work can run alongside active training."
    ),
    buildPhaseStatus("routes", phase),
    el("p", { className: "muted", "data-skill-target-count": "" },
      `${completed} of ${data.skills.length * CAPE_TARGET_LEVELS.length} targets evaluated, reached or locked`
    ),
    ...data.skills.map((skill) => buildSkillcapeRow(skill, data))
  );
}

/** Renders Skillcape advice before the existing filterable mastery overview and breakdowns. */
function buildSkillsTab(data: DashboardRenderData): HTMLElement {
  const { plan } = data;
  const wrap = el("div", { className: "tab-content" }, buildSkillcapeBreakdowns(data));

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
  const xp = plan.combatXpDetail;
  const priced = capeStatus(plan) === "ready" && !xp?.blockers?.length;
  if (xp?.blockers?.length) {
    wrap.appendChild(el("div", { className: "banner banner-warn" },
      el("strong", undefined, "Combat time unavailable."),
      el("ul", undefined, ...xp.blockers.map(reason => el("li", undefined, explain(reason, names))))
    ));
  }
  const renderLoadouts = (entries: NonNullable<typeof summary>["ownedLoadouts"]) =>
    createTable(
      ["Style", "Mode", "Weapon", "Slots", "Max hit", "Accuracy", "DR %", "Speed ms", ...(priced ? ["Avg. upkeep h"] : [])],
      entries.map((e) => [
        e.style,
        e.mode,
        e.weaponName,
        fmt(e.slotCount, 0),
        fmt(e.maxHit, 1),
        fmt(e.accuracyRating, 0),
        fmt(e.damageReductionPct, 1),
        fmt(e.attackSpeedMs, 0),
        ...(priced ? [fmt(e.upkeepHours, 2)] : []),
      ]),
      "None.",
      { numericCols: [3, 4, 5, 6, 7, 8] }
    );

  if (summary) {
    wrap.append(
      el(
        "div",
        { className: "grid" },
        priced && createCard("Average combat skill time", `${fmt(summary.combatSkillsHours, 1)} h`),
        createCard("Slayer coins / h", fmt(summary.slayerCoinsPerHour, 0)),
        priced && createCard("Average upkeep time", `${fmt(summary.upkeepHours, 1)} h`)
      ),
      el("h3", undefined, "Owned loadouts"),
      renderLoadouts(summary.ownedLoadouts),
      el("h3", undefined, "Milestone loadouts"),
      renderLoadouts(summary.milestoneLoadouts)
    );
  }

  const xpRows = xp
    ? Object.entries(xp.remainingXpBySkill).map(([skillId, remaining]) => [
        humanizeId(skillId, names.skills),
        ...(priced ? [fmt(xp.bySkillHours[skillId], 2)] : []),
        fmt(remaining, 3),
      ])
    : [];
  wrap.append(
    el("h3", undefined, "Combat XP by skill"),
    createTable(["Skill", ...(priced ? ["Avg. hours"] : []), "XP to level 99 threshold"], xpRows, "None.", { numericCols: [1, 2] })
  );

  const segRows = (xp?.xpSegments ?? []).map((seg) => [
    seg.label,
    ...(priced ? [fmt(seg.hours, 2)] : []),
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
        ...(priced ? ["Avg. hours"] : []),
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
      xp?.blockers?.length ? "Unavailable." : "None.",
      { numericCols: priced ? [1, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 7, 8, 9] }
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
      ? el("p", undefined, `~${fmt(pick.expectedHours, 2)} h average elapsed time (modeled, not a guarantee).`)
      : !searchStopped && emptyText ? el("p", undefined, emptyText) : null,
    ...(pick?.setup ?? []).map((step) => el("p", { className: "muted" }, `Setup: ${step}`))
  );
}

/** Render just the changing pet ranking, not the baseline table. */
function buildPetAdvice(plan: CompletionEstimatePlan, phase: PhaseState): HTMLElement {
  const { petFarms } = plan;
  const partial = phase !== "complete";
  return el("section", {
    "data-pet-advice": "",
    "aria-busy": phase === "running" ? "true" : undefined,
  },
    buildPhaseStatus("pets", phase, Boolean(petFarms?.active || petFarms?.passive || petFarms?.manual)),
    petFarms || phase === "complete" ? el("div", { className: "rec-grid" },
      buildPetFarmCard(
        partial || petFarms?.searchStopped ? "Quickest active pet farm found so far" : "Quickest active pet farm now",
        petFarms?.active,
        "No remaining pet has an idle-safe active farm modeled for this save.",
        partial || petFarms?.searchStopped ? true : undefined
      ),
      buildPetFarmCard(
        partial || petFarms?.searchStopped ? "Quickest passive pet farm found so far" : "Quickest passive pet now",
        petFarms?.passive,
        "No remaining pet has a passive farm modeled for this save.",
        partial || petFarms?.searchStopped ? true : undefined
      ),
      petFarms?.manual
        ? buildPetFarmCard(partial ? "Manual pet farm found so far — not idle-safe" : "Manual play required — not idle-safe", petFarms.manual)
        : null
    ) : null
  );
}

/** Keep the pet table cached if a newer baseline says all pets are unlocked. */
const petContents = new WeakMap<HTMLElement, { content: HTMLElement; message: HTMLElement }>();

/** Separates farms available now from the remaining pet contributions in the Cape plan. */
function buildPetsTab({ plan, phases, petsTableState, names }: DashboardRenderData): HTMLElement {
  const progress = plan.categories.find((category) => category.key === "pets");
  const allUnlocked = Boolean(progress && progress.maximum > 0 && progress.current >= progress.maximum);
  const advice = buildPetAdvice(plan, allUnlocked ? "complete" : phases.pets);
  const pets = plan.petRows ?? [];
  const hasNotes = pets.some((row) => row.blocker !== undefined);
  const rows = pets.map((row) => {
    const times = [row.expectedHours, row.wallHours]
      .map((hours) => (Number.isFinite(hours) ? hours : undefined));
    const note = row.blocker === undefined ? undefined : `Unavailable: ${explain(row.blocker, names)}`;
    return {
      cells: [row.petName, row.sourceKind, ...times.map((hours) => fmt(hours, 2)), ...(hasNotes ? [note ?? ""] : [])],
      sortValues: [row.petName, row.sourceKind, ...times, note],
    };
  });
  const content = el(
    "div",
    { "data-pet-content": "" },
    advice,
    el("h3", undefined, "Remaining pet time in the completion plan"),
    el(
      "p",
      { className: "muted" },
      "Times are averages. Wall hours can overlap with active play."
    ),
    createFilterableTable({
      headers: ["Pet", "Source", "Avg. active h", "Avg. wall h", ...(hasNotes ? ["Notes"] : [])],
      rows,
      placeholder: "Filter pets or sources…",
      emptyMessage: "No remaining pets are listed in this completion plan.",
      numericCols: [2, 3],
      sortable: true,
      state: petsTableState,
    })
  );
  const message = el("p", { "data-all-pets": "" }, "All base-game pets unlocked.");
  const wrap = el("div", { className: "tab-content" }, allUnlocked ? message : content);
  petContents.set(wrap, { content, message });
  return wrap;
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

/** Keeps recurring income and manual alternatives distinct. */
function buildGpAdvice(plan: CompletionEstimatePlan, phase: PhaseState): HTMLElement {
  const { gpComparison, economySummary: eco } = plan;
  const row = el("div", { className: "rec-grid" });
  if (gpComparison || phase === "complete") {
    // A cut comparison ranks only the methods it reached, so its cards promise nothing more.
    const searchStopped = phase !== "complete" || Boolean(gpComparison?.searchStopped);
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

  return row;
}

/** The save's construction status does not depend on Cape or GP search progress. */
function buildTownHallAdvice(plan: CompletionEstimatePlan): HTMLElement | null {
  const advice = plan.economySummary?.townHallAdvice;
  if (!advice) return null;
  const title = {
    locked: "Town Halls locked",
    complete: "All Town Halls built",
    unknown: "Payback unknown",
  }[advice.status];
  const hallCard = el(
    "div",
    { className: "card rec-card" },
    el("span", { className: "label" }, "Town Hall status"),
    el("div", { className: "value" }, title)
  );
  if (advice.builtHalls !== undefined) {
    hallCard.appendChild(el("p", undefined, `${advice.builtHalls} of ${advice.maxHalls} built.`));
  }
  if (advice.status !== "complete") hallCard.appendChild(el("p", undefined, advice.reason));
  return el("div", { className: "rec-grid" }, hallCard);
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
function buildGpComparison(comparison: GpComparison, partial: boolean): HTMLElement {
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
        `Searched ${fmt(searchStopped.evaluatedMethods, 0)} of ${fmt(searchStopped.totalMethods, 0)} methods; rates are the best found so far.`
      )
      : partial ? el("p", { className: "muted" }, "Best found so far") : null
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
        if ((partial || searchStopped) && !best && method === "No profitable method") method = GP_NOT_FOUND_BEFORE_BUDGET;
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
              partial || searchStopped ? GP_NOT_FOUND_BEFORE_BUDGET : "No profitable direct method"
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

/** Replace comparisons independently of the Town Hall and item baseline. */
function buildGpSection(data: DashboardRenderData): HTMLElement {
  const { plan, phases } = data;
  const gp = el("section", {
    "data-gp-advice": "",
    "aria-busy": phases.gp === "running" ? "true" : undefined,
  }, buildPhaseStatus("gp", phases.gp, Boolean(plan.gpComparison?.active || plan.gpComparison?.passive || plan.gpComparison?.manual)));
  if (plan.gpComparison || phases.gp === "complete") gp.appendChild(buildGpAdvice(plan, phases.gp));
  if (plan.gpComparison) gp.appendChild(buildGpComparison(plan.gpComparison, phases.gp !== "complete"));
  return gp;
}

/** Build the standalone conditional section, omitted when the plan has no Cave Fish estimate. */
function buildCaveFishDiscovery(plan: CompletionEstimatePlan): HTMLElement | null {
  const discovery = plan.caveFishDiscovery;
  if (!discovery) return null;
  const { blockers, routes } = discovery;
  const section = el("section", {
    className: "cave-fish-discovery",
    "data-cave-fish-discovery": "",
    "aria-label": "Raw Cave Fish first discovery",
  },
    el("h3", undefined, "Raw Cave Fish first discovery"),
    el("p", { className: "muted" },
      "Average active time to the first banked Cave Fish at your saved rates, held constant. Includes stun time and any dynamic food-budget Fishing fallback; excludes setup, restocking, and bank/check-in time."
    )
  );
  if (blockers.length > 0) {
    section.appendChild(
      el("div", { className: "banner banner-warn", "data-cave-fish-blockers": "" },
        el("strong", undefined, "Blockers"),
        el("ul", undefined, ...blockers.map((blocker) => el("li", undefined, blocker)))
      )
    );
  }
  if (routes.length === 0) {
    section.appendChild(el("p", { className: "muted" }, "Neither route can be priced for this setup."));
    return section;
  }
  section.appendChild(
    el("div", { className: "rec-grid" },
      ...routes.map((route) => {
        const { conditions } = route;
        return el("div", { className: "card rec-card", "data-cave-fish-route": route.id },
          el("strong", undefined, route.label),
          el("p", undefined,
            el("strong", undefined, "Average active time: "), `${fmt(route.expectedSeconds, 1)} s`
          ),
          el("p", undefined,
            el("strong", undefined, "Per-attempt chance: "), `${fmt(route.perAttemptSuccess * 100, 2)}%`
          ),
          route.attemptCap !== undefined && route.budgetedFoodQty !== undefined && route.worstCaseFoodPerFail !== undefined
            ? el("p", undefined,
              el("strong", undefined, "Safe food cap: "),
              `${fmt(route.attemptCap, 0)} ${route.attemptCap === 1 ? "attempt" : "attempts"} ` +
              `(${fmt(route.budgetedFoodQty, 0)} × ${route.foodItemName ?? route.foodItemId ?? "food"} ` +
              `${route.foodSource === "bank" ? "from bank" : "equipped"}, up to ${fmt(route.worstCaseFoodPerFail, 0)} per failure` +
              `${route.fallbackProbability !== undefined ? `; ${fmt(route.fallbackProbability * 100, 4)}% fallback chance` : ""}).`
            )
            : null,
          conditions.length > 0
            ? el("div", undefined,
              el("p", undefined,
                el("span", { className: "muted" }, "Assumptions and conditions")
              ),
              el("ul", undefined, ...conditions.map((condition) => el("li", undefined, condition)))
            )
            : null
        );
      })
    )
  );
  return section;
}

function buildItemsTab(data: DashboardRenderData): HTMLElement {
  return el("div", { className: "tab-content" },
    buildGpSection(data),
    buildCaveFishDiscovery(data.plan),
    buildItemDetails(data)
  );
}

/** Cape-dependent costs and item times can change without replacing independent GP advice. */
function buildItemDetails({ plan, names }: DashboardRenderData): HTMLElement {
  const wrap = el("div", { "data-item-details": "" });
  const eco = plan.economySummary;
  const priced = capeStatus(plan) === "ready";
  const itemCategory = plan.categories.find((category) => category.key === "items");
  const itemTimesAvailable = priced && !itemCategory?.notes && itemCategory?.remainingActiveHours !== undefined;
  const townHall = buildTownHallAdvice(plan);
  if (townHall) wrap.appendChild(townHall);
  if (eco) {
    wrap.appendChild(el("p", { className: "muted", "data-township-tax": "" },
      eco.passiveGpPerHour === undefined
        ? "Current Township tax: unavailable."
        : `Current Township tax: ${fmt(eco.passiveGpPerHour, 0)} GP per update. Future payouts are not projected.`));
  }
  if (eco && priced) {
    wrap.appendChild(
      el(
        "div",
        { className: "grid" },
        createCard("Current GP", fmt(eco.currentGp, 0)),
        createCard("GP needed", fmt(eco.totalGpNeeded, 0)),
        createCard("GP deficit", fmt(eco.gpDeficit, 0)),
        createCard("Projected best GP method", eco.bestGpMethodName),
        createCard("Projected active GP / h", fmt(eco.activeGpPerHour, 0)),
        createCard("Average GP grind time", `${fmt(eco.gpGrindHours, 1)} h`),
        createCard(
          "Slayer coins",
          `${fmt(eco.currentSlayerCoins, 0)} / ${fmt(eco.slayerCoinsNeeded, 0)}`
        ),
        createCard("Average SC grind time", `${fmt(eco.scGrindHours, 1)} h`)
      )
    );
  }

  const itemRows = [...(plan.itemDemandRows ?? [])];
  if (itemTimesAvailable) itemRows.sort((a, b) => (b.hours ?? 0) - (a.hours ?? 0));
  const rows = itemRows.map((row) => ({
    cells: [
      row.itemName,
      formatItemSource(row.source, names),
      ...(itemTimesAvailable ? [fmt(row.hours, 2)] : []),
      row.notes ?? "",
    ],
  }));

  wrap.appendChild(
    createFilterableTable({
      headers: ["Item", "Source", ...(itemTimesAvailable ? ["Avg. hours"] : []), "Notes"],
      rows,
      placeholder: "Search missing items or sources…",
      emptyMessage: "All base-game items discovered.",
      numericCols: itemTimesAvailable ? [2] : [],
    })
  );
  return wrap;
}

function buildRoadmapTab(data: DashboardRenderData): HTMLElement {
  const { plan } = data;
  const wrap = el("div", { className: "tab-content", "aria-busy": data.phases.roadmap === "running" ? "true" : undefined });

  const cape = capeStatus(plan);
  if (cape !== "ready") {
    wrap.appendChild(el("p", { className: "muted" },
      cape === "pending"
        ? "Unlock comparisons are waiting for a complete Cape route."
        : "Unlock comparisons cannot be ranked without a verified Cape route."
    ));
    setBusy(wrap, false);
    return wrap;
  }
  const status = buildPhaseStatus("roadmap", data.phases.roadmap, Boolean(plan.bestLongTermUnlock || plan.bestRoiUnlock));
  if (status) wrap.appendChild(status);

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
        `Average acquisition: ${fmt(rec.acquisitionHours, 2)} h · Early penalty: ${fmt(rec.earlyPenaltyHours, 2)} h · Net saved: ${fmt(rec.netTimeSavedHours, 2)} h`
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
    recRow.appendChild(renderRecCard(data.phases.roadmap === "complete" ? "Best long-term unlock" : "Long-term unlock found so far", plan.bestLongTermUnlock));
  }
  if (plan.bestRoiUnlock) {
    recRow.appendChild(renderRecCard(data.phases.roadmap === "complete" ? "Best ROI unlock" : "ROI unlock found so far", plan.bestRoiUnlock));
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
  wrap.appendChild(el("h3", undefined, "Unlock roadmap"));
  if (data.phases.roadmap !== "complete" && roadmapRows.length > 0) {
    wrap.appendChild(el("p", { className: "muted" }, "Best found so far"));
  }
  if (roadmapRows.length > 0 || data.phases.roadmap === "complete") {
    wrap.appendChild(createTable(
      ["Step", "Unlock", "Category", "Avg. acquire h", "Avg. net saved h", "Avg. cumulative h", "Avg. projected h", "Rationale"],
      roadmapRows,
      "No time savings found among the unlocks compared.",
      { numericCols: [0, 3, 4, 5, 6] }
    ));
  }

  if (plan.runnerUpUnlocks.length > 0) {
    wrap.append(
      el("h3", undefined, "Runner-ups"),
      createTable(
        ["Unlock", "Category", "Avg. acquisition h", "Avg. net saved h", "ROI"],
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

/** Keep the bank filter input and its listeners when source estimates change. */
const bankTableUpdates = new WeakMap<HTMLElement, (sources: BankSlotRecommendation["tokenSources"]) => void>();

/** Filter bank sources against the latest estimates without replacing the input. */
function buildBankSources(initial: BankSlotRecommendation["tokenSources"]): HTMLElement {
  const container = el("div", { className: "filterable-table", "data-bank-sources": "" });
  const input = el("input", {
    type: "search", className: "table-filter",
    placeholder: "Filter bank-slot sources (shop, pillar, museum, township, astrology)…",
    "aria-label": "Filter bank-slot sources (shop, pillar, museum, township, astrology)…",
  });
  const count = el("span", { className: "muted filter-count" });
  const host = el("div");
  container.append(el("div", { className: "filter-bar" }, input, count), host);
  let sources = initial;
  const render = () => {
    const rows = sources.map((source) => [
      source.label, BANK_KIND_LABELS[source.kind], `+${source.slotsGranted}`, source.progressLabel ?? "",
      source.claimableNow ? "Claimable now (0h)" : source.hoursEstimate !== undefined ? `${source.hoursEstimate.toFixed(1)} h` : "Not verified",
      source.note ?? "",
    ]);
    const needle = input.value.trim().toLowerCase();
    const matched = needle ? rows.filter((row) => row.join(" ").toLowerCase().includes(needle)) : rows;
    count.textContent = needle ? `Showing ${matched.length.toLocaleString()} of ${rows.length.toLocaleString()} rows`
      : `${rows.length.toLocaleString()} rows`;
    const oldScroll = host.querySelector<HTMLElement>(".table-wrap");
    const left = oldScroll?.scrollLeft ?? 0;
    const top = oldScroll?.scrollTop ?? 0;
    disposeScrollCues(host);
    host.replaceChildren(createTable(
      ["Source", "Category", "Slots", "Progress / Requirements", "Est. time", "Notes"], matched,
      needle ? "No matching rows." : "No remaining bank-slot sources.", { numericCols: [2] },
    ));
    const nextScroll = host.querySelector<HTMLElement>(".table-wrap");
    if (nextScroll) {
      nextScroll.scrollLeft = left;
      nextScroll.scrollTop = top;
    }
  };
  input.addEventListener("input", render);
  bankTableUpdates.set(container, (next) => { sources = next; render(); });
  render();
  return container;
}

function buildBankTab(advice: BankSlotRecommendation): HTMLElement {
  const wrap = el("div", { className: "tab-content" });
  const header = el("div", { "data-bank-header": "" });
  wrap.appendChild(header);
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
  header.appendChild(cards);

  header.appendChild(
    el(
      "div",
      { className: "banner banner-info" },
      el("strong", undefined, advice.recommended.id === "none" ? advice.recommended.label : `Recommended next path: ${advice.recommended.label}`),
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
  header.appendChild(el("p", { className: "muted" }, shopNotes.join(" ")));
  wrap.appendChild(buildBankSources(advice.tokenSources));
  const completed = el("div", { "data-bank-completed": "" });
  wrap.appendChild(completed);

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
    completed.appendChild(completedDetails);
  }

  return wrap;
}

/** Replace a changed result subtree, retaining disclosure and table scroll state. */
function replaceResult(oldNode: HTMLElement, newNode: HTMLElement): void {
  const focusedHeader = document.activeElement instanceof HTMLButtonElement
    ? document.activeElement.closest<HTMLTableCellElement>("th[aria-sort]")
    : null;
  const focusedColumn = focusedHeader && oldNode.contains(focusedHeader) ? focusedHeader.cellIndex : undefined;
  // GP comparisons can improve while a player is typing. Match filters by
  // purpose, not position: a new lane can appear before the focused lane.
  let refocus: HTMLInputElement | undefined;
  for (const input of oldNode.querySelectorAll<HTMLInputElement>(".table-filter")) {
    const next = Array.from(newNode.querySelectorAll<HTMLInputElement>(".table-filter"))
      .find((candidate) => candidate.placeholder === input.placeholder);
    if (!next) continue;
    if (next.value !== input.value) {
      next.value = input.value;
      next.dispatchEvent(new Event("input"));
    }
    if (input === document.activeElement) {
      refocus = next;
      next.setSelectionRange(input.selectionStart, input.selectionEnd, input.selectionDirection ?? "none");
    }
  }
  const details = Array.from(oldNode.querySelectorAll<HTMLDetailsElement>("details"), (node) => node.open);
  const scroll = Array.from(oldNode.querySelectorAll<HTMLElement>(".table-wrap"), (node) => [node.scrollLeft, node.scrollTop] as const);
  disposeScrollCues(oldNode);
  oldNode.replaceWith(newNode);
  if (refocus) refocus.focus({ preventScroll: true });
  else if (focusedColumn !== undefined) {
    newNode.querySelector<HTMLButtonElement>(`th:nth-child(${focusedColumn + 1})[aria-sort] button`)?.focus({ preventScroll: true });
  }
  newNode.querySelectorAll<HTMLDetailsElement>("details").forEach((node, index) => {
    if (details[index] !== undefined) node.open = details[index]!;
  });
  newNode.querySelectorAll<HTMLElement>(".table-wrap").forEach((node, index) => {
    const position = scroll[index];
    if (position) [node.scrollLeft, node.scrollTop] = position;
  });
}

/** Return the per-level analysis and its effective stock preview. */
function skillTargetData(skill: SkillcapeSkillAdvice, level: CapeTarget["level"], data: DashboardRenderData) {
  const result = data.analysis.findings.get(analysisGoalKey({ kind: "skill", skillId: skill.skillId }))?.result;
  const analysis = result?.kind === "skill" ? result.targets.find((target) => target.level === level) : undefined;
  return { analysis, stock: analysis?.stock ?? skill.targets.find((target) => target.level === level) };
}

/** Update actions without disturbing unrelated results or their focused controls. */
function updateAnalysisAction(oldAction: HTMLElement, goal: AnalysisGoal, context: string, data: DashboardRenderData): void {
  const replacement = buildAnalysisAction(data.analysis, goal, context);
  if (oldAction.outerHTML === replacement.outerHTML) return;
  const focused = oldAction.contains(document.activeElement);
  oldAction.replaceWith(replacement);
  if (focused) replacement.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
}

/** Reconcile one skill row, independently preserving both target and supply findings. */
function updateSkillRow(row: HTMLElement, skill: SkillcapeSkillAdvice, previous: SkillcapeSkillAdvice, oldData: DashboardRenderData, data: DashboardRenderData): void {
  const key = analysisGoalKey({ kind: "skill", skillId: skill.skillId });
  const results = row.querySelector<HTMLElement>("[data-skill-analysis-results]")!;
  const summary = row.querySelector("summary")!;
  const targets = CAPE_TARGET_LEVELS.map((level) => ({ level, ...skillTargetData(skill, level, data) }));
  const description = ` — ${targets.map(({ level, stock }) => `${level}: ${capeTargetStatus(skill, stock, data.phases.routes)}`).join(" · ")}`;
  const name = summary.querySelector("strong")!;
  setText(name, skill.skillName);
  if (name.nextSibling) setText(name.nextSibling, description);
  setBusy(results, !data.analysis.paused && activeAnalysisStatus(data.analysis, key) === "running");

  for (const { level, stock, analysis } of targets) {
    let target = Array.from(results.querySelectorAll<HTMLElement>("[data-skill-target]"))
      .find((node) => node.dataset.skillTarget === String(level))!;
    const oldTarget = skillTargetData(previous, level, oldData);
    if (!sameViewData({ stock, analysis, reached: skill.reached, locked: skill.locked,
      waiting: !stock && phaseIsPending(data.phases.routes) },
    { ...oldTarget, reached: previous.reached, locked: previous.locked,
      waiting: !oldTarget.stock && phaseIsPending(oldData.phases.routes) })) {
      const nextTarget = buildCapeTarget(skill, level, stock, analysis, data);
      if (sameViewData(
        [stock, skill.reached, skill.locked, !stock && phaseIsPending(data.phases.routes)],
        [oldTarget.stock, previous.reached, previous.locked, !oldTarget.stock && phaseIsPending(oldData.phases.routes)],
      )) {
        nextTarget.children[1]?.replaceWith(target.children[1]!);
      }
      const oldStretches = target.querySelector<HTMLElement>("[data-training-stretches]");
      const newStretches = nextTarget.querySelector<HTMLElement>("[data-training-stretches]");
      if (oldStretches && newStretches) {
        if (sameViewData(oldTarget.analysis?.stretches, analysis?.stretches)) {
          newStretches.replaceWith(oldStretches);
        } else {
          for (const [index, stretch] of (analysis?.stretches ?? []).entries()) {
            const oldIndex = oldTarget.analysis?.stretches.findIndex((entry) => entry.methodId === stretch.methodId) ?? -1;
            if (oldIndex !== index || !sameViewData(oldTarget.analysis?.stretches[oldIndex], stretch)) continue;
            const stretchKey = analysisGoalKey({ kind: "supplies", skillId: skill.skillId, level, methodId: stretch.methodId });
            const oldNode = Array.from(oldStretches.querySelectorAll<HTMLElement>("[data-training-stretch]"))
              .find((node) => node.dataset.trainingStretch === stretchKey);
            const newNode = Array.from(newStretches.querySelectorAll<HTMLElement>("[data-training-stretch]"))
              .find((node) => node.dataset.trainingStretch === stretchKey);
            if (oldNode && newNode) newNode.replaceWith(oldNode);
          }
        }
      }
      replaceResult(target, nextTarget);
      target = nextTarget;
    }
    for (const stretch of analysis?.stretches ?? []) {
      if (stretch.missing.length === 0 && stretch.missingGp <= 0) continue;
      const goal = { kind: "supplies", skillId: skill.skillId, level, methodId: stretch.methodId } as const;
      const supplyKey = analysisGoalKey(goal);
      const stretchNode = Array.from(target.querySelectorAll<HTMLElement>("[data-training-stretch]"))
        .find((node) => node.dataset.trainingStretch === supplyKey);
      if (!stretchNode) continue;
      const action = stretchNode.querySelector<HTMLElement>("[data-analysis-action]");
      if (action) updateAnalysisAction(action, goal, `${skill.skillName} level ${level}, ${stretch.name}`, data);
      const findings = stretchNode.querySelector<HTMLElement>("[data-supply-findings]");
      if (!findings) continue;
      const before = oldData.analysis.findings.get(supplyKey);
      const after = data.analysis.findings.get(supplyKey);
      const beforeComplete = before?.status === "complete";
      const afterComplete = after?.status === "complete";
      if (!sameViewData(before?.result, after?.result) || beforeComplete !== afterComplete) {
        replaceResult(findings, buildSupplyFindings(data, goal));
      } else {
        setBusy(findings, !data.analysis.paused && activeAnalysisStatus(data.analysis, supplyKey) === "running");
      }
    }
  }

  const goal = { kind: "skill", skillId: skill.skillId } as const;
  const action = Array.from(row.children).find((node) => node.hasAttribute("data-analysis-action")) as HTMLElement | undefined;
  const needsAction = !skill.locked && !skill.reached && !targets.every(({ stock }) => stock?.reached);
  if (action && needsAction) updateAnalysisAction(action, goal, skill.skillName, data);
  else if (action) action.remove();
  else if (needsAction) row.appendChild(buildAnalysisAction(data.analysis, goal, skill.skillName));
}

/** Update skill status and rows while leaving mastery and disclosure nodes intact. */
function updateSkills(panel: HTMLElement, oldData: DashboardRenderData, data: DashboardRenderData): void {
  const overview = panel.querySelector<HTMLElement>("[data-skill-overview]")!;
  setBusy(overview, data.phases.routes === "running");
  const oldStatus = overview.querySelector<HTMLElement>('[data-phase-status="routes"]');
  if (oldData.phases.routes !== data.phases.routes) {
    const nextStatus = buildPhaseStatus("routes", data.phases.routes);
    if (oldStatus && nextStatus) oldStatus.replaceWith(nextStatus);
    else if (oldStatus) oldStatus.remove();
    else if (nextStatus) overview.querySelector("[data-skill-target-count]")!.before(nextStatus);
  }
  const completed = data.skills.reduce((count, skill) =>
    count + (skill.locked || skill.reached ? CAPE_TARGET_LEVELS.length : skill.targets.length), 0);
  setText(overview.querySelector("[data-skill-target-count]")!,
    `${completed} of ${data.skills.length * CAPE_TARGET_LEVELS.length} targets evaluated, reached or locked`);
  const rows = new Map(Array.from(overview.querySelectorAll<HTMLElement>("[data-skill-row]"),
    (row) => [row.dataset.skillRow!, row]));
  const previous = new Map(oldData.skills.map((skill) => [skill.skillId, skill]));
  for (const skill of data.skills) {
    const row = rows.get(skill.skillId);
    const oldSkill = previous.get(skill.skillId);
    if (row && oldSkill) {
      updateSkillRow(row, skill, oldSkill, oldData, data);
      rows.delete(skill.skillId);
    } else {
      overview.appendChild(buildSkillcapeRow(skill, data));
    }
  }
  for (const row of rows.values()) {
    disposeScrollCues(row);
    row.remove();
  }
}

export interface RenderedDashboard {
  element: HTMLElement;
  activeTab: () => TabKey;
  selectTab: (tab: TabKey) => void;
  update: (next: DashboardRenderData) => void;
  dispose: () => void;
}

/** A suspended job is waiting, not doing work. Keep its actual cursor state in the worker envelope. */
function visibleDashboard(data: DashboardRenderData): DashboardRenderData {
  if (!data.analysis.paused) return data;
  const phases = { ...data.phases };
  for (const phase of OVERVIEW_PHASE_ORDER) {
    if (phases[phase] === "running") phases[phase] = "pending";
  }
  return { ...data, phases };
}

export function renderDashboard(
  initialData: DashboardRenderData,
  initialTab: TabKey = "roadmap",
  onSelectTab?: (tab: TabKey) => void
): RenderedDashboard {
  let data = visibleDashboard(initialData);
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
      // Save-specific exclusions stay open while the recommendation above them refreshes.
      const exclusions = data.snapshot.unavailableDetours;
      if (key === "roadmap" && !data.plan.isComplete && exclusions?.length) {
        panel.appendChild(el("details", { className: "skill-details" },
          el("summary", undefined, "Expansion shortcuts not compared"),
          el("p", { className: "muted" }, "These optional routes are not required for Base Game completion."),
          el("ul", undefined, ...exclusions.map(reason => el("li", undefined, reason))),
        ));
      }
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
      el("span", { className: "badge", "data-tab-count": "" }, String(spec.count)),
      el("span", { "data-tab-indicator": "" })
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

  /** Update counts and expose activity on its tab even while its panel is detached. */
  const updateTabs = () => {
    const roadmap = data.phases.roadmap;
    const counts: Record<TabKey, string> = {
      roadmap: phaseIsPending(roadmap) ? "Waiting" : String(data.plan.unlockRoadmap?.length ?? 0),
      skills: String(data.plan.skillMasteryPlans.length),
      items: String(data.plan.itemDemandRows?.length ?? 0),
      combat: String(data.plan.combatXpDetail?.xpSegments.length ?? 0),
      monsters: String(data.plan.monsterRows?.length ?? 0),
      pets: String(data.plan.petRows?.length ?? 0),
      bank: String(data.bankAdvice.tokenSources.length),
    };
    const phases: Partial<Record<TabKey, OverviewPhase>> = {
      roadmap: "roadmap", skills: "routes", items: "gp", pets: "pets",
    };
    for (const [key, button] of buttons) {
      setText(button.querySelector("[data-tab-count]")!, counts[key]);
      const indicator = button.querySelector<HTMLElement>("[data-tab-indicator]")!;
      const phase = phases[key];
      const petProgress = key === "pets" ? data.plan.categories.find((category) => category.key === "pets") : undefined;
      const allPets = Boolean(petProgress && petProgress.maximum > 0 && petProgress.current >= petProgress.maximum);
      const active = phase !== undefined && data.phases[phase] === "running" && !allPets;
      const label = active ? OVERVIEW_PHASE_LABELS[phase].running : "";
      if (indicator.dataset.label !== label) {
        indicator.replaceChildren(...(active ? [
          el("span", { className: "section-spinner", "aria-hidden": "true" }),
          el("span", { className: "sr-only" }, label),
        ] : []));
        indicator.dataset.label = label;
      }
    }
  };

  root.append(tabList, panelHost);
  updateTabs();
  selectTab(currentTab, false);

  /** Refresh only already-built mutable sections, never selecting or eagerly building tabs. */
  const update = (next: DashboardRenderData) => {
    const oldData = data;
    data = visibleDashboard(next);
    const summary = root.querySelector<HTMLElement>(".summary-panel")!;
    updateOverviewStatus(summary.querySelector<HTMLElement>("[data-overview-status]")!, data.phases);
    if (oldData.plan !== data.plan || oldData.snapshot !== data.snapshot) {
      if (!sameViewData(summaryFields(oldData), summaryFields(data))) {
        replaceResult(summary.querySelector<HTMLElement>("[data-cape-summary]")!, buildSummaryBody(data));
      }
    }
    updateTabs();

    const roadmap = builtPanels.get("roadmap");
    if (roadmap && (oldData.phases.roadmap !== data.phases.roadmap || !sameViewData(
      [capeStatus(oldData.plan), oldData.plan.bestLongTermUnlock, oldData.plan.bestRoiUnlock, oldData.plan.unlockRoadmap, oldData.plan.runnerUpUnlocks, oldData.plan.assumptionsNote],
      [capeStatus(data.plan), data.plan.bestLongTermUnlock, data.plan.bestRoiUnlock, data.plan.unlockRoadmap, data.plan.runnerUpUnlocks, data.plan.assumptionsNote],
    ))) {
      replaceResult(roadmap.firstElementChild as HTMLElement, buildRoadmapTab(data));
    }

    const items = builtPanels.get("items");
    if (items && (oldData.phases.gp !== data.phases.gp || !sameViewData(oldData.plan.gpComparison, data.plan.gpComparison)
      || !sameViewData(oldData.plan.economySummary?.currentGpMethod, data.plan.economySummary?.currentGpMethod))) {
      replaceResult(items.querySelector<HTMLElement>("[data-gp-advice]")!, buildGpSection(data));
    }
    if (items && !sameViewData(oldData.plan.caveFishDiscovery, data.plan.caveFishDiscovery)) {
      const existing = items.querySelector<HTMLElement>("[data-cave-fish-discovery]");
      const next = buildCaveFishDiscovery(data.plan);
      if (existing && next) {
        replaceResult(existing, next);
      } else if (existing) {
        existing.remove();
      } else if (next) {
        const details = items.querySelector<HTMLElement>("[data-item-details]");
        if (details) items.insertBefore(next, details);
        else items.appendChild(next);
      }
    }
    if (items && !sameViewData(
      [capeStatus(oldData.plan), oldData.plan.categories, oldData.plan.economySummary, oldData.plan.itemDemandRows],
      [capeStatus(data.plan), data.plan.categories, data.plan.economySummary, data.plan.itemDemandRows],
    )) {
      replaceResult(items.querySelector<HTMLElement>("[data-item-details]")!, buildItemDetails(data));
    }
    const combat = builtPanels.get("combat");
    if (combat && !sameViewData(
      [capeStatus(oldData.plan), oldData.plan.combatSummary, oldData.plan.combatXpDetail, oldData.plan.grindCreditDetail],
      [capeStatus(data.plan), data.plan.combatSummary, data.plan.combatXpDetail, data.plan.grindCreditDetail],
    )) {
      replaceResult(combat.firstElementChild as HTMLElement, buildCombatTab(data));
    }
    const pets = builtPanels.get("pets");
    let petWrap = pets?.firstElementChild as HTMLElement | undefined;
    if (petWrap && !sameViewData(oldData.plan.petRows, data.plan.petRows)) {
      const nextPets = buildPetsTab(data);
      const oldContent = petContents.get(petWrap)?.content;
      replaceResult(petWrap, nextPets);
      if (oldContent) disposeScrollCues(oldContent);
      petWrap = nextPets;
    }
    const petState = petWrap && petContents.get(petWrap);
    const petAdvice = petState?.content.querySelector<HTMLElement>("[data-pet-advice]");
    if (petWrap && petState && petAdvice) {
      const progress = data.plan.categories.find((category) => category.key === "pets");
      const previous = oldData.plan.categories.find((category) => category.key === "pets");
      const allUnlocked = Boolean(progress && progress.maximum > 0 && progress.current >= progress.maximum);
      const wasUnlocked = Boolean(previous && previous.maximum > 0 && previous.current >= previous.maximum);
      if (allUnlocked !== wasUnlocked) petWrap.replaceChildren(allUnlocked ? petState.message : petState.content);
      if (allUnlocked !== wasUnlocked || (!allUnlocked && (oldData.phases.pets !== data.phases.pets
        || !sameViewData(oldData.plan.petFarms, data.plan.petFarms)))) {
        replaceResult(petAdvice, buildPetAdvice(data.plan, allUnlocked ? "complete" : data.phases.pets));
      }
    }

    const skills = builtPanels.get("skills");
    if (skills) updateSkills(skills, oldData, data);

    const bank = builtPanels.get("bank");
    if (bank && !sameViewData(oldData.bankAdvice, data.bankAdvice)) {
      const before = oldData.bankAdvice;
      const after = data.bankAdvice;
      const headerChanged = !sameViewData(
        [before.current, before.recommended, before.nextShopSlot, before.nextAbyssalShopSlot],
        [after.current, after.recommended, after.nextShopSlot, after.nextAbyssalShopSlot],
      );
      const completedChanged = !sameViewData(before.completedSources, after.completedSources);
      if (headerChanged || completedChanged) {
        const replacement = buildBankTab(after);
        if (headerChanged) replaceResult(bank.querySelector<HTMLElement>("[data-bank-header]")!,
          replacement.querySelector<HTMLElement>("[data-bank-header]")!);
        if (completedChanged) replaceResult(bank.querySelector<HTMLElement>("[data-bank-completed]")!,
          replacement.querySelector<HTMLElement>("[data-bank-completed]")!);
        disposeScrollCues(replacement);
      }
      if (!sameViewData(before.tokenSources, after.tokenSources)) {
        const sources = bank.querySelector<HTMLElement>("[data-bank-sources]")!;
        bankTableUpdates.get(sources)!(after.tokenSources);
      }
    }
  };

  return {
    element: root,
    activeTab: () => currentTab,
    selectTab,
    update,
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
      const pets = builtPanels.get("pets")?.firstElementChild as HTMLElement | undefined;
      const cachedPetContent = pets && petContents.get(pets)?.content;
      if (cachedPetContent) disposeScrollCues(cachedPetContent);
      builtPanels.clear();
    },
  };
}
