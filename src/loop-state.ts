import { countLoopShift, type LoopPlan, planLoop } from "./loop-plan.ts";

export interface LoopState {
  /** The layout. `undefined` when everything fits and there is nothing to scroll */
  plan?: LoopPlan | undefined;
  /** Width the layout was decided for */
  width: number;
  /** Position being scrolled to by `send` */
  target?: number | undefined;
  isTouching: boolean;
}

/** What is on screen now. Position is counted in items from the left (fractional while scrolling) */
export interface LoopView {
  position: number;
  /** Original index of the leftmost visible item */
  current: number;
  /** Number of original items */
  count: number;
  itemWidth: number;
  /** Distance between items (item width + gap) */
  step: number;
  /** Width of the area that shows the items */
  width: number;
  /** Whether an item has keyboard focus */
  isFocused: boolean;
}

export type LoopEvent =
  | { type: "send"; offset: number }
  | { type: "go"; index: number }
  | { type: "touch" }
  | { type: "release" }
  | { type: "wheel" }
  | { type: "settle" };

/** What to do to the page, applied from top to bottom */
export interface LoopCommand {
  /** Restore the original order, then add clones up to this count */
  fill?: number;
  /** Number of items to move from the start to the end. Negative means the other way */
  shift?: number;
  /** Move to this position without any visible change */
  jump?: number;
  /** Scroll to this position */
  scroll?: number;
  /** Range of items reachable by keyboard and screen readers. The rest are made inert */
  shown?: { from: number; to: number };
}

export const INITIAL_LOOP_STATE: LoopState = { width: 0, isTouching: false };

/** Decides the next state and what to do to the page */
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
    case "wheel":
      return { state: { ...state, target: undefined }, command: {} };
    case "send":
      return send(state, event.offset, view);
    case "go":
      return send(state, findOffset(state, event.index, view), view);
    case "settle":
      // Keep the order while an item has focus, so that focus is not lost and Tab can leave the list
      if (state.isTouching || view.isFocused) return { state, command: {} };
      return view.width === state.width
        ? settle(state, view)
        : arrange(state, view);
  }
}

/** Returns the shorter way to the item at `index`, counted from where the list is heading */
function findOffset(
  { target }: LoopState,
  index: number,
  { position, current, count }: LoopView,
) {
  const goal = Math.round(position);
  const distance = index - current - ((target ?? goal) - goal);
  const offset = ((distance % count) + count) % count;
  return offset > count / 2 ? offset - count : offset;
}

function send(state: LoopState, offset: number, { position }: LoopView) {
  const { plan } = state;
  if (!plan || offset === 0) return { state, command: {} };

  const last = plan.total - plan.visible;
  const from = state.target ?? Math.round(position);
  const target = from + offset;
  if (target >= 0 && target <= last)
    return { state: { ...state, target }, command: { scroll: target } };

  // Moving items interrupts scrolling, so do it only when the spares run out
  const shift = countLoopShift(plan, position, target);
  const shifted = Math.min(Math.max(target - shift, 0), last);
  return {
    state: { ...state, target: shifted },
    command: { shift, jump: position - shift, scroll: shifted },
  };
}

/** Rebalances the spares around where scrolling stopped */
function settle(state: LoopState, { position, count }: LoopView) {
  const { plan } = state;
  if (!plan) return { state, command: { shown: { from: 0, to: count } } };

  const goal = Math.round(position);
  // The browser may stop a scroll midway, so scroll again until it arrives
  if (state.target !== undefined && state.target !== goal)
    return { state, command: { scroll: state.target } };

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

/** Lays items out again for the current width, keeping the leftmost item in place */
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
