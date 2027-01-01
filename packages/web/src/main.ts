import type {
  AnalysisGoal,
  EstimatorConfig,
  HintMetric,
  OverviewResult,
  SimulationFidelity,
} from "@melvor-idle-mods/estimator-core";
import { CATALOG_URL as defaultCatalogUrl } from "./save/catalog-url.ts";
import { el } from "./ui/dom.ts";
import {
  overviewStatusText,
  renderDashboard,
  type AnalysisFinding,
  type DashboardAnalysis,
  type DashboardRenderData,
  type RenderedDashboard,
  type TabKey,
} from "./ui/views.ts";
import {
  analysisGoalKey,
  decodeAnalysisResult,
  SIMULATION_LIMIT_MS,
  type CompleteMessage,
  type WorkerRequest,
  type WorkerResponse,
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

type EstimatePayload = Pick<CompleteMessage, "plan" | "skills" | "phases" | "snapshot" | "bankAdvice" | "names">;
type RenderSettings = Pick<DashboardRenderData, "dailyUptimeHours" | "petsTableState" | "openSkillDisclosures">;
type ActiveAnalysis = NonNullable<DashboardAnalysis["active"]> & {
  op: number;
  revision?: number;
  round?: number;
};

const RUN_AGAIN = "Run Estimate again to start a new search.";

function settlePhase(phase: OverviewResult["phases"][keyof OverviewResult["phases"]]) {
  return phase === "running" ? "partial" : phase === "pending" ? "notRun" : phase;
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
  const pauseButton = el(
    "button",
    { id: "pause", type: "button", className: "btn-secondary", hidden: true },
    "Pause"
  );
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
      el("label", { className: "setting-field" }, "Roadmap metric", metricSelect)
    ),
    el("p", { className: "muted" },
      "Recommendations update as the search continues. Pause at any time or switch tabs to pause automatically."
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
    el(
      "div",
      { className: "controls scope-notice" },
      el("span", { className: "muted" }, "Only Base Game goals count toward completion. Eligible expansion bonuses can help."),
      ...["Throne of the Herald", "Atlas of Discovery", "Into the Abyss"].map((expansion) =>
        el("button", { type: "button", className: "btn-secondary", disabled: true }, expansion)
      )
    ),
    statusEl,
    pauseButton,
    cancelButton,
    controlsPanel
  );

  root.replaceChildren(header, outputEl);

  let runToken = 0;
  let operation = 0;
  let activeWorker: WorkerLike | null = null;
  let uploadedSaveText: string | null = null;
  let uploadedFileName: string | null = null;
  let fileSelection = 0;
  let activeTab: TabKey = "roadmap";
  let dashboard: RenderedDashboard | undefined;
  /** Settings the current estimate was submitted with; every render of it uses the same. */
  let renderSettings: RenderSettings = { dailyUptimeHours: 24 };
  let estimate: EstimatePayload | undefined;
  let activeAnalysis: ActiveAnalysis | undefined;
  let findings: ReadonlyMap<string, AnalysisFinding> = new Map();
  let watchdog: number | undefined;
  let deadlineEpochMs: number | undefined;
  let overviewRunning = false;
  let simulationStarted = false;
  let manuallyPaused = false;
  let suspended = false;
  let workStatus = "";

  function clearUploadedFile(): void {
    uploadedSaveText = null;
    uploadedFileName = null;
    loadedFilePill.hidden = true;
    loadedFilePill.replaceChildren();
  }

  function setUploadedFile(name: string, content: string): void {
    resetEstimate();
    uploadedSaveText = content.trim();
    uploadedFileName = name;
    textArea.value = "";
    const clearBtn = el("button", { type: "button", className: "btn-link" }, "Clear");
    clearBtn.addEventListener("click", () => {
      fileSelection++;
      clearUploadedFile();
      resetEstimate();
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
      dailyUptimeHours: Number.isFinite(uptime) && uptime > 0 ? Math.min(24, uptime) : 24,
      defaultHintMetric: metricSelect.value as HintMetric,
      roadmapOrder: metricSelect.value as HintMetric,
      simulationFidelity: fidelitySelect.value as SimulationFidelity,
    };
  }

  function busy(): boolean {
    return overviewRunning || activeAnalysis?.status === "running";
  }

  function showStatus(message: string): void {
    workStatus = message;
    const visible = suspended
      ? manuallyPaused ? "Search paused." : "Search paused while this tab is hidden."
      : message;
    if (statusEl.textContent !== visible) statusEl.textContent = visible;
  }

  function syncSuspension(): void {
    const paused = busy() && (manuallyPaused || document.hidden);
    if (paused === suspended) return;
    suspended = paused;
    activeWorker?.postMessage({ type: "suspend", id: runToken, paused });
    pauseButton.textContent = paused ? "Resume" : "Pause";
    if (paused) {
      root.dataset.paused = "true";
      clearWatchdog();
    } else {
      delete root.dataset.paused;
      if (busy() && simulationStarted) armWatchdog();
    }
    showStatus(workStatus);
    renderPlan();
  }

  function updateControls(): void {
    const running = busy();
    runButton.disabled = running;
    pauseButton.hidden = cancelButton.hidden = !running;
    cancelButton.disabled = false;
    if (running) {
      document.addEventListener("visibilitychange", syncSuspension);
    } else {
      document.removeEventListener("visibilitychange", syncSuspension);
      manuallyPaused = false;
      clearWatchdog();
    }
    syncSuspension();
  }

  function clearWatchdog(): void {
    clearTimeout(watchdog);
    watchdog = undefined;
    deadlineEpochMs = undefined;
  }

  function stopWorker(): void {
    clearWatchdog();
    if (activeWorker) {
      activeWorker.onmessage = null;
      activeWorker.onerror = null;
      activeWorker.terminate();
      activeWorker = null;
    }
  }

  function clearDashboard(): void {
    dashboard?.dispose();
    dashboard = undefined;
  }

  function showError(message: string): void {
    controlsPanel.open = true;
    clearDashboard();
    outputEl.replaceChildren(el("div", { className: "error", role: "alert" }, message));
    statusEl.textContent = "Could not estimate the save.";
  }

  function renderResults(data: DashboardRenderData): void {
    if (dashboard) {
      dashboard.update(data);
      return;
    }
    const scrollY = window.scrollY;
    controlsPanel.open = false;
    dashboard = renderDashboard(data, activeTab, (tab) => {
      activeTab = tab;
    });
    outputEl.replaceChildren(dashboard.element);
    window.scrollTo({ top: scrollY });
  }

  function publishesAnalysis(): boolean {
    return activeWorker !== null && !suspended && estimate?.phases.methods === "complete";
  }

  function renderPlan(): void {
    if (!estimate) return;
    renderResults({
      ...estimate,
      ...renderSettings,
      analysis: {
        enabled: publishesAnalysis(),
        paused: suspended,
        active: activeAnalysis,
        findings,
        analyze: (goal) => beginAnalysis("analyze", goal),
        resume() {
          if (activeAnalysis?.status === "paused") beginAnalysis("resume", activeAnalysis.goal);
        },
      },
    });
  }

  function setFinding(key: string, finding: AnalysisFinding): void {
    findings = new Map(findings).set(key, finding);
  }

  function resetEstimate(): void {
    runToken++;
    stopWorker();
    estimate = undefined;
    activeAnalysis = undefined;
    findings = new Map();
    overviewRunning = false;
    simulationStarted = false;
    updateControls();
    clearDashboard();
    outputEl.replaceChildren();
  }

  function abandonAnalysis(error?: string): void {
    if (!activeAnalysis) return;
    const key = analysisGoalKey(activeAnalysis.goal);
    setFinding(key, {
      status: error ? "error" : "incomplete",
      result: findings.get(key)?.result,
      error,
    });
    activeAnalysis = undefined;
  }

  function settleRetained(message: string, error?: string): void {
    stopWorker();
    abandonAnalysis(error);
    const interrupted = overviewRunning;
    overviewRunning = false;
    updateControls();
    if (!estimate) {
      showError(message);
      return;
    }
    if (interrupted) {
      const { plan, phases } = estimate;
      estimate = {
        ...estimate,
        phases: {
          roadmap: settlePhase(phases.roadmap),
          methods: settlePhase(phases.methods),
          gp: settlePhase(phases.gp),
          pets: settlePhase(phases.pets),
          routes: settlePhase(phases.routes),
        },
        plan: { ...plan, unlocksPending: false, advicePending: false },
      };
    }
    renderPlan();
    showStatus(message);
  }

  function workerStalled(): void {
    const message = estimate
      ? "The simulation worker stopped responding. Results are incomplete."
      : "The simulation worker stopped responding before the estimate was ready.";
    settleRetained(`${message} ${RUN_AGAIN}`);
  }

  function armWatchdog(deadline = Date.now() + SIMULATION_LIMIT_MS): void {
    if (suspended || !busy()) return;
    clearWatchdog();
    deadlineEpochMs = deadline;
    const expire = () => {
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        watchdog = window.setTimeout(expire, remaining);
      } else {
        workerStalled();
      }
    };
    expire();
  }

  function showOverviewProgress(): void {
    if (estimate && activeAnalysis?.status !== "running") showStatus(overviewStatusText(estimate.phases));
  }

  function analysisLabel(goal: AnalysisGoal): string {
    if (goal.kind === "supplies") return "Supply search";
    const skill = estimate?.skills.find(({ skillId }) => skillId === goal.skillId);
    return `${skill?.skillName ?? goal.skillId} analysis`;
  }

  function beginAnalysis(type: "analyze" | "resume", goal: AnalysisGoal): void {
    const worker = activeWorker;
    if (!worker || !publishesAnalysis() || activeAnalysis?.status === "running") return;
    const key = analysisGoalKey(goal);
    if (activeAnalysis && analysisGoalKey(activeAnalysis.goal) !== key) abandonAnalysis();
    const op = ++operation;
    activeAnalysis = { goal, op, status: "running" };
    setFinding(key, { status: "running", result: findings.get(key)?.result });
    updateControls();
    showStatus(`${analysisLabel(goal)} running…`);
    armWatchdog();
    const request = { id: runToken, op };
    worker.postMessage(type === "analyze" ? { ...request, type, goal } : { ...request, type });
    renderPlan();
  }

  function startEstimate(rawSave: string): void {
    resetEstimate();
    const token = runToken;
    const config = currentConfig();
    renderSettings = {
      dailyUptimeHours: config.dailyUptimeHours,
      petsTableState: { filter: "", descending: false },
      openSkillDisclosures: new Set(),
    };
    overviewRunning = true;
    showStatus("Starting background simulation…");

    let worker: WorkerLike;
    try {
      worker = createWorker();
    } catch (err) {
      const message = `Could not start simulation worker: ${err instanceof Error ? err.message : String(err)}`;
      settleRetained(`${message} ${RUN_AGAIN}`);
      return;
    }

    activeWorker = worker;
    let overviewRevision: number | undefined;
    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const msg = ev.data;
      if (!msg || msg.id !== token || token !== runToken || activeWorker !== worker) return;
      const op = "op" in msg ? msg.op : undefined;
      if (op !== undefined && (activeAnalysis?.status !== "running" || activeAnalysis.op !== op)) return;
      if (op === undefined && !overviewRunning && msg.type !== "heartbeat" && msg.type !== "error") return;
      if (!busy()) return;
      if (deadlineEpochMs !== undefined && Date.now() >= deadlineEpochMs) {
        workerStalled();
        return;
      }
      if (msg.type === "simulationStart") {
        if (simulationStarted) return;
        simulationStarted = true;
        armWatchdog(msg.deadlineEpochMs);
        return;
      }
      if (msg.type === "heartbeat" || msg.type === "stage") {
        if (msg.type === "stage" && !estimate) showStatus(msg.message);
        if (simulationStarted) armWatchdog();
        return;
      }
      if (msg.type === "baseline" || msg.type === "overview" || msg.type === "complete") {
        if (overviewRevision !== undefined && (msg.revision === undefined || msg.revision <= overviewRevision)) return;
        if (msg.type === "overview") {
          if (!estimate) return;
          estimate = { ...estimate, ...msg.result };
        } else {
          if (msg.type === "baseline" && estimate) return;
          estimate = msg;
        }
        overviewRevision = msg.revision;
        simulationStarted = true;
        if (msg.type === "complete") {
          overviewRunning = false;
          updateControls();
        }
        armWatchdog();
        renderPlan();
        showOverviewProgress();
        return;
      }
      if (msg.type === "analysis") {
        const key = analysisGoalKey(msg.goal);
        if (!activeAnalysis || analysisGoalKey(activeAnalysis.goal) !== key) return;
        const { revision, round } = activeAnalysis;
        if (revision !== undefined && (msg.revision === undefined || msg.revision <= revision)) return;
        if (round !== undefined && msg.round !== undefined && msg.round < round) return;
        setFinding(key, {
          status: msg.status,
          result: decodeAnalysisResult(msg.result) ?? findings.get(key)?.result,
          pausedBy: msg.pausedBy,
          stable: msg.stable,
        });
        if (msg.status === "running") {
          activeAnalysis.revision = msg.revision;
          activeAnalysis.round = msg.round ?? round;
        } else {
          activeAnalysis = msg.status === "paused" ? { ...activeAnalysis, status: "paused" } : undefined;
          updateControls();
          const label = analysisLabel(msg.goal);
          showStatus(msg.status === "paused" ? `${label} paused.`
            : msg.stable ? `${label}: best route found so far.` : `${label} complete.`);
        }
        armWatchdog();
        renderPlan();
        return;
      }
      if (msg.type === "error") {
        settleRetained(`${msg.message} ${RUN_AGAIN}`, msg.message);
      }
    };

    worker.onerror = (ev: ErrorEvent) => {
      if (token !== runToken || activeWorker !== worker) return;
      if (deadlineEpochMs !== undefined && Date.now() >= deadlineEpochMs) {
        workerStalled();
        return;
      }
      const message = ev.message || "Unexpected worker error.";
      settleRetained(`${message} ${RUN_AGAIN}`, message);
    };

    worker.postMessage({
      type: "run",
      id: token,
      rawSave,
      config,
      catalogUrl,
    });
    updateControls();
  }

  function loadFile(file: File): void {
    const selection = ++fileSelection;
    const reader = new FileReader();
    reader.onload = () => {
      if (selection !== fileSelection) return;
      const text = typeof reader.result === "string" ? reader.result : "";
      if (!text.trim()) {
        statusEl.textContent = `File ${file.name} was empty.`;
        return;
      }
      setUploadedFile(file.name, text);
    };
    reader.onerror = () => {
      if (selection === fileSelection) statusEl.textContent = `Failed to read file ${file.name}.`;
    };
    reader.readAsText(file);
  }

  textArea.addEventListener("input", () => {
    fileSelection++;
    if (textArea.value.trim().length > 0 && uploadedFileName) {
      clearUploadedFile();
    }
    if (activeWorker || estimate) {
      resetEstimate();
      statusEl.textContent = "Save changed. Click Estimate to run.";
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

  pauseButton.addEventListener("click", () => {
    manuallyPaused = !manuallyPaused;
    syncSuspension();
  });

  cancelButton.addEventListener("click", () => {
    if (activeAnalysis?.status === "running" && activeWorker) {
      cancelButton.disabled = true;
      activeWorker.postMessage({ type: "pause", id: runToken, op: activeAnalysis.op });
    } else if (overviewRunning) {
      if (estimate) {
        settleRetained(`Estimation cancelled. ${RUN_AGAIN}`);
      } else {
        resetEstimate();
        statusEl.textContent = "Estimation cancelled.";
      }
    }
  });
}

if (typeof document !== "undefined") {
  const rootEl = document.getElementById("root");
  if (rootEl) {
    mountApp(rootEl);
  }
}
