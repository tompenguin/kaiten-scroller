import {
  INITIAL_LOOP_STATE,
  type LoopCommand,
  type LoopEvent,
  type LoopView,
  reduceLoop,
} from "./loop-state.ts";

export interface KaitenScrollerState {
  /** Number of items, or 0 when everything fits and there is nothing to scroll */
  count: number;
  /** Original index of the leftmost visible item */
  current: number;
}

export interface KaitenScroller {
  /** Scrolls to the next (1) or previous (-1) item */
  send: (direction: 1 | -1) => void;
  /** Stops looping and restores the original order */
  destroy: () => void;
}

/** Time without scrolling after which it counts as stopped (ms) */
const SETTLE_DELAY = 120;

/** Browser events and the loop events they trigger */
const EVENT_MAP: Record<string, LoopEvent> = {
  touchstart: { type: "touch" },
  touchend: { type: "release" },
  touchcancel: { type: "release" },
  wheel: { type: "wheel" },
  scroll: { type: "scroll" },
};

/**
 * Makes a horizontally scrolling list loop, so that the first item follows the last one.
 * Items that leave the screen are moved to the opposite end, and clones are added when there are not enough items.
 *
 * Requirements:
 * - `list` has two or more direct children, all with the same width and spacing
 * - `scroller` has `overflow-x: auto` and `scroll-snap-type`, and items have `scroll-snap-align: start`
 * - `scroll-behavior` on `scroller` decides whether scrolling is animated
 */
export function createKaitenScroller({
  scroller,
  list,
  onChange,
}: {
  scroller: HTMLElement;
  list: HTMLElement;
  /** Called when the item count or the leftmost item may have changed */
  onChange?: (state: KaitenScrollerState) => void;
}): KaitenScroller {
  const originalList = [...list.children] as HTMLElement[];
  const originalInertList = originalList.map((item) => item.inert);
  const dom: LoopDom = {
    scroller,
    list,
    originalList,
    indexMap: new Map(originalList.map((item, index) => [item, index])),
  };
  let state = INITIAL_LOOP_STATE;

  const dispatch = (event: LoopEvent) => {
    const view = readView(dom);
    const next = reduceLoop(state, event, view);
    state = next.state;
    runCommand(dom, next.command, view.step);
    onChange?.({
      count: state.plan ? originalList.length : 0,
      current: readView(dom).current,
    });
  };

  const controller = new AbortController();
  const { signal } = controller;
  const settleLater = debounce(
    () => dispatch({ type: "settle" }),
    SETTLE_DELAY,
    signal,
  );
  const options = { passive: true, signal };
  for (const [type, event] of Object.entries(EVENT_MAP))
    scroller.addEventListener(type, () => dispatch(event), options);
  for (const type of ["scroll", "touchend", "touchcancel", "focusout"])
    scroller.addEventListener(type, settleLater, options);

  const observer = new ResizeObserver(() => dispatch({ type: "settle" }));
  observer.observe(scroller);

  return {
    send: (direction) => {
      dispatch({ type: "send", direction });
      // Put off rearranging, which would cancel the scroll that has just started
      settleLater();
    },
    destroy: () => {
      controller.abort();
      observer.disconnect();
      list.replaceChildren(...originalList);
      for (const [index, item] of originalList.entries())
        item.inert = originalInertList[index] ?? false;
    },
  };
}

/** Elements of the looping list */
interface LoopDom {
  scroller: HTMLElement;
  list: HTMLElement;
  /** Original items */
  originalList: readonly HTMLElement[];
  /** Items, including clones, and their original index */
  indexMap: Map<Element, number>;
}

/** Reads what is on screen now */
function readView({
  scroller,
  list,
  originalList,
  indexMap,
}: LoopDom): LoopView {
  const itemList = [...list.children] as HTMLElement[];
  const [first, second] = itemList;
  const step = first && second ? second.offsetLeft - first.offsetLeft : 0;
  const position = step > 0 ? scroller.scrollLeft / step : 0;
  const left = itemList[Math.round(position)];
  const { paddingLeft, paddingRight } = getComputedStyle(scroller);
  return {
    position,
    current: (left && indexMap.get(left)) ?? 0,
    count: originalList.length,
    itemWidth: first?.offsetWidth ?? 0,
    step,
    width:
      scroller.clientWidth -
      Number.parseFloat(paddingLeft) -
      Number.parseFloat(paddingRight),
    isFocused: !!scroller.querySelector(":focus-visible"),
  };
}

/** Applies a command to the page */
function runCommand(
  dom: LoopDom,
  { fill, shift = 0, jump, scroll, shown }: LoopCommand,
  step: number,
): void {
  const { scroller, list } = dom;
  if (fill !== undefined) fillList(dom, fill);
  if (shift > 0) list.append(...[...list.children].slice(0, shift));
  if (shift < 0) list.prepend(...[...list.children].slice(shift));
  if (jump !== undefined)
    scroller.scrollTo({ left: jump * step, behavior: "instant" });
  if (scroll !== undefined) scroller.scrollTo({ left: scroll * step });
  if (shown)
    [...list.children].forEach((item, index) => {
      (item as HTMLElement).inert = index < shown.from || index >= shown.to;
    });
}

/** Restores the original order, then adds clones up to `total` items */
function fillList(
  { list, originalList, indexMap }: LoopDom,
  total: number,
): void {
  list.replaceChildren(...originalList);
  for (let i = originalList.length; i < total; i++) {
    const index = i % originalList.length;
    const copy = originalList[index]?.cloneNode(true) as HTMLElement;
    indexMap.set(copy, index);
    list.append(copy);
  }
}

/** Calls `callback` once, `delay` ms after the last call */
function debounce(
  callback: () => void,
  delay: number,
  signal: AbortSignal,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  signal.addEventListener("abort", () => clearTimeout(timer));
  return () => {
    clearTimeout(timer);
    timer = setTimeout(callback, delay);
  };
}
