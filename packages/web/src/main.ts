import type {
  CompletionEstimatePlan,
  EstimatorConfig,
  HintMetric,
  SimulationFidelity,
} from "@melvor-idle-mods/estimator-core";
import { CATALOG_URL as defaultCatalogUrl } from "./save/catalog-url.ts";
import { el, type FilterableTableState } from "./ui/dom.ts";
import { renderDashboard, type DashboardRenderData, type TabKey } from "./ui/views.ts";
import type {
  CompleteMessage,
  SkillRoutesMessage,
  WorkerRequest,
  WorkerResponse,
} from "./worker/protocol.ts";

export interface WorkerLike {
  postMessage: (msg: WorkerRequest) => void;
  terminate: () => void;
  onmessage: ((ev: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((ev: ErrorEvent) => void) | null;
}

export interface MountAppOptions {
  catalogUrl?: string;
  createWorker?: () => WorkerLike;
}

/** The payload a completed estimate keeps, so a deep search can re-render it with one skill replaced. */
type CompletedPayload = Pick<CompleteMessage, "plan" | "snapshot" | "bankAdvice" | "names">;
type RenderSettings = Pick<
  DashboardRenderData,
  "dailyUptimeHours" | "searchBudgetMs" | "petsTableState" | "openSkillDisclosures"
>;

const STOPPED_PHASE_NAMES = [
  ["gp", "GP comparison"],
  ["pets", "pet farms"],
  ["routes", "Skillcape routes"],
  ["max", "Max Skillcape"],
] as const;

function completionStatus(plan: CompletionEstimatePlan): string {
  const stopped = STOPPED_PHASE_NAMES
    .filter(([key]) => plan.searchTimings?.[key].stopped)
    .map(([, name]) => name);
  return stopped.length > 0
    ? `Plan ready; search budget reached for ${stopped.join(", ")}.`
    : "Plan complete.";
}

function defaultCreateWorker(): WorkerLike {
  return new Worker(new URL("./worker/sim.worker.ts", import.meta.url), {
    type: "module",
  }) as unknown as WorkerLike;
}

export function mountApp(root: HTMLElement, options: MountAppOptions = {}): void {
  const catalogUrl = options.catalogUrl ?? defaultCatalogUrl;
  const createWorker = options.createWorker ?? defaultCreateWorker;

  const fileInput = el("input", {
    type: "file",
    id: "save-file",
    accept: ".txt,.save,.melvor,text/plain",
  });
  const runButton = el("button", { id: "run", type: "button" }, "Estimate");
  const cancelButton = el(
    "button",
    { id: "cancel", type: "button", className: "btn-secondary", hidden: true },
    "Cancel"
  );
  const fidelitySelect = el(
    "select",
    { id: "fidelity" },
    el("option", { value: "full", selected: true }, "Full"),
    el("option", { value: "auto" }, "Auto"),
    el("option", { value: "fast" }, "Fast")
  );
  const searchBudgetSelect = el(
    "select",
    { id: "search-budget", "aria-describedby": "search-budget-help" },
    el("option", { value: "60000", selected: true }, "60 seconds"),
    el("option", { value: "30000" }, "30 seconds"),
    el("option", { value: "15000" }, "15 seconds"),
    el("option", { value: "" }, "No limit")
  );
  // Remove this control and routeDetours once the timing report measures detours under one minute.
  const routeDetoursInput = el("input", { id: "route-detours", type: "checkbox", checked: true });
  const uptimeInput = el("input", {
    type: "number",
    id: "uptime",
    value: "24",
    min: "1",
    max: "24",
    step: "1",
    inputmode: "numeric",
    className: "input-uptime",
  });
  const metricSelect = el(
    "select",
    { id: "metric" },
    el("option", { value: "netTimeSaved", selected: true }, "Net time saved"),
    el("option", { value: "roi" }, "ROI")
  );
  const textArea = el("textarea", {
    id: "save-text",
    rows: "3",
    placeholder: "Paste exported Melvor Idle v1.3.1 save string here, or drop a save file onto this box…",
    "aria-label": "Exported Melvor Idle save string",
    className: "save-textarea",
    spellcheck: "false",
  });
  const loadedFilePill = el("div", { className: "loaded-file-pill", hidden: true });
  const statusEl = el(
    "p",
    { className: "status", id: "status", role: "status", "aria-live": "polite" },
    "Upload or paste an exported Melvor Idle v1.3.1 save string to begin."
  );
  const outputEl = el("div", { id: "output" });

  const fileField = el(
    "label",
    { for: "save-file", className: "file-field" },
    el("span", { className: "file-field-label" }, "Save file"),
    fileInput
  );
  const textAreaLabel = el(
    "label",
    { for: "save-text", className: "sr-only" },
    "Exported Melvor Idle save string"
  );
  const controlsPanel = el(
    "details",
    { className: "controls-panel", open: true },
    el("summary", { className: "controls-toggle" }, "Save & settings"),
    el(
      "div",
      { className: "controls" },
      fileField,
      runButton,
      el("label", { className: "setting-field" }, "Fidelity", fidelitySelect),
      el("label", { className: "setting-field" }, "Uptime (h/day)", uptimeInput),
      el("label", { className: "setting-field" }, "Roadmap metric", metricSelect),
      el("label", { className: "setting-field", for: "search-budget" },
        "Search budget per phase", searchBudgetSelect
      ),
      el("label", { className: "setting-field", for: "route-detours" },
        "Include unlock detours in Skillcape routes", routeDetoursInput
      )
    ),
    el("p", { id: "search-budget-help", className: "muted" },
      "Each search phase (GP comparison, pets, Skillcape routes, Max Skillcape) and each press of a skill's button runs up to this much working time. Simulation detail is set separately."
    ),
    loadedFilePill,
    textAreaLabel,
    textArea
  );

  const header = el(
    "header",
    undefined,
    el("h1", undefined, "Cape of Completion Estimator"),
    el(
      "p",
      { className: "privacy-note muted" },
      "Runs 100% locally in your browser — your save file never leaves your device."
    ),
    statusEl,
    cancelButton,
    controlsPanel
  );

  root.replaceChildren(header, outputEl);

  let runToken = 0;
  let activeWorker: WorkerLike | null = null;
  let uploadedSaveText: string | null = null;
  let uploadedFileName: string | null = null;
  let activeTab: TabKey = "roadmap";
  let hasCollapsedForResults = false;
  let disposeActiveDashboard: (() => void) | null = null;
  /** Settings the current estimate was submitted with; every render of it uses the same. */
  let renderSettings: RenderSettings = {
    dailyUptimeHours: 24,
    searchBudgetMs: undefined,
    petsTableState: { filter: "", descending: false },
  };
  /** The completed estimate that deep searches run against; one skill row at a time is replaced. */
  let completed: CompletedPayload | undefined;
  let pausedSummary: NonNullable<CompletionEstimatePlan["skillcapes"]>["skills"][number] | undefined;
  let pausedBy: SkillRoutesMessage["pausedBy"];
  let deepSearchRunning = false;

  function clearUploadedFile(): void {
    uploadedSaveText = null;
    uploadedFileName = null;
    loadedFilePill.hidden = true;
    loadedFilePill.replaceChildren();
  }

  function setUploadedFile(name: string, content: string): void {
    uploadedSaveText = content.trim();
    uploadedFileName = name;
    textArea.value = "";
    const clearBtn = el("button", { type: "button", className: "btn-link" }, "Clear");
    clearBtn.addEventListener("click", () => {
      clearUploadedFile();
      statusEl.textContent = "Cleared loaded file.";
    });
    loadedFilePill.replaceChildren(
      el(
        "span",
        { className: "loaded-file-name" },
        `Loaded file: ${name} (${(uploadedSaveText.length / 1024).toFixed(1)} KB)`
      ),
      clearBtn
    );
    loadedFilePill.hidden = false;
    statusEl.textContent = `Loaded ${name}. Click Estimate to run.`;
  }

  function currentConfig(): EstimatorConfig {
    const uptime = Number(uptimeInput.value);
    return {
      enabled: true,
      allowManualBossClears: true,
      routeDetours: routeDetoursInput.checked,
      dailyUptimeHours: Number.isFinite(uptime) && uptime > 0 ? Math.min(24, uptime) : 24,
      defaultHintMetric: metricSelect.value as HintMetric,
      roadmapOrder: metricSelect.value as HintMetric,
      simulationFidelity: fidelitySelect.value as SimulationFidelity,
      ...(searchBudgetSelect.value
        ? { searchBudgetMs: Number(searchBudgetSelect.value) }
        : {}),
    };
  }

  function setBusy(busy: boolean): void {
    runButton.disabled = busy;
    cancelButton.hidden = !busy;
  }

  /** A deep search keeps the rendered plan; only its buttons lock while the worker searches. */
  function setDeepSearchBusy(busy: boolean): void {
    deepSearchRunning = busy;
    setBusy(busy);
    for (const button of outputEl.querySelectorAll<HTMLButtonElement>(
      "button[data-deep-search], button[data-deep-resume]"
    )) {
      button.disabled = busy;
    }
  }

  function stopWorker(): void {
    if (activeWorker) {
      activeWorker.onmessage = null;
      activeWorker.onerror = null;
      activeWorker.terminate();
      activeWorker = null;
    }
  }

  function clearDashboard(): void {
    if (disposeActiveDashboard) {
      disposeActiveDashboard();
      disposeActiveDashboard = null;
    }
  }

  function showError(message: string): void {
    controlsPanel.open = true;
    clearDashboard();
    outputEl.replaceChildren(el("div", { className: "error", role: "alert" }, message));
    statusEl.textContent = "Could not estimate the save.";
  }

  function renderResults(data: DashboardRenderData): void {
    const scrollY = window.scrollY;
    if (!hasCollapsedForResults) {
      controlsPanel.open = false;
      hasCollapsedForResults = true;
    }
    clearDashboard();
    const rendered = renderDashboard(data, activeTab, (tab) => {
      activeTab = tab;
    });
    disposeActiveDashboard = rendered.dispose;
    outputEl.replaceChildren(rendered.element);
    window.scrollTo({ top: scrollY });
  }

  const skillcapeActions: NonNullable<DashboardRenderData["skillcapeActions"]> = {
    search(skillId) {
      const row = completed?.plan.skillcapes?.skills.find((skill) => skill.skillId === skillId);
      if (row) beginDeepSearch({ type: "skillRoutes", skillId }, row.skillName);
    },
    resume() {
      const paused = completed?.plan.skillcapes?.skills.find((skill) => skill.deepSearch === "paused");
      if (paused) beginDeepSearch({ type: "resumeSkillRoutes" }, paused.skillName);
    },
    get busy() {
      return deepSearchRunning;
    },
    get pausedBy() {
      return pausedBy;
    },
  };

  function renderPlan(payload: CompletedPayload): void {
    renderResults({ ...payload, ...renderSettings, skillcapeActions });
  }

  function beginDeepSearch(
    request: { type: "skillRoutes"; skillId: string } | { type: "resumeSkillRoutes" },
    skillName: string
  ): void {
    setDeepSearchBusy(true);
    statusEl.textContent = `Searching routes for ${skillName}…`;
    activeWorker!.postMessage({ ...request, id: runToken });
  }

  function startEstimate(rawSave: string): void {
    const token = ++runToken;
    const config = currentConfig();
    const { dailyUptimeHours, searchBudgetMs } = config;
    renderSettings = {
      dailyUptimeHours,
      searchBudgetMs,
      petsTableState: { filter: "", descending: false } as FilterableTableState,
      openSkillDisclosures: new Set(),
    };
    completed = undefined;
    pausedSummary = undefined;
    pausedBy = undefined;
    deepSearchRunning = false;
    stopWorker();
    hasCollapsedForResults = false;
    setBusy(true);
    clearDashboard();
    outputEl.replaceChildren();
    statusEl.textContent = "Starting background simulation…";

    let worker: WorkerLike;
    try {
      worker = createWorker();
    } catch (err) {
      setBusy(false);
      showError(
        `Could not start simulation worker: ${err instanceof Error ? err.message : String(err)}`
      );
      return;
    }

    activeWorker = worker;
    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const msg = ev.data;
      if (!msg || msg.id !== token || token !== runToken) return;

      if (msg.type === "stage") {
        statusEl.textContent = msg.message;
        return;
      }
      if (msg.type === "baseline") {
        renderPlan(msg);
        statusEl.textContent = "Baseline ready; evaluating unlock roadmap and current-save advice…";
        return;
      }
      if (msg.type === "complete") {
        completed = msg;
        renderPlan(msg);
        statusEl.textContent = completionStatus(msg.plan);
        setBusy(false);
        return;
      }
      if (msg.type === "skillRoutes") {
        setDeepSearchBusy(false);
        const { plan } = completed!;
        const skillcapes = plan.skillcapes!;
        let nextPausedSummary: typeof pausedSummary;
        const skills = skillcapes.skills.map((row) => {
          if (row.skillId === msg.skill.skillId) {
            if (msg.status === "paused") {
              nextPausedSummary = row.deepSearch === "paused" ? pausedSummary : row;
            }
            return msg.skill;
          }
          // Starting a different skill discards the old continuation in the worker.
          return row.deepSearch === "paused" ? pausedSummary! : row;
        });
        pausedSummary = nextPausedSummary;
        pausedBy = msg.pausedBy;
        completed = { ...completed!, plan: { ...plan, skillcapes: { ...skillcapes, skills } } };
        statusEl.textContent = msg.status === "complete"
          ? `${msg.skill.skillName} routes ready.`
          : `${msg.skill.skillName} search paused${pausedBy === "cancel" ? "" : " at the time limit"}. Keep searching to continue.`;
        renderPlan(completed);
        return;
      }
      if (msg.type === "error") {
        setDeepSearchBusy(false);
        showError(msg.message);
      }
    };

    worker.onerror = (ev: ErrorEvent) => {
      if (token !== runToken) return;
      showError(ev.message || "Unexpected worker error.");
      setBusy(false);
      stopWorker();
    };

    worker.postMessage({
      type: "run",
      id: token,
      rawSave,
      config,
      catalogUrl,
    });
  }

  function loadFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (!text.trim()) {
        statusEl.textContent = `File ${file.name} was empty.`;
        return;
      }
      setUploadedFile(file.name, text);
    };
    reader.onerror = () => {
      showError(`Failed to read file ${file.name}.`);
    };
    reader.readAsText(file);
  }

  textArea.addEventListener("input", () => {
    if (textArea.value.trim().length > 0 && uploadedFileName) {
      clearUploadedFile();
    }
  });

  textArea.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    textArea.classList.add("drag-over");
  });
  textArea.addEventListener("dragleave", () => {
    textArea.classList.remove("drag-over");
  });
  textArea.addEventListener("drop", (ev) => {
    ev.preventDefault();
    textArea.classList.remove("drag-over");
    const file = ev.dataTransfer?.files?.[0];
    if (file) loadFile(file);
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    loadFile(file);
  });

  runButton.addEventListener("click", () => {
    const raw = textArea.value.trim() || uploadedSaveText || "";
    if (!raw) {
      statusEl.textContent = "Paste a save string or choose a file first.";
      return;
    }
    startEstimate(raw);
  });

  cancelButton.addEventListener("click", () => {
    if (deepSearchRunning) {
      // The paused search stays in the worker for Keep searching; the plan on screen stays too.
      activeWorker!.postMessage({ type: "pauseSkillRoutes", id: runToken });
      return;
    }
    runToken += 1;
    stopWorker();
    setBusy(false);
    statusEl.textContent = "Estimation cancelled.";
  });
}

if (typeof document !== "undefined") {
  const rootEl = document.getElementById("root");
  if (rootEl) {
    mountApp(rootEl);
  }
}
