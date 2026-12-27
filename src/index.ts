import {
  INITIAL_LOOP_STATE,
  type LoopCommand,
  type LoopEvent,
  type LoopView,
  reduceLoop,
} from "./loop-state.ts";
import {
  convertScrollLeft,
  type RtlScrollModel,
} from "./scroll-left.ts";

export interface KaitenScrollerState {
  /** Number of items, or 0 when everything fits and there is nothing to scroll */
  count: number;
  /** Original index of the leftmost visible item */
  current: number;
}

export interface KaitenScroller {
  /** Scrolls to the next item */
  next: () => void;
  /** Scrolls to the previous item */
  prev: () => void;
  /** Scrolls to the item at `index` in the original order, the shorter way around */
  goTo: (index: number) => void;
  /** Resumes autoplay */
  play: () => void;
  /** Pauses autoplay until `play` is called */
  pause: () => void;
  /** Stops looping and restores the original order, keeping the showing item in place */
  destroy: () => void;
}

/** Time without scrolling after which it counts as stopped (ms) */
const SETTLE_DELAY = 120;

/** Browser events and the loop events they trigger */
const EVENT_MAP: Record<string, LoopEvent> = {
  touchstart: { type: "touch" },
  touchend: { type: "release" },
  touchcancel: { type: "release" },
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
  onClone,
  onSettle,
  autoplay,
}: {
  scroller: HTMLElement;
  list: HTMLElement;
  /** Called once at the start, then whenever the item count or the leftmost item changes */
  onChange?: (state: KaitenScrollerState) => void;
  /** Called with each clone and the item it was copied from, right after the clone is added to the list */
  onClone?: (clone: HTMLElement, original: HTMLElement) => void;
  /** Called when scrolling has settled and the items have been rearranged, with the current state */
  onSettle?: (state: KaitenScrollerState) => void;
  /**
   * Time each item stays before moving to the next one (ms). Does not move by itself when omitted.
   * Waits while hovered, touched, or focused, while the page is hidden, and when reduced motion is preferred
   */
  autoplay?: number;
}): KaitenScroller {
  const originalList = [...list.children] as HTMLElement[];
  const originalInertList = originalList.map((item) => item.inert);
  const dom: LoopDom = {
    scroller,
    list,
    originalList,
    indexMap: new Map(originalList.map((item, index) => [item, index])),
    isRtl: getComputedStyle(scroller).direction === "rtl",
    onClone,
  };
  let state = INITIAL_LOOP_STATE;
  let step = 0;
  let reported: KaitenScrollerState | undefined;

  /** Runs on every scroll event, so it reads nothing but the position */
  const report = () => {
    const count = state.plan ? originalList.length : 0;
    const current = findCurrent(dom, step);
    if (reported?.count === count && reported.current === current) return;
    reported = { count, current };
    onChange?.(reported);
  };

  const dispatch = (event: LoopEvent) => {
    const view = readView(dom);
    const next = reduceLoop(state, event, view);
    state = next.state;
    step = view.step;
    runCommand(dom, next.command, step);
    report();
    // A settle is complete only once its rearranging and inert updates are applied
    if (event.type === "settle" && reported) onSettle?.(reported);
  };

  const controller = new AbortController();
  const { signal } = controller;
  const settleLater = debounce(
    () => dispatch({ type: "settle" }),
    SETTLE_DELAY,
    signal,
  );
  const options = { passive: true, signal };

  const move = (event: LoopEvent) => {
    dispatch(event);
    // Put off rearranging, which would cancel the scroll that has just started
    settleLater();
  };

  let isPaused = false;
  const advance = () => {
    if (!isPaused && !state.isTouching && !isBusy(scroller))
      move({ type: "send", offset: 1 });
    advanceLater();
  };
  const advanceLater = autoplay
    ? debounce(advance, autoplay, signal)
    : () => {};
  for (const type of ["scroll", "touchend", "focusout", "mouseleave"])
    scroller.addEventListener(type, advanceLater, options);
  advanceLater();

  for (const [type, event] of Object.entries(EVENT_MAP))
    scroller.addEventListener(type, () => dispatch(event), options);
  scroller.addEventListener("scroll", report, options);
  scroller.addEventListener(
    "wheel",
    () => {
      if (state.target !== undefined) dispatch({ type: "wheel" });
    },
    options,
  );
  for (const type of ["scroll", "touchend", "touchcancel", "focusout"])
    scroller.addEventListener(type, settleLater, options);

  const observer = new ResizeObserver(() => dispatch({ type: "settle" }));
  observer.observe(scroller);
  observer.observe(list);
  // Items are observed too, so a late change to their size, such as an image or a font loading, lays the list out again
  for (const item of originalList) observer.observe(item);

  return {
    next: () => move({ type: "send", offset: 1 }),
    prev: () => move({ type: "send", offset: -1 }),
    goTo: (index) => move({ type: "go", index }),
    play: () => {
      isPaused = false;
      advanceLater();
    },
    pause: () => {
      isPaused = true;
    },
    destroy: () => {
      controller.abort();
      observer.disconnect();
      const current = state.plan ? findCurrent(dom, step) : 0;
      list.replaceChildren(...originalList);
      for (const [index, item] of originalList.entries())
        item.inert = originalInertList[index] ?? false;
      // The restored list is shorter, so scroll back to where the showing item sits in it
      if (state.plan)
        scroller.scrollTo({
          left: convertScroll(dom, current * step),
          behavior: "instant",
        });
    },
  };
}

/** Whether reduced motion is preferred */
const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Whether autoplay should wait. Touch screens keep `:hover` after a tap, so it counts only with a pointer */
function isBusy(scroller: HTMLElement) {
  return (
    document.hidden ||
    prefersReducedMotion() ||
    !!scroller.querySelector(":focus-visible") ||
    (matchMedia("(hover: hover)").matches && scroller.matches(":hover"))
  );
}

/** Elements of the looping list */
interface LoopDom {
  scroller: HTMLElement;
  list: HTMLElement;
  /** Original items */
  originalList: readonly HTMLElement[];
  /** Items, including clones, and their original index */
  indexMap: Map<Element, number>;
  /** Whether the scroller flows right to left */
  isRtl: boolean;
  /** Called with each clone and its original, right after the clone is added */
  onClone: ((clone: HTMLElement, original: HTMLElement) => void) | undefined;
}

let rtlScrollModel: RtlScrollModel | undefined;

/**
 * Detects how `scrollLeft` behaves in a right-to-left scroller, with a probe element.
 * Every scroller in the page follows the same model, so the result is kept.
 * The probe is removed in the same turn, before the browser can paint it
 */
function detectRtlScrollModel(): RtlScrollModel {
  if (rtlScrollModel) return rtlScrollModel;
  const probe = document.createElement("div");
  probe.style.cssText =
    "direction: rtl; overflow: scroll; width: 100px; height: 100px";
  probe.innerHTML = "<div style='width: 200px'></div>";
  document.documentElement.append(probe);
  // The reverse model starts at the maximum, the negative model at 0
  rtlScrollModel = probe.scrollLeft > 0 ? "reverse" : "negative";
  probe.remove();
  return rtlScrollModel;
}

/**
 * Converts between a raw `scrollLeft` of this scroller and the distance from the start edge, in either direction.
 * In LTR the two are the same. The scrollable distance is read only in the reverse model, the only one that needs it
 */
function convertScroll(dom: LoopDom, value: number): number {
  if (!dom.isRtl) return value;
  const model = detectRtlScrollModel();
  return convertScrollLeft(
    value,
    true,
    model,
    model === "reverse"
      ? dom.scroller.scrollWidth - dom.scroller.clientWidth
      : 0,
  );
}

/** Returns the original index of the leftmost visible item */
function findCurrent(dom: LoopDom, step: number) {
  const { scroller, list, indexMap } = dom;
  const position = step > 0 ? convertScroll(dom, scroller.scrollLeft) / step : 0;
  const item = list.children[Math.round(position)];
  return (item && indexMap.get(item)) ?? 0;
}

/** Reads what is on screen now */
function readView(dom: LoopDom): LoopView {
  const { scroller, list, originalList } = dom;
  const style = getComputedStyle(scroller);
  dom.isRtl = style.direction === "rtl";
  const [first, second] = list.children as HTMLCollectionOf<HTMLElement>;
  // Items flow towards the start edge, so in RTL each item sits at a smaller offset than the one before
  const step =
    first && second ? Math.abs(second.offsetLeft - first.offsetLeft) : 0;
  const position = step > 0 ? convertScroll(dom, scroller.scrollLeft) / step : 0;
  return {
    position,
    current: findCurrent(dom, step),
    count: originalList.length,
    itemWidth: first?.offsetWidth ?? 0,
    step,
    width:
      scroller.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight),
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
    scroller.scrollTo({
      left: convertScroll(dom, jump * step),
      behavior: "instant",
    });
  if (scroll !== undefined)
    scroller.scrollTo({
      left: convertScroll(dom, scroll * step),
      // Leave the animation to the CSS, unless reduced motion is preferred
      behavior: prefersReducedMotion() ? "instant" : "auto",
    });
  if (shown)
    [...list.children].forEach((item, index) => {
      (item as HTMLElement).inert = index < shown.from || index >= shown.to;
    });
}

/** Restores the original order, then adds clones up to `total` items */
function fillList(
  { list, originalList, indexMap, onClone }: LoopDom,
  total: number,
): void {
  list.replaceChildren(...originalList);
  for (let i = originalList.length; i < total; i++) {
    const original = originalList[i % originalList.length];
    if (!original) continue;
    const copy = original.cloneNode(true) as HTMLElement;
    indexMap.set(copy, i % originalList.length);
    list.append(copy);
    onClone?.(copy, original);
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
