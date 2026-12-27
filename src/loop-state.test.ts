import { describe, expect, it } from "vitest";
import { INITIAL_LOOP_STATE, type LoopView, reduceLoop } from "./loop-state.ts";

// 6 枚のうち 4 枚が見える幅。控えは左右に 10 枚ずつ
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
const next = { type: "send", direction: 1 } as const;

describe("並べ直す", () => {
  it("最初は、左右に控えを置き、最初の項目を左端に出す", () => {
    expect(
      reduceLoop(INITIAL_LOOP_STATE, { type: "settle" }, view).command,
    ).toEqual({
      fill: 24,
      shift: -10,
      jump: 10,
      shown: { from: 10, to: 14 },
    });
  });

  it("幅が変わっても、左端の項目は変えない", () => {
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

  it("すべて収まる幅では、もとの並びに戻し、矢印を押しても送らない", () => {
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

describe("止まる", () => {
  it("送った分だけ付け替え、見えている項目だけを操作の対象にする", () => {
    expect(
      reduceLoop(ready, { type: "settle" }, { ...view, position: 13 })
        .command,
    ).toEqual({ shift: 3, jump: 10, shown: { from: 10, to: 14 } });
  });

  it("指で触れているか、項目にフォーカスがあるあいだは、何もしない", () => {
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

describe("矢印で送る", () => {
  it("動いている途中に続けて押すと、押した数だけ先へ送る", () => {
    const first = reduceLoop(ready, next, { ...view, position: 10 });
    expect(first.command).toEqual({ scroll: 11 });
    const second = reduceLoop(first.state, next, { ...view, position: 10.3 });
    expect(second.command).toEqual({ scroll: 12 });
  });

  it("指で触れたら、送り先を忘れ、今の位置から送る", () => {
    const sent = reduceLoop(ready, next, { ...view, position: 10 }).state;
    const touched = reduceLoop(sent, { type: "touch" }, view).state;
    expect(
      reduceLoop(touched, next, { ...view, position: 15 }).command,
    ).toEqual({ scroll: 16 });
  });

  it("控えが尽きたら、付け替えてから送る", () => {
    expect(
      reduceLoop(ready, next, { ...view, position: 20 }).command,
    ).toEqual({ shift: 10, jump: 10, scroll: 11 });
    expect(
      reduceLoop(
        ready,
        { type: "send", direction: -1 },
        { ...view, position: 0 },
      ).command,
    ).toEqual({ shift: -10, jump: 10, scroll: 9 });
  });
});
