import { batchInputRequired, SUPPLY_EPSILON, type CurrentMethod, type Quantities } from "./current-method-model.ts";

export interface SupplyAnchors {
  cyclic(itemId: string): boolean;
  nested(itemId: string, ancestors: ReadonlySet<string>): boolean;
  canPrepare(itemId: string, inputId: string): boolean;
  allows(itemId: string, method: CurrentMethod, stock: Quantities, batches: number, discrete: boolean): boolean;
}

interface SupplyItem {
  dependencies: Set<SupplyItem>;
  waiting: SupplyRecipe[];
  index?: number;
  component?: SupplyItem;
  cyclic?: boolean;
  rank?: number;
}

interface SupplyRecipe {
  outputs: SupplyItem[];
  pending: number;
}

interface Requirement {
  id: string;
  item: SupplyItem;
  first: number;
  depletion: number;
  savedStarter: boolean;
}

/** Identify cyclic regions and the shortest renewable dependency depth of each supply. */
export function buildSupplyAnchors(
  methods: Iterable<CurrentMethod>,
  hasSavedStarter: (method: CurrentMethod, id: string) => boolean
): SupplyAnchors {
  const items = new Map<string, SupplyItem>();
  const requirements = new WeakMap<CurrentMethod, Requirement[]>();
  const grounded: SupplyItem[] = [];

  function getItem(id: string): SupplyItem {
    let item = items.get(id);
    if (!item) {
      item = { dependencies: new Set(), waiting: [] };
      items.set(id, item);
    }
    return item;
  }

  function ground(outputs: SupplyItem[], rank: number): void {
    for (const output of outputs) {
      if (output.rank !== undefined) continue;
      output.rank = rank;
      grounded.push(output);
    }
  }

  for (const method of methods) {
    const outputs: SupplyItem[] = [];
    for (const id in method.outputs) {
      if (method.outputs[id]! - (method.inputs[id] ?? 0) > SUPPLY_EPSILON) outputs.push(getItem(id));
    }
    if (!outputs.length) continue;

    const inputs: Requirement[] = [];
    const inputIds = new Set(Object.keys(method.inputs));
    for (const id in method.firstBatchInputs) inputIds.add(id);
    const recipe: SupplyRecipe = { outputs, pending: 0 };
    for (const id of inputIds) {
      const first = batchInputRequired(method, id, 1);
      if (first <= SUPPLY_EPSILON) continue;
      const item = getItem(id);
      const depletion = Math.max(0, (method.inputs[id] ?? 0) - (method.outputs[id] ?? 0));
      const savedStarter = depletion <= SUPPLY_EPSILON && hasSavedStarter(method, id);
      inputs.push({ id, item, first, depletion, savedStarter });
      if (savedStarter) continue;
      recipe.pending++;
      item.waiting.push(recipe);
      for (const output of outputs) output.dependencies.add(item);
    }
    requirements.set(method, inputs);
    if (!recipe.pending) ground(outputs, 0);
  }

  // The queue visits increasing ranks: the last prerequisite to arrive is the deepest one.
  // The first producer to ground an output therefore gives its least renewable rank.
  for (const item of grounded) {
    for (const recipe of item.waiting) {
      if (--recipe.pending === 0) ground(recipe.outputs, item.rank! + 1);
    }
  }

  markComponents(items.values());

  return {
    cyclic(itemId) {
      return items.get(itemId)?.component?.cyclic === true;
    },
    nested(itemId, ancestors) {
      const component = items.get(itemId)?.component;
      if (!component) return false;
      for (const ancestor of ancestors) {
        if (ancestor !== itemId && items.get(ancestor)?.component === component) return true;
      }
      return false;
    },
    canPrepare(itemId, inputId) {
      const output = items.get(itemId);
      const input = items.get(inputId);
      if (!output?.component?.cyclic || !input) return true;
      return input.rank !== undefined && output.rank !== undefined && input.rank < output.rank;
    },
    allows(itemId, method, stock, batches, discrete) {
      const output = items.get(itemId);
      const inputs = requirements.get(method);
      if (!output || !inputs) return false;
      for (const input of inputs) {
        if (!discrete && input.savedStarter) continue;
        const demand = discrete ? batchInputRequired(method, input.id, batches)
          : input.depletion > SUPPLY_EPSILON ? input.depletion * batches : input.first;
        if ((stock[input.id] ?? 0) + SUPPLY_EPSILON >= demand) continue;
        const rank = input.item.rank;
        // A cyclic item is replenished at its first independently reachable depth.
        // A more complex alternative remains available as a primary activity.
        if (rank === undefined ||
          (output.component?.cyclic && (output.rank === undefined || rank >= output.rank))) {
          return false;
        }
      }
      return true;
    },
  };
}

/** Tarjan's algorithm; each component is identified by its first visited item. */
function markComponents(items: Iterable<SupplyItem>): void {
  const stack: SupplyItem[] = [];
  let nextIndex = 0;

  function visit(item: SupplyItem): number {
    item.index = nextIndex++;
    let low = item.index;
    stack.push(item);
    for (const input of item.dependencies) {
      if (input.index === undefined) low = Math.min(low, visit(input));
      else if (input.component === undefined) low = Math.min(low, input.index);
    }
    if (low === item.index) {
      let member: SupplyItem;
      do {
        member = stack.pop()!;
        member.component = item;
        if (member !== item) item.cyclic = true;
      } while (member !== item);
      if (item.dependencies.has(item)) item.cyclic = true;
    }
    return low;
  }

  for (const item of items) if (item.index === undefined) visit(item);
}
