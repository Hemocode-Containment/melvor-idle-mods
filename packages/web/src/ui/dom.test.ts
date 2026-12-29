// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import {
  createFilterableTable,
  createTable,
  type FilterableTableOptions,
  type FilterableTableState,
} from "./dom.ts";

/** Returns the visible cell text for each body row in rendered order. */
function bodyRows(container: ParentNode): string[][] {
  return [...container.querySelectorAll("tbody tr")].map((tr) =>
    [...tr.querySelectorAll("td")].map((td) => td.textContent ?? "")
  );
}

/** Returns the header labels in rendered order, including non-sortable tables. */
function headerLabels(container: ParentNode): string[] {
  return [...container.querySelectorAll("thead th")].map((th) => (th.textContent ?? "").trim());
}

/** Returns the active header label and direction from the table's aria-sort state. */
function activeHeader(container: ParentNode): { label: string; direction: string } | undefined {
  const th = container.querySelector("thead th[aria-sort]");
  if (!th) return undefined;
  return { label: (th.textContent ?? "").trim(), direction: th.getAttribute("aria-sort") ?? "" };
}

const rows: FilterableTableOptions["rows"] = [
  {
    cells: ["Beta", "10", "blocked"],
    searchText: "beta 10 blocked",
    sortValues: ["beta", 10, "blocked"],
  },
  {
    cells: ["Alpha", "2", "unavailable"],
    searchText: "alpha 2 unavailable",
    sortValues: ["alpha", 2, undefined],
  },
  {
    cells: ["Gamma", "2", "missing"],
    searchText: "gamma 2 missing",
    sortValues: ["gamma", 2, undefined],
  },
  {
    cells: ["Delta", "3", "available"],
    searchText: "delta 3 available",
    sortValues: ["delta", 3, "available"],
  },
];

/** Builds a sortable table fixture with the shared row data and optional retained state. */
function sortableTable(state?: FilterableTableState): HTMLElement {
  return createFilterableTable({
    headers: ["Name", "Count", "Note"],
    rows,
    placeholder: "Filter rows",
    sortable: true,
    state,
  });
}

describe("createFilterableTable sorting", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("leaves tables without the sortable opt-in unchanged and exposes native header buttons only when enabled", () => {
    const plain = createFilterableTable({
      headers: ["Name", "Count"],
      rows,
      placeholder: "Filter rows",
    });
    document.body.append(plain);
    expect(plain.querySelectorAll("thead button")).toHaveLength(0);
    expect(headerLabels(plain)).toEqual(["Name", "Count"]);
    expect(plain.querySelector("thead th[aria-sort]")).toBeNull();

    const withState = createFilterableTable({
      headers: ["Name", "Count"],
      rows,
      placeholder: "Filter rows",
      state: { filter: "", column: 1, descending: true },
    });
    document.body.append(withState);
    expect(withState.querySelectorAll("thead button")).toHaveLength(0);
    expect(withState.querySelector("thead th[aria-sort]")).toBeNull();
    expect(bodyRows(withState)).toEqual(rows.map((row) => [...row.cells]));

    const sortable = sortableTable();
    document.body.append(sortable);
    const buttons = [...sortable.querySelectorAll("thead button")];
    expect(buttons).toHaveLength(3);
    for (const [index, button] of buttons.entries()) {
      expect(button.tagName).toBe("BUTTON");
      expect(button.getAttribute("type")).toBe("button");
      expect(button.textContent?.trim()).toBe(["Name", "Count", "Note"][index]);
      expect(button.querySelector("span")).toBeNull();
    }
    expect(sortable.querySelector("thead th[aria-sort]")).toBeNull();
    expect(bodyRows(sortable)).toEqual(rows.map((row) => [...row.cells]));
  });

  it("sorts numeric columns by raw values, toggles direction, and preserves original order for ties", () => {
    const table = sortableTable();
    document.body.append(table);

    const countButton = table.querySelectorAll<HTMLButtonElement>("thead button")[1]!;
    countButton.click();
    expect(activeHeader(table)).toEqual({ label: "Count ↑", direction: "ascending" });
    expect(table.querySelectorAll("thead th[aria-sort]")).toHaveLength(1);
    const arrow = table.querySelector<HTMLButtonElement>("th[aria-sort] button")!.querySelector("span");
    expect(arrow?.textContent).toBe(" ↑");
    expect(arrow?.getAttribute("aria-hidden")).toBe("true");
    expect(bodyRows(table).map((row) => row[0])).toEqual(["Alpha", "Gamma", "Delta", "Beta"]);

    table.querySelectorAll<HTMLButtonElement>("thead button")[1]!.click();
    expect(activeHeader(table)).toEqual({ label: "Count ↓", direction: "descending" });
    expect(bodyRows(table).map((row) => row[0])).toEqual(["Beta", "Delta", "Alpha", "Gamma"]);

    // A different column starts ascending again.
    table.querySelectorAll<HTMLButtonElement>("thead button")[0]!.click();
    expect(activeHeader(table)).toEqual({ label: "Name ↑", direction: "ascending" });
    expect(bodyRows(table).map((row) => row[0])).toEqual(["Alpha", "Beta", "Delta", "Gamma"]);
  });

  it("places missing values last in both directions and restores header focus after re-render", () => {
    const table = sortableTable();
    document.body.append(table);

    const noteButton = table.querySelectorAll<HTMLButtonElement>("thead button")[2]!;
    noteButton.focus();
    expect(document.activeElement).toBe(noteButton);

    // Simulate the click a browser synthesizes for Enter or Space on a native button.
    noteButton.click();
    expect(bodyRows(table).map((row) => row[2])).toEqual([
      "available",
      "blocked",
      "unavailable",
      "missing",
    ]);
    const ascendingButton = table.querySelector<HTMLButtonElement>("th[aria-sort] button")!;
    expect(ascendingButton).not.toBe(noteButton);
    expect(noteButton.isConnected).toBe(false);
    expect(document.activeElement).toBe(ascendingButton);
    expect(ascendingButton.getAttribute("type")).toBe("button");
    expect(ascendingButton.closest("th")?.getAttribute("aria-sort")).toBe("ascending");

    ascendingButton.click();
    expect(bodyRows(table).map((row) => row[2])).toEqual([
      "blocked",
      "available",
      "unavailable",
      "missing",
    ]);
    const descendingButton = table.querySelector<HTMLButtonElement>("th[aria-sort] button")!;
    expect(descendingButton).not.toBe(ascendingButton);
    expect(document.activeElement).toBe(descendingButton);
  });

  it("keeps the caller's state object current across filter and sort, and reuses it on remount", () => {
    const state: FilterableTableState = { filter: "", descending: false };
    const first = sortableTable(state);
    document.body.append(first);

    const input = first.querySelector<HTMLInputElement>(".table-filter")!;
    input.value = "a";
    input.dispatchEvent(new Event("input"));
    expect(state).toEqual({ filter: "a", column: undefined, descending: false });
    expect(bodyRows(first).map((row) => row[0])).toEqual(["Beta", "Alpha", "Gamma", "Delta"]);

    first.querySelectorAll<HTMLButtonElement>("thead button")[1]!.click();
    expect(state).toEqual({ filter: "a", column: 1, descending: false });
    expect(bodyRows(first).map((row) => row[0])).toEqual(["Alpha", "Gamma", "Delta", "Beta"]);
    expect(first.querySelector(".filter-count")?.textContent).toBe("Showing 4 of 4 rows");

    // Remounting with the retained state preserves the filter, sort, direction, and count.
    const remounted = sortableTable(state);
    document.body.append(remounted);
    expect(remounted.querySelector<HTMLInputElement>(".table-filter")!.value).toBe("a");
    expect(activeHeader(remounted)).toEqual({ label: "Count ↑", direction: "ascending" });
    expect(bodyRows(remounted).map((row) => row[0])).toEqual(["Alpha", "Gamma", "Delta", "Beta"]);
    expect(remounted.querySelector(".filter-count")?.textContent).toBe("Showing 4 of 4 rows");

    // Filtering again keeps the current sort and updates the same state object.
    const remountedInput = remounted.querySelector<HTMLInputElement>(".table-filter")!;
    remountedInput.value = "alpha";
    remountedInput.dispatchEvent(new Event("input"));
    expect(state).toEqual({ filter: "alpha", column: 1, descending: false });
    expect(bodyRows(remounted).map((row) => row[0])).toEqual(["Alpha"]);
    expect(remounted.querySelector(".filter-count")?.textContent).toBe("Showing 1 of 4 rows");
    expect(activeHeader(remounted)).toEqual({ label: "Count ↑", direction: "ascending" });
  });

  it("disconnects the previous ResizeObserver when filtering or sorting replaces the table", () => {
    const originalRO = globalThis.ResizeObserver;
    const instances: Array<{ disconnected: boolean }> = [];
    globalThis.ResizeObserver = class MockResizeObserver {
      private record = { disconnected: false };
      constructor(_callback: ResizeObserverCallback) {
        instances.push(this.record);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {
        this.record.disconnected = true;
      }
    } as unknown as typeof ResizeObserver;

    try {
      const table = sortableTable();
      document.body.append(table);
      expect(instances).toHaveLength(1);
      expect(instances[0]!.disconnected).toBe(false);

      const input = table.querySelector<HTMLInputElement>(".table-filter")!;
      input.value = "a";
      input.dispatchEvent(new Event("input"));
      expect(instances).toHaveLength(2);
      expect(instances[0]!.disconnected).toBe(true);
      expect(instances[1]!.disconnected).toBe(false);

      table.querySelectorAll<HTMLButtonElement>("thead button")[0]!.click();
      expect(instances).toHaveLength(3);
      expect(instances[1]!.disconnected).toBe(true);
      expect(instances[2]!.disconnected).toBe(false);

      // The plain table path still renders and attaches its own cue.
      const plain = createTable(["A"], [["x"]]);
      document.body.append(plain);
      expect(instances).toHaveLength(4);
    } finally {
      globalThis.ResizeObserver = originalRO;
    }
  });
});
