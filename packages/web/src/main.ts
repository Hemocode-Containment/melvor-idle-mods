import type {
  EstimatorConfig,
  HintMetric,
  SimulationFidelity,
} from "@melvor-idle-mods/estimator-core";
import { CATALOG_URL as defaultCatalogUrl } from "./save/catalog-url.ts";
import { el } from "./ui/dom.ts";
import { renderDashboard, type DashboardRenderData, type TabKey } from "./ui/views.ts";
import type { RunEstimateRequest, WorkerResponse } from "./worker/protocol.ts";

export interface WorkerLike {
  postMessage: (msg: RunEstimateRequest) => void;
  terminate: () => void;
  onmessage: ((ev: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((ev: ErrorEvent) => void) | null;
}

export interface MountAppOptions {
  catalogUrl?: string;
  createWorker?: () => WorkerLike;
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
      cancelButton,
      el("label", { className: "setting-field" }, "Fidelity", fidelitySelect),
      el("label", { className: "setting-field" }, "Uptime (h/day)", uptimeInput),
      el("label", { className: "setting-field" }, "Roadmap metric", metricSelect)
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
    controlsPanel
  );

  root.replaceChildren(header, outputEl);

  let runToken = 0;
  let activeWorker: WorkerLike | null = null;
  let uploadedSaveText: string | null = null;
  let uploadedFileName: string | null = null;
  let activeTab: TabKey = "skills";
  let hasCollapsedForResults = false;
  let disposeActiveDashboard: (() => void) | null = null;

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
      dailyUptimeHours: Number.isFinite(uptime) && uptime > 0 ? Math.min(24, uptime) : 24,
      defaultHintMetric: metricSelect.value as HintMetric,
      roadmapOrder: metricSelect.value as HintMetric,
      simulationFidelity: fidelitySelect.value as SimulationFidelity,
    };
  }

  function setBusy(busy: boolean): void {
    runButton.disabled = busy;
    cancelButton.hidden = !busy;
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
    if (!hasCollapsedForResults) {
      controlsPanel.open = false;
      hasCollapsedForResults = true;
    }
    clearDashboard();
    const rendered = renderDashboard(data, activeTab);
    disposeActiveDashboard = rendered.dispose;
    outputEl.replaceChildren(rendered.element);
    const tabButtons = rendered.element.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = rendered.activeTab();
      });
    });
  }

  function startEstimate(rawSave: string): void {
    const token = ++runToken;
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
        renderResults(msg);
        statusEl.textContent = "Baseline ready; evaluating unlock roadmap…";
        return;
      }
      if (msg.type === "complete") {
        renderResults(msg);
        statusEl.textContent = "Plan complete.";
        setBusy(false);
        return;
      }
      if (msg.type === "error") {
        showError(msg.message);
        setBusy(false);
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
      config: currentConfig(),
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
