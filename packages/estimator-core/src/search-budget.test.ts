import { describe, expect, it } from "vitest";
import { actionableInstructions, RecommendationRounds } from "./search-budget.ts";

const route = {
  action: "Cut", target: 99, gear: ["Axe"], supplies: [{ id: "Tablet", quantity: 2 }],
  prerequisites: ["Buy", "Equip"], idleSafe: true, until: "Out of charges", elapsedHours: 1, xpPerHour: 50,
};

describe("recommendation rounds", () => {
  it("charges only the selected search and never concludes from empty rounds", () => {
    const a = new RecommendationRounds();
    const b = new RecommendationRounds();
    const pick = () => actionableInstructions(route);
    expect(a.charge(59_999, pick)).toBe(false);
    expect(b.charge(60_000, () => undefined)).toBe(false);
    expect(b.charge(60_000, () => actionableInstructions({ options: [], expectedHours: 0 }))).toBe(false);
    expect(a.round).toBe(0);
    expect(b.charge(60_000, pick)).toBe(false);
    expect(a.charge(1, pick)).toBe(false);
    expect(b.charge(60_000, pick)).toBe(true);
    expect(a.charge(59_999, pick)).toBe(false);
    expect(a.charge(1, () => actionableInstructions({ ...route, xpPerHour: 25, elapsedHours: 2 }))).toBe(true);
  });

  it.each([
    { action: "Gather" }, { target: 120 }, { gear: ["Better axe"] },
    { supplies: [{ id: "Tablet", quantity: 3 }] }, { prerequisites: ["Equip", "Buy"] },
    { idleSafe: false }, { until: "Level 50" },
  ])("requires a further unchanged round after %j", (change) => {
    const rounds = new RecommendationRounds();
    const changed = () => actionableInstructions({ ...route, ...change });
    expect(rounds.charge(60_000, () => actionableInstructions(route))).toBe(false);
    expect(rounds.charge(60_000, changed)).toBe(false);
    expect(rounds.charge(60_000, changed)).toBe(true);
  });

  it("cannot count a stalled step as multiple observations or bridge a lost incumbent", () => {
    const rounds = new RecommendationRounds();
    const pick = () => actionableInstructions(route);
    expect(rounds.charge(120_000, pick)).toBe(false);
    expect(rounds.charge(1, pick)).toBe(false);
    expect(rounds.charge(59_999, () => undefined)).toBe(false);
    expect(rounds.charge(60_000, pick)).toBe(false);
    expect(rounds.charge(60_000, pick)).toBe(true);
  });
});
