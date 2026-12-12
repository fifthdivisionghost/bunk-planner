import { describe, it, expect } from "vitest";
import { calculate, validCode, validate, simulate, semesterScenarios } from "./attendance";
const calc = (
  attended: number,
  total: number,
  target = 75,
  remaining?: number,
) => calculate({ attended, total, target, remaining })!;
describe("attendance boundaries", () => {
  it("passes exactly at target", () => {
    expect(calc(3, 4).passing).toBe(true);
    expect(calc(3, 4).canMiss).toBe(0);
  });
  it("recovers from just below", () =>
    expect(calc(74, 100).mustAttend).toBe(4));
  it("handles zero attended and all attended", () => {
    expect(calc(0, 10).mustAttend).toBe(30);
    expect(calc(10, 10).canMiss).toBe(3);
  });
  it("handles no remaining classes", () => {
    expect(calc(3, 4, 75, 0).maxMiss).toBe(0);
    expect(calc(3, 4, 75, 0).bestFinal).toBe(75);
  });
  it("reports unreachable targets", () => {
    expect(calc(1, 10, 75, 2).reachable).toBe(false);
    expect(calc(1, 10, 75, 2).bestFinal).toBe(25);
  });
  it("handles 100 percent without division by zero", () => {
    expect(calc(9, 10, 100).mustAttend).toBeNull();
    expect(calc(10, 10, 100).canMiss).toBe(0);
  });
  it("calculates semester limits exactly", () => {
    expect(calc(30, 40, 75, 20).maxMiss).toBe(5);
    expect(calc(30, 40, 75, 20).reachable).toBe(true);
  });
  it("does not display a percentage before classes begin", () =>
    expect(calc(0, 0).percent).toBeNull());
  it("validates bad inputs", () => {
    for (const v of [
      { attended: 2, total: 1, target: 75 },
      { attended: -1, total: 1, target: 75 },
      { attended: 0, total: 1, target: 0 },
      { attended: 0, total: 1, target: 101 },
      { attended: 0.5, total: 1, target: 75 },
    ])
      expect(validate(v).length).toBeGreaterThan(0);
  });
  it("simulates attending and missing", () =>
    expect(simulate({ attended: 3, total: 4, target: 75 }, 1, 1)).toBeCloseTo(
      66.6667,
    ));
  it("compares the semester boundary without rounding it away", () => {
    expect(semesterScenarios({ attended: 30, total: 40, target: 75, remaining: 20 })).toEqual([
      { missed: 0, percent: 83.33333333333333, withinRemaining: true },
      { missed: 5, percent: 75, withinRemaining: true },
      { missed: 6, percent: 73.33333333333333, withinRemaining: true },
    ]);
  });
});
describe("course code", () => {
  it("accepts missing, short and 24-char codes", () => {
    expect(validCode(undefined)).toBe(true);
    expect(validCode("ZAICS01")).toBe(true);
    expect(validCode("A".repeat(24))).toBe(true);
  });
  it("rejects long or non-string codes", () => {
    expect(validCode("A".repeat(25))).toBe(false);
    expect(validCode(5)).toBe(false);
  });
});
