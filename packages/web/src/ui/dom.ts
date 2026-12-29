export type ChildNodeSpec = Node | string | number | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | boolean | undefined>,
  ...children: ChildNodeSpec[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === false) continue;
      if (key === "className") {
        node.className = String(value);
      } else if (value === true) {
        node.setAttribute(key, "");
      } else {
        node.setAttribute(key, value);
      }
    }
  }
  appendChildren(node, children);
  return node;
}

export function appendChildren(parent: Node, children: readonly ChildNodeSpec[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

export function fmt(value: number | undefined, digits = 1): string {
  if (value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, { maximumFractionDigits: digits });
}

export function humanizeId(id: string, lookup?: Record<string, string>): string {
  const mapped = lookup?.[id];
  if (mapped) return mapped;
  return id.replace(/^[^:]+:/, "").replaceAll("_", " ");
}

export function createCard(label: string, value: string, subtext?: string): HTMLElement {
  return el(
    "div",
    { className: "card" },
    el("span", { className: "label" }, label),
    el("div", { className: "value" }, value),
    subtext ? el("div", { className: "card-sub muted" }, subtext) : null
  );
}

export interface TableOptions {
  numericCols?: readonly number[];
  sort?: { column?: number; descending: boolean; select: (column: number) => void };
}

const scrollCueDisposers = new WeakMap<HTMLElement, () => void>();

/**
 * Disconnects ResizeObservers, removes scroll listeners, and cancels pending animation frames
 * for every scroll-cue frame at or inside `root`.
 */
export function disposeScrollCues(root: ParentNode): void {
  if (root instanceof HTMLElement && scrollCueDisposers.has(root)) {
    scrollCueDisposers.get(root)!();
    scrollCueDisposers.delete(root);
  }
  const frames = root.querySelectorAll?.<HTMLElement>(".table-scroll-frame") ?? [];
  for (const frame of frames) {
    const dispose = scrollCueDisposers.get(frame);
    if (!dispose) continue;
    dispose();
    scrollCueDisposers.delete(frame);
  }
}

function attachScrollCue(frame: HTMLElement, wrap: HTMLElement): void {
  const update = () => {
    const maxScroll = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
    const canLeft = wrap.scrollLeft > 1;
    const canRight = maxScroll > 1 && wrap.scrollLeft < maxScroll - 1;
    frame.setAttribute("data-can-scroll-left", canLeft ? "true" : "false");
    frame.setAttribute("data-can-scroll-right", canRight ? "true" : "false");
  };
  wrap.addEventListener("scroll", update, { passive: true });
  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(update);
    observer.observe(wrap);
    if (wrap.firstElementChild) observer.observe(wrap.firstElementChild);
  }
  let rafId: number | undefined;
  if (typeof requestAnimationFrame === "function") {
    rafId = requestAnimationFrame(() => {
      rafId = undefined;
      update();
    });
  } else {
    update();
  }
  scrollCueDisposers.set(frame, () => {
    wrap.removeEventListener("scroll", update);
    observer?.disconnect();
    if (rafId !== undefined && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = undefined;
    }
  });
}

export function createTable(
  headers: readonly string[],
  rows: ReadonlyArray<readonly string[]>,
  emptyMessage = "None.",
  options?: TableOptions
): HTMLElement {
  if (rows.length === 0) {
    return el("p", { className: "muted" }, emptyMessage);
  }
  const numericSet = new Set(options?.numericCols ?? []);
  const sort = options?.sort;
  const headRow = el("tr");
  headers.forEach((name, column) => {
    const direction =
      sort?.column === column ? (sort.descending ? "descending" : "ascending") : undefined;
    const th = el("th", {
      scope: "col",
      className: numericSet.has(column) ? "num" : undefined,
      "aria-sort": direction,
    });
    if (sort) {
      const button = el(
        "button",
        { type: "button", className: "btn-link" },
        name,
        direction &&
          el("span", { "aria-hidden": "true" }, direction === "ascending" ? " ↑" : " ↓")
      );
      button.addEventListener("click", () => sort.select(column));
      th.append(button);
    } else {
      th.textContent = name;
    }
    headRow.append(th);
  });
  const thead = el("thead", undefined, headRow);
  const tbody = el("tbody");
  for (const row of rows) {
    const tr = document.createElement("tr");
    row.forEach((cell, i) => {
      const td = document.createElement("td");
      if (numericSet.has(i)) td.className = "num";
      td.textContent = cell;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  }
  const wrap = el("div", { className: "table-wrap" }, el("table", undefined, thead, tbody));
  const frame = el("div", { className: "table-scroll-frame" }, wrap);
  attachScrollCue(frame, wrap);
  return frame;
}

export interface FilterableTableState {
  filter: string;
  column?: number;
  descending: boolean;
}

export interface FilterableTableOptions {
  headers: readonly string[];
  rows: ReadonlyArray<{
    cells: readonly string[];
    searchText?: string;
    sortValues?: readonly (string | number | undefined)[];
  }>;
  placeholder: string;
  emptyMessage?: string;
  numericCols?: readonly number[];
  sortable?: boolean;
  state?: FilterableTableState;
}

/** Compares raw sort keys without reversing the placement of missing values. */
function compareSortValues(
  first: string | number | undefined,
  second: string | number | undefined,
  descending: boolean
): number {
  if (first === undefined || Number.isNaN(first)) {
    return second === undefined || Number.isNaN(second) ? 0 : 1;
  }
  if (second === undefined || Number.isNaN(second)) return -1;

  let comparison: number;
  if (typeof first === "number") {
    comparison = typeof second === "number" ? Number(first > second) - Number(first < second) : -1;
  } else {
    comparison = typeof second === "string" ? first.localeCompare(second) : 1;
  }
  return descending ? -comparison : comparison;
}

export function createFilterableTable(options: FilterableTableOptions): HTMLElement {
  if (options.rows.length === 0) {
    return el("p", { className: "muted" }, options.emptyMessage ?? "None.");
  }

  const state = options.state ?? { filter: "", descending: false };
  const container = el("div", { className: "filterable-table" });
  const input = el("input", {
    type: "search",
    className: "table-filter",
    placeholder: options.placeholder,
    "aria-label": options.placeholder,
  });
  input.value = state.filter;
  const countLabel = el("span", { className: "muted filter-count" });
  const bar = el("div", { className: "filter-bar" }, input, countLabel);
  const tableHost = el("div");
  container.append(bar, tableHost);

  const indexed = options.rows.map((row) => ({
    row,
    haystack: (row.searchText ?? row.cells.join(" ")).toLowerCase(),
  }));

  /** Updates the selection, then focuses the newly rendered copy of the clicked header. */
  const selectColumn = (column: number) => {
    state.descending = state.column === column && !state.descending;
    state.column = column;
    renderFiltered();
    tableHost.querySelector<HTMLButtonElement>("th[aria-sort] button")?.focus();
  };

  /** Replaces the table with the currently filtered and optionally sorted rows. */
  const renderFiltered = () => {
    const needle = state.filter.trim().toLowerCase();
    const column = options.sortable ? state.column : undefined;
    const matched = needle
      ? indexed.filter((entry) => entry.haystack.includes(needle))
      : column === undefined ? indexed : indexed.slice();
    if (column !== undefined) {
      matched.sort((a, b) =>
        compareSortValues(a.row.sortValues?.[column], b.row.sortValues?.[column], state.descending)
      );
    }
    countLabel.textContent =
      needle.length > 0
        ? `Showing ${matched.length.toLocaleString()} of ${indexed.length.toLocaleString()} rows`
        : `${indexed.length.toLocaleString()} rows`;
    disposeScrollCues(tableHost);
    tableHost.replaceChildren(
      createTable(
        options.headers,
        matched.map(({ row }) => row.cells),
        needle ? "No matching rows." : (options.emptyMessage ?? "None."),
        {
          numericCols: options.numericCols,
          sort: options.sortable
            ? { column, descending: state.descending, select: selectColumn }
            : undefined,
        }
      )
    );
  };

  input.addEventListener("input", () => {
    state.filter = input.value;
    renderFiltered();
  });

  renderFiltered();
  return container;
}
