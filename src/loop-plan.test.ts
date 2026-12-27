import { describe, expect, it } from "vitest";
import { countLoopShift, planLoop } from "./loop-plan.ts";

const pcItem = { itemWidth: 260, step: 284, width: 1112 };
const spItem = { itemWidth: 260, step: 276, width: 343 };

describe("planLoop", () => {
  it("repeats the items until there are spares on both sides", () => {
    expect(planLoop({ ...pcItem, count: 6 })).toEqual({
      visible: 4,
      total: 24,
    });
    expect(planLoop({ ...spItem, count: 6 })).toEqual({
      visible: 2,
      total: 18,
    });
    expect(planLoop({ ...spItem, count: 2 })?.total).toBe(18);
  });

  it("adds nothing when there are enough items", () => {
    expect(planLoop({ ...spItem, count: 18 })?.total).toBe(18);
  });

  it("does not loop when everything fits", () => {
    expect(planLoop({ ...pcItem, count: 4 })).toBeUndefined();
    expect(planLoop({ ...spItem, count: 1 })).toBeUndefined();
  });

  it("does not loop when sizes are not available", () => {
    expect(
      planLoop({ count: 6, itemWidth: 0, step: 0, width: 0 }),
    ).toBeUndefined();
  });
});

describe("countLoopShift", () => {
  const pc = { visible: 4, total: 6 };

  it("leaves one item on each side", () => {
    expect(countLoopShift(pc, 0, 0)).toBe(-1);
    expect(countLoopShift(pc, 1, 1)).toBe(0);
    expect(countLoopShift(pc, 2, 2)).toBe(1);
  });

  it("keeps visible items while scrolling", () => {
    expect(countLoopShift(pc, 0.6, 2)).toBe(0);
    expect(countLoopShift(pc, 1.3, 2)).toBe(1);
    expect(countLoopShift(pc, 1.4, 0)).toBe(0);
  });
});
