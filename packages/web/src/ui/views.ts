import type { CompletionEstimatePlan } from "@melvor-idle-mods/estimator-core";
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
} from "./dom.ts";

export interface DashboardRenderData {
  plan: CompletionEstimatePlan;
  snapshot: SnapshotSummary;
  bankAdvice: BankSlotRecommendation;
  names: DisplayNameMaps;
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

function buildSkillsTab(data: DashboardRenderData): HTMLElement {
  const { plan } = data;
  const wrap = el("div", { className: "tab-content" });
  if (plan.skillMasteryPlans.length === 0) {
    wrap.appendChild(el("p", { className: "muted" }, "No remaining skill or mastery work."));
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
      { className: "skill-details" },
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

function buildPetsTab(data: DashboardRenderData): HTMLElement {
  const { plan } = data;
  const rows = (plan.petRows ?? []).map((row) => ({
    cells: [
      row.petName,
      row.sourceKind,
      fmt(row.expectedHours, 2),
      fmt(row.p50Hours, 2),
      fmt(row.p90Hours, 2),
      fmt(row.wallHours, 2),
    ],
  }));
  return el(
    "div",
    { className: "tab-content" },
    el(
      "p",
      { className: "muted" },
      "Passive pets (Township and Farming) contribute wall hours only, so row active hours can be below the total RNG range."
    ),
    createFilterableTable({
      headers: ["Pet", "Source", "Expected h", "P50 h", "P90 h", "Wall h"],
      rows,
      placeholder: "Filter pets or sources…",
      emptyMessage: "All base-game pets unlocked.",
      numericCols: [2, 3, 4, 5],
    })
  );
}

function buildGpAdvice(eco: NonNullable<CompletionEstimatePlan["economySummary"]>): HTMLElement {
  const method = eco.currentGpMethod;
  const methodCard = el(
    "div",
    { className: "card rec-card" },
    el("span", { className: "label" }, "Best GP method now"),
    el("div", { className: "value" }, method ? method.name : "No modeled method available"),
    el(
      "p",
      undefined,
      method
        ? `~${fmt(method.gpPerHour, 0)} GP/h at your current levels (modeled).`
        : "None of the modeled methods is reachable at your current levels."
    ),
    ...(method?.setup ?? []).map((step) => el("p", { className: "muted" }, `Setup: ${step}`))
  );
  const row = el("div", { className: "rec-grid" }, methodCard);

  const advice = eco.townHallAdvice;
  if (!advice) return row;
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

function buildItemsTab(data: DashboardRenderData): HTMLElement {
  const { plan, names } = data;
  const wrap = el("div", { className: "tab-content" });
  const eco = plan.economySummary;
  if (eco) {
    wrap.appendChild(buildGpAdvice(eco));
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
      disposeScrollCues(root);
      for (const panel of builtPanels.values()) {
        disposeScrollCues(panel);
      }
      builtPanels.clear();
    },
  };
}
