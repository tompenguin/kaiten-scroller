import { describe, expect, it } from "vitest";
import { countLoopShift, planLoop } from "./loop-plan.ts";

const pcItem = { itemWidth: 260, step: 284, width: 1112 };
const spItem = { itemWidth: 260, step: 276, width: 343 };

describe("planLoop", () => {
  it("左右に控えを置けるまで、同じ並びを足す", () => {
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

  it("項目が十分に多ければ、足さない", () => {
    expect(planLoop({ ...spItem, count: 18 })?.total).toBe(18);
  });

  it("すべて収まるなら、送らない", () => {
    expect(planLoop({ ...pcItem, count: 4 })).toBeUndefined();
    expect(planLoop({ ...spItem, count: 1 })).toBeUndefined();
  });

  it("寸法が取れていないときは、送らない", () => {
    expect(
      planLoop({ count: 6, itemWidth: 0, step: 0, width: 0 }),
    ).toBeUndefined();
  });
});

describe("countLoopShift", () => {
  const pc = { visible: 4, total: 6 };

  it("左右に 1 枚ずつ残す", () => {
    expect(countLoopShift(pc, 0, 0)).toBe(-1);
    expect(countLoopShift(pc, 1, 1)).toBe(0);
    expect(countLoopShift(pc, 2, 2)).toBe(1);
  });

  it("送っている途中は、見えている項目を残す", () => {
    expect(countLoopShift(pc, 0.6, 2)).toBe(0);
    expect(countLoopShift(pc, 1.3, 2)).toBe(1);
    expect(countLoopShift(pc, 1.4, 0)).toBe(0);
  });
});
