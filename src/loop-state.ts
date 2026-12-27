import { countLoopShift, type LoopPlan, planLoop } from "./loop-plan.ts";

export interface LoopState {
  /** 並べ方。すべて収まっていて送る必要が無いときは `undefined` */
  plan?: LoopPlan | undefined;
  /** 並べ方を決めたときの幅 */
  width: number;
  /** 矢印で送っている先の位置 */
  target?: number | undefined;
  isTouching: boolean;
}

/** 画面から読み取った、今のようす。位置は、左から何枚目か（送っている途中は小数） */
export interface LoopView {
  position: number;
  /** 左端に見えている項目の、もとの並びでの番号 */
  current: number;
  /** もとの項目の数 */
  count: number;
  itemWidth: number;
  /** 項目 1 枚分の送り幅（項目の幅 + 間隔） */
  step: number;
  /** 項目を並べる場所の幅 */
  width: number;
  /** キーボードのフォーカスが項目にあるか */
  isFocused: boolean;
}

export type LoopEvent =
  | { type: "send"; direction: 1 | -1 }
  | { type: "touch" }
  | { type: "release" }
  | { type: "scroll" }
  | { type: "settle" };

/** 画面にすること。上から順に行う */
export interface LoopCommand {
  /** もとの並びに戻し、この枚数になるまで写しを足す */
  fill?: number;
  /** 左端から右端へ付け替える枚数。負の数は右端から左端へ */
  shift?: number;
  /** 見た目を変えずに、この位置へ移る */
  jump?: number;
  /** この位置まで、動きを付けて送る */
  scroll?: number;
  /** キーボードと読み上げの対象にする項目の範囲。ほかは対象から外す */
  shown?: { from: number; to: number };
}

export const INITIAL_LOOP_STATE: LoopState = { width: 0, isTouching: false };

/** 今の状態と操作から、次の状態と、画面にすることを決める */
export function reduceLoop(
  state: LoopState,
  event: LoopEvent,
  view: LoopView,
): { state: LoopState; command: LoopCommand } {
  switch (event.type) {
    case "touch":
      return {
        state: { ...state, isTouching: true, target: undefined },
        command: {},
      };
    case "release":
      return { state: { ...state, isTouching: false }, command: {} };
    case "scroll":
      return { state, command: {} };
    case "send":
      return send(state, event.direction, view);
    case "settle":
      // 項目にフォーカスがあるあいだは並びを変えない。フォーカスが消えたり、Tab で先へ抜けられなくなったりするのを防ぐ
      if (state.isTouching || view.isFocused) return { state, command: {} };
      return view.width === state.width
        ? settle(state, view)
        : arrange(state, view);
  }
}

function send(state: LoopState, direction: 1 | -1, { position }: LoopView) {
  const { plan } = state;
  if (!plan) return { state, command: {} };

  const last = plan.total - plan.visible;
  const from = state.target ?? Math.round(position);
  const target = from + direction;
  if (target >= 0 && target <= last)
    return { state: { ...state, target }, command: { scroll: target } };

  // 動いている途中で付け替えると送りが止まるので、控えが尽きたときだけ付け替える
  const shift = countLoopShift(plan, position, from);
  const shifted = Math.min(Math.max(target - shift, 0), last);
  return {
    state: { ...state, target: shifted },
    command: { shift, jump: position - shift, scroll: shifted },
  };
}

/** 止まったところの左右に、控えをそろえ直す */
function settle(state: LoopState, { position, count }: LoopView) {
  const { plan } = state;
  if (!plan) return { state, command: { shown: { from: 0, to: count } } };

  const goal = Math.round(position);
  const shift = countLoopShift(plan, position, goal);
  const from = goal - shift;
  return {
    state: { ...state, target: undefined },
    command: {
      ...(shift !== 0 && { shift, jump: position - shift }),
      shown: { from, to: from + plan.visible },
    },
  };
}

/** 幅に合わせて並べ直す。今見えている項目は左端に残す */
function arrange(state: LoopState, view: LoopView) {
  const plan = planLoop(view);
  const total = plan?.total ?? view.count;
  const visible = plan?.visible ?? view.count;
  const from = Math.floor((total - visible) / 2);
  return {
    state: { ...state, plan, width: view.width, target: undefined },
    command: {
      fill: total,
      shift: plan ? view.current - from : 0,
      jump: from,
      shown: { from, to: from + visible },
    },
  };
}
