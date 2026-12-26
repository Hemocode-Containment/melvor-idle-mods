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
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(update);
    ro.observe(wrap);
    if (wrap.firstElementChild) ro.observe(wrap.firstElementChild);
  }
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(update);
  } else {
    update();
  }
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
  const thead = el(
    "thead",
    undefined,
    el(
      "tr",
      undefined,
      ...headers.map((h, i) =>
        el("th", { scope: "col", className: numericSet.has(i) ? "num" : undefined }, h)
      )
    )
  );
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

export interface FilterableTableOptions {
  headers: readonly string[];
  rows: ReadonlyArray<{ cells: readonly string[]; searchText?: string }>;
  placeholder: string;
  emptyMessage?: string;
  numericCols?: readonly number[];
}

export function createFilterableTable(options: FilterableTableOptions): HTMLElement {
  if (options.rows.length === 0) {
    return el("p", { className: "muted" }, options.emptyMessage ?? "None.");
  }

  const container = el("div", { className: "filterable-table" });
  const input = el("input", {
    type: "search",
    className: "table-filter",
    placeholder: options.placeholder,
    "aria-label": options.placeholder,
  });
  const countLabel = el("span", { className: "muted filter-count" });
  const bar = el("div", { className: "filter-bar" }, input, countLabel);
  const tableHost = el("div");
  container.append(bar, tableHost);

  const indexed = options.rows.map((row) => ({
    cells: row.cells,
    haystack: (row.searchText ?? row.cells.join(" ")).toLowerCase(),
  }));

  const renderFiltered = (query: string) => {
    const needle = query.trim().toLowerCase();
    const matched = needle
      ? indexed.filter((entry) => entry.haystack.includes(needle))
      : indexed;
    countLabel.textContent =
      needle.length > 0
        ? `Showing ${matched.length.toLocaleString()} of ${indexed.length.toLocaleString()} rows`
        : `${indexed.length.toLocaleString()} rows`;
    tableHost.replaceChildren(
      createTable(
        options.headers,
        matched.map((m) => m.cells),
        needle ? "No matching rows." : (options.emptyMessage ?? "None."),
        options.numericCols ? { numericCols: options.numericCols } : undefined
      )
    );
  };

  input.addEventListener("input", () => {
    renderFiltered(input.value);
  });

  renderFiltered("");
  return container;
}
