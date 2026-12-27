import { describe, expect, it } from "vitest";
import { INITIAL_LOOP_STATE, type LoopView, reduceLoop } from "./loop-state.ts";

// 4 of 6 items are visible, with 10 spares on each side
const view: LoopView = {
  position: 0,
  current: 0,
  count: 6,
  itemWidth: 260,
  step: 284,
  width: 1112,
  isFocused: false,
};
const ready = reduceLoop(INITIAL_LOOP_STATE, { type: "settle" }, view).state;
const next = { type: "send", offset: 1 } as const;

describe("arranging", () => {
  it("places spares on both sides and starts from the first item", () => {
    expect(
      reduceLoop(INITIAL_LOOP_STATE, { type: "settle" }, view).command,
    ).toEqual({
      fill: 24,
      shift: -10,
      jump: 10,
      shown: { from: 10, to: 14 },
    });
  });

  it("keeps the leftmost item when the width changes", () => {
    const { command } = reduceLoop(
      ready,
      { type: "settle" },
      { ...view, position: 12, current: 2, step: 276, width: 343 },
    );
    expect(command).toEqual({
      fill: 18,
      shift: -6,
      jump: 8,
      shown: { from: 8, to: 10 },
    });
  });

  it("restores the original order and ignores send when everything fits", () => {
    const { state, command } = reduceLoop(
      ready,
      { type: "settle" },
      { ...view, position: 12, current: 2, width: 1800 },
    );
    expect(command).toEqual({
      fill: 6,
      shift: 0,
      jump: 0,
      shown: { from: 0, to: 6 },
    });
    expect(reduceLoop(state, next, view).command).toEqual({});
  });
});

describe("settling", () => {
  it("moves as many items as were scrolled and exposes only the visible ones", () => {
    expect(
      reduceLoop(ready, { type: "settle" }, { ...view, position: 13 })
        .command,
    ).toEqual({ shift: 3, jump: 10, shown: { from: 10, to: 14 } });
  });

  it("scrolls again when stopped before the target, unless the user scrolled", () => {
    const sent = reduceLoop(ready, next, { ...view, position: 10 }).state;
    const stopped = { ...view, position: 10.3 };
    expect(reduceLoop(sent, { type: "settle" }, stopped).command).toEqual({
      scroll: 11,
    });
    const wheeled = reduceLoop(sent, { type: "wheel" }, stopped).state;
    expect(reduceLoop(wheeled, { type: "settle" }, stopped).command).toEqual({
      shown: { from: 10, to: 14 },
    });
  });

  it("does nothing while touched or while an item has focus", () => {
    const touching = reduceLoop(ready, { type: "touch" }, view).state;
    const moved = { ...view, position: 13, width: 343 };
    expect(reduceLoop(touching, { type: "settle" }, moved).command).toEqual(
      {},
    );
    expect(
      reduceLoop(ready, { type: "settle" }, { ...moved, isFocused: true })
        .command,
    ).toEqual({});

    const released = reduceLoop(touching, { type: "release" }, view).state;
    expect(reduceLoop(released, { type: "settle" }, moved).command.fill).toBe(
      18,
    );
  });
});

describe("sending", () => {
  it("advances once per call when called while scrolling", () => {
    const first = reduceLoop(ready, next, { ...view, position: 10 });
    expect(first.command).toEqual({ scroll: 11 });
    const second = reduceLoop(first.state, next, { ...view, position: 10.3 });
    expect(second.command).toEqual({ scroll: 12 });
  });

  it("forgets the target when touched and sends from the current position", () => {
    const sent = reduceLoop(ready, next, { ...view, position: 10 }).state;
    const touched = reduceLoop(sent, { type: "touch" }, view).state;
    expect(
      reduceLoop(touched, next, { ...view, position: 15 }).command,
    ).toEqual({ scroll: 16 });
  });

  it("moves items before scrolling when the spares run out", () => {
    expect(
      reduceLoop(ready, next, { ...view, position: 20 }).command,
    ).toEqual({ shift: 11, jump: 9, scroll: 10 });
    expect(
      reduceLoop(
        ready,
        { type: "send", offset: -1 },
        { ...view, position: 0 },
      ).command,
    ).toEqual({ shift: -11, jump: 11, scroll: 10 });
  });
});

describe("going to an item", () => {
  const go = (index: number) => ({ type: "go", index }) as const;
  const now = { ...view, position: 10, current: 0 };

  it("takes the shorter way", () => {
    expect(reduceLoop(ready, go(2), now).command).toEqual({ scroll: 12 });
    expect(reduceLoop(ready, go(5), now).command).toEqual({ scroll: 9 });
  });

  it("does nothing when already there", () => {
    expect(reduceLoop(ready, go(0), now).command).toEqual({});
  });

  it("counts from where the list is heading while scrolling", () => {
    const sent = reduceLoop(ready, next, now).state;
    expect(
      reduceLoop(sent, go(3), { ...now, position: 10.3 }).command,
    ).toEqual({ scroll: 13 });
  });

  it("reaches the farthest item in a long list", () => {
    const long = { ...view, count: 50, width: 8500 };
    const state = reduceLoop(INITIAL_LOOP_STATE, { type: "settle" }, long).state;
    const { command } = reduceLoop(state, go(25), { ...long, position: 35 });
    const last = (state.plan?.total ?? 0) - (state.plan?.visible ?? 0);
    const from = 35 - (command.shift ?? 0);
    expect(command.scroll).toBe(from + 25);
    expect(command.scroll).toBeLessThanOrEqual(last);
    expect(from).toBeGreaterThanOrEqual(0);
  });
});
