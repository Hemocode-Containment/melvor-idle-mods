import type {
  AnalysisGoal,
  AnalysisResult,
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
type ActiveAnalysis = NonNullable<DashboardAnalysis["active"]> & { op: number };

const RUN_AGAIN = "Run Estimate again to start a new search.";

function settlePhase(phase: OverviewResult["phases"][keyof OverviewResult["phases"]]) {
  return phase === "running" ? "partial" : phase === "pending" ? "notRun" : phase;
}

function mergeAnalysisResult(
  prior: AnalysisResult | undefined, next: AnalysisResult | undefined
): AnalysisResult | undefined {
  if (!prior || !next) return next ?? prior;
  if (prior.kind === "skill" && next.kind === "skill") {
    const retained = prior.targets.filter((target) => !next.targets.some(({ level }) => level === target.level));
    if (retained.length > 0) {
      return { ...next, targets: [...next.targets, ...retained].sort((a, b) => a.level - b.level) };
    }
  }
  // A fresh search can return a different prefix before it catches up with prior findings.
  if (prior.kind === "supplies" && next.kind === "supplies") {
    const options = [...next.options];
    const steps = new Set(options.map((option) => JSON.stringify(option.steps)));
    for (const option of prior.options) {
      if (!steps.has(JSON.stringify(option.steps))) options.push(option);
    }
    options.sort((a, b) => a.elapsedHours - b.elapsedHours || a.steps.length - b.steps.length);
    return { ...next, options, ...(options.length > 0 ? { reason: undefined } : {}) };
  }
  return next;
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
      "Overview: up to 1 minute after loading. Each analysis runs for up to 1 minute per press."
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

  function setBusy(busy: boolean): void {
    runButton.disabled = busy;
    cancelButton.hidden = !busy;
    cancelButton.disabled = false;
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
    return activeWorker !== null && !overviewRunning && estimate?.phases.methods === "complete";
  }

  function renderPlan(): void {
    if (!estimate) return;
    renderResults({
      ...estimate,
      ...renderSettings,
      analysis: {
        enabled: publishesAnalysis(),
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
    setBusy(false);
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
    setBusy(false);
    abandonAnalysis(error);
    if (!estimate) {
      overviewRunning = false;
      showError(message);
      return;
    }
    if (overviewRunning) {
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
      overviewRunning = false;
    }
    renderPlan();
    statusEl.textContent = message;
  }

  function timeLimitReached(): void {
    const message = estimate
      ? "Time limit reached. Results are incomplete."
      : "Time limit reached before the estimate was ready.";
    settleRetained(`${message} ${RUN_AGAIN}`);
  }

  function armWatchdog(deadline: number): void {
    clearWatchdog();
    deadlineEpochMs = deadline;
    const expire = () => {
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        watchdog = window.setTimeout(expire, remaining);
      } else {
        timeLimitReached();
      }
    };
    expire();
  }

  function showOverviewProgress(): void {
    if (!estimate) return;
    const message = overviewStatusText(estimate.phases);
    if (statusEl.textContent !== message) statusEl.textContent = message;
  }

  function analysisLabel(goal: AnalysisGoal): string {
    if (goal.kind === "supplies") return "Supply search";
    const skill = estimate?.skills.find(({ skillId }) => skillId === goal.skillId);
    return `${skill?.skillName ?? goal.skillId} analysis`;
  }

  function beginAnalysis(type: "analyze" | "resume", goal: AnalysisGoal): void {
    const worker = activeWorker;
    if (!worker || !publishesAnalysis() || activeAnalysis?.status === "running") return;
    const deadline = Date.now() + SIMULATION_LIMIT_MS;
    const key = analysisGoalKey(goal);
    if (activeAnalysis && analysisGoalKey(activeAnalysis.goal) !== key) abandonAnalysis();
    const op = ++operation;
    activeAnalysis = { goal, op, status: "running" };
    setFinding(key, { status: "running", result: findings.get(key)?.result });
    setBusy(true);
    statusEl.textContent = `${analysisLabel(goal)} running…`;
    armWatchdog(deadline);
    const request = { id: runToken, op, deadlineEpochMs: deadline };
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
    setBusy(true);
    statusEl.textContent = "Starting background simulation…";

    let worker: WorkerLike;
    try {
      worker = createWorker();
    } catch (err) {
      const message = `Could not start simulation worker: ${err instanceof Error ? err.message : String(err)}`;
      settleRetained(`${message} ${RUN_AGAIN}`);
      return;
    }

    activeWorker = worker;
    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const msg = ev.data;
      if (!msg || msg.id !== token || token !== runToken || activeWorker !== worker) return;
      const op = "op" in msg ? msg.op : undefined;
      if (op === undefined ? !overviewRunning : activeAnalysis?.status !== "running" || activeAnalysis.op !== op) {
        return;
      }
      if (deadlineEpochMs !== undefined && Date.now() >= deadlineEpochMs) {
        timeLimitReached();
        return;
      }
      if (msg.type === "simulationStart") {
        if (deadlineEpochMs === undefined) armWatchdog(msg.deadlineEpochMs);
        return;
      }

      if (msg.type === "stage") {
        if (!estimate) statusEl.textContent = msg.message;
        return;
      }
      if (msg.type === "baseline") {
        if (estimate) return;
        estimate = msg;
        renderPlan();
        showOverviewProgress();
        return;
      }
      if (msg.type === "overview") {
        if (!estimate) return;
        estimate = { ...estimate, ...msg.result };
        renderPlan();
        showOverviewProgress();
        return;
      }
      if (msg.type === "complete") {
        clearWatchdog();
        overviewRunning = false;
        estimate = msg;
        renderPlan();
        showOverviewProgress();
        setBusy(false);
        return;
      }
      if (msg.type === "analysis") {
        if (!activeAnalysis || analysisGoalKey(activeAnalysis.goal) !== analysisGoalKey(msg.goal)) return;
        const key = analysisGoalKey(msg.goal);
        setFinding(key, {
          status: msg.status,
          result: mergeAnalysisResult(findings.get(key)?.result, msg.result),
          pausedBy: msg.pausedBy,
        });
        if (msg.status !== "running") {
          clearWatchdog();
          activeAnalysis = msg.status === "paused" ? { ...activeAnalysis, status: "paused" } : undefined;
          setBusy(false);
          statusEl.textContent = msg.status === "complete"
            ? `${analysisLabel(msg.goal)} complete.`
            : `${analysisLabel(msg.goal)} paused${msg.pausedBy === "time" ? " at the time limit" : ""}.`;
        }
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
        timeLimitReached();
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
