import { describe, expect, it } from "vitest";
import { computeStreak } from "../../src/lib/streak";

describe("computeStreak", () => {
  it("empty", () => expect(computeStreak([], "2026-11-21")).toEqual({ current: 0, best: 0 }));
  it("counts back from today across a month edge", () =>
    expect(computeStreak(["2026-10-31", "2026-11-01", "2026-11-02"], "2026-11-02")).toEqual({
      current: 3,
      best: 3,
    }));
  it("stays alive if only yesterday was played", () =>
    expect(computeStreak(["2026-11-19", "2026-11-20"], "2026-11-21").current).toBe(2));
  it("resets after a missed day, keeps best", () =>
    expect(
      computeStreak(["2026-11-10", "2026-11-11", "2026-11-12", "2026-11-20"], "2026-11-21"),
    ).toEqual({
      current: 1,
      best: 3,
    }));
  it("two days idle = 0", () =>
    expect(computeStreak(["2026-11-18"], "2026-11-21").current).toBe(0));
  it("a gap of exactly one day breaks the run", () =>
    expect(computeStreak(["2026-11-18", "2026-11-19", "2026-11-21"], "2026-11-21")).toEqual({
      current: 1,
      best: 2,
    }));
  it("today not yet played keeps the streak, one missed day ends it", () => {
    const dates = ["2026-11-18", "2026-11-19", "2026-11-20"];
    expect(computeStreak(dates, "2026-11-21")).toEqual({ current: 3, best: 3 });
    expect(computeStreak(dates, "2026-11-22")).toEqual({ current: 0, best: 3 });
  });
  it("counts duplicate dates once", () =>
    expect(
      computeStreak(["2026-11-20", "2026-11-20", "2026-11-21", "2026-11-21"], "2026-11-21"),
    ).toEqual({
      current: 2,
      best: 2,
    }));
  it("counts across a year edge", () =>
    expect(computeStreak(["2025-12-30", "2025-12-31", "2026-01-01"], "2026-01-01")).toEqual({
      current: 3,
      best: 3,
    }));
  it("knows how long February is", () => {
    // 2028 is a leap year, so 29 February is missing here.
    expect(computeStreak(["2028-02-28", "2028-03-01"], "2028-03-01").best).toBe(1);
    expect(computeStreak(["2027-02-28", "2027-03-01"], "2027-03-01").best).toBe(2);
  });
  it("accepts dates in any order", () =>
    expect(
      computeStreak(["2026-11-21", "2026-11-10", "2026-11-20", "2026-11-19"], "2026-11-21"),
    ).toEqual({
      current: 3,
      best: 3,
    }));
});
