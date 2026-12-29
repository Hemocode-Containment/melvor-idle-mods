import { describe, expect, it } from "vitest";
import { buildSupplyAnchors } from "./current-supply-anchors.ts";
import type { CurrentMethod, Quantities } from "./current-method-model.ts";

function makeMethod(
  id: string,
  inputs: Quantities,
  outputs: Quantities,
  overrides: Partial<CurrentMethod> = {}
): CurrentMethod {
  return {
    id,
    name: id,
    setup: [],
    leadSkillIds: [],
    hours: 1,
    lane: "active",
    xp: {},
    inputs,
    outputs,
    gp: 0,
    gpCost: 0,
    idleSafe: true,
    ...overrides,
  };
}

const noSavedStarter = () => false;

describe("buildSupplyAnchors", () => {
  it("identifies a real cycle and allows the lower-rank alternative source", () => {
    const directA = makeMethod("directA", {}, { A: 1 });
    const aFromB = makeMethod("aFromB", { B: 1 }, { A: 1 });
    const bFromA = makeMethod("bFromA", { A: 1 }, { B: 1 });
    const anchors = buildSupplyAnchors([directA, aFromB, bFromA], noSavedStarter);

    expect(anchors.nested("A", new Set(["B"]))).toBe(true);
    expect(anchors.nested("B", new Set(["A"]))).toBe(true);
    expect(anchors.nested("A", new Set())).toBe(false);
    expect(anchors.nested("A", new Set(["A"]))).toBe(false);

    // B is renewable from A's direct source; A is not renewable from the higher-ranked B.
    expect(anchors.allows("B", bFromA, {}, 1, false)).toBe(true);
    expect(anchors.allows("A", aFromB, {}, 1, false)).toBe(false);
  });

  it("rejects equal-rank reciprocal sources unless stock covers the true batch need", () => {
    const directA = makeMethod("directA", {}, { A: 1 });
    const directB = makeMethod("directB", {}, { B: 1 });
    const aFromB = makeMethod("aFromB", { B: 1 }, { A: 1 });
    const bFromA = makeMethod("bFromA", { A: 1 }, { B: 1 });
    const anchors = buildSupplyAnchors([directA, directB, aFromB, bFromA], noSavedStarter);

    expect(anchors.nested("A", new Set(["B"]))).toBe(true);
    expect(anchors.nested("B", new Set(["A"]))).toBe(true);
    expect(anchors.allows("A", aFromB, {}, 2, false)).toBe(false);
    expect(anchors.allows("A", aFromB, { B: 1 }, 2, false)).toBe(false);
    expect(anchors.allows("A", aFromB, { B: 2 }, 2, false)).toBe(true);
    expect(anchors.allows("A", aFromB, { B: 1 }, 2, true)).toBe(false);
    expect(anchors.allows("A", aFromB, { B: 2 }, 2, true)).toBe(true);
    expect(anchors.allows("B", bFromA, { A: 1 }, 1, false)).toBe(true);
  });

  it("does not fabricate a starter for an ungrounded cycle", () => {
    const aFromB = makeMethod("aFromB", { B: 1 }, { A: 1 });
    const bFromA = makeMethod("bFromA", { A: 1 }, { B: 1 });
    const anchors = buildSupplyAnchors([aFromB, bFromA], noSavedStarter);

    expect(anchors.nested("A", new Set(["B"]))).toBe(true);
    expect(anchors.allows("A", aFromB, {}, 1, false)).toBe(false);
    expect(anchors.allows("B", bFromA, {}, 1, false)).toBe(false);
    expect(anchors.allows("A", aFromB, { B: 1 }, 1, false)).toBe(true);
  });

  it("keeps zero-consumption startup inputs unless the starter is verified", () => {
    const method = makeMethod("bFromA", { A: 1 }, { A: 1, B: 1 });
    const withoutStarter = buildSupplyAnchors([method], noSavedStarter);
    const withStarter = buildSupplyAnchors([method], (_method, id) => id === "A");

    expect(withoutStarter.allows("B", method, {}, 1, false)).toBe(false);
    expect(withoutStarter.allows("B", method, { A: 1 }, 1, false)).toBe(true);
    expect(withoutStarter.allows("B", method, { A: 0.5 }, 1, true)).toBe(false);

    expect(withStarter.allows("B", method, {}, 1, false)).toBe(true);
    expect(withStarter.allows("B", method, {}, 1, true)).toBe(false);
    expect(withStarter.allows("B", method, { A: 1 }, 1, true)).toBe(true);
  });

  it("keeps a first-batch-only input as a requirement", () => {
    const method = makeMethod("bFromA", {}, { B: 1 }, { firstBatchInputs: { A: 1 } });
    const anchors = buildSupplyAnchors([method], noSavedStarter);

    expect(anchors.allows("B", method, {}, 1, false)).toBe(false);
    expect(anchors.allows("B", method, { A: 1 }, 1, false)).toBe(true);
  });

  it("leaves acyclic supply paths unaffected", () => {
    const freeD = makeMethod("freeD", {}, { D: 1 });
    const cFromD = makeMethod("cFromD", { D: 2 }, { C: 1 });
    const anchors = buildSupplyAnchors([freeD, cFromD], noSavedStarter);

    expect(anchors.nested("C", new Set())).toBe(false);
    expect(anchors.nested("C", new Set(["D"]))).toBe(false);
    expect(anchors.allows("C", cFromD, {}, 1, false)).toBe(true);
    expect(anchors.allows("C", cFromD, { D: 1 }, 1, false)).toBe(true);
  });
});
