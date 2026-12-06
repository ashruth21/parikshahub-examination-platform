import { describe, expect, it } from "vitest";
import { findAvailableSeat } from "../apps/worker-allocation/src/seat-selection";

describe("Allocation seat selection", () => {
  it("assigns seat 1 when no seats are occupied", () => {
    expect(findAvailableSeat(5, [])).toBe(1);
  });

  it("assigns the smallest available seat", () => {
    expect(findAvailableSeat(5, [1, 2, 4])).toBe(3);
  });

  it("fills a gap between occupied seats", () => {
    expect(findAvailableSeat(5, [1, 3, 4, 5])).toBe(2);
  });

  it("returns null when all seats are occupied", () => {
    expect(findAvailableSeat(5, [1, 2, 3, 4, 5])).toBeNull();
  });

  it("returns null when capacity is zero", () => {
    expect(findAvailableSeat(0, [])).toBeNull();
  });

  it("does not allocate a seat beyond capacity", () => {
    expect(findAvailableSeat(3, [1, 2, 3])).toBeNull();
  });
});
