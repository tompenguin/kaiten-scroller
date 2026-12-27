import {
  INITIAL_LOOP_STATE,
  type LoopCommand,
  type LoopEvent,
  type LoopView,
  reduceLoop,
} from "./loop-state.ts";

export interface KaitenScrollerState {
  /** 項目の数。すべて収まっていて送る必要が無いときは 0 */
  count: number;
  /** 左端に見えている項目の、もとの並びでの番号 */
  current: number;
}

export interface KaitenScroller {
  /** 1 つ次（1）か、1 つ前（-1）の項目へ送る */
  send: (direction: 1 | -1) => void;
  /** ループをやめ、一覧をもとの並びに戻す */
  destroy: () => void;
}

/** スクロールが止まったとみなすまでの時間（ms） */
const SETTLE_DELAY = 120;

/** ブラウザのイベントと、送りの操作の対応 */
const EVENT_MAP: Record<string, LoopEvent> = {
  touchstart: { type: "touch" },
  touchend: { type: "release" },
  touchcancel: { type: "release" },
  scroll: { type: "scroll" },
};

/**
 * 横スクロールの一覧を、最後の項目の次に最初の項目が続くようにする。
 * 画面の外に出た項目を反対の端へ付け替える。左右に控える項目が足りなければ、写しを足す。見た目は変えない。
 *
 * 使う側で用意するもの:
 * - `list` の子は、幅と間隔のそろった項目だけにし、2 つ以上並べる
 * - `scroller` に `overflow-x: auto` と `scroll-snap-type`、項目に `scroll-snap-align: start` を付ける
 * - 送るときの動きは、`scroller` の `scroll-behavior` で決める
 */
export function createKaitenScroller({
  scroller,
  list,
  onChange,
}: {
  scroller: HTMLElement;
  list: HTMLElement;
  /** 項目の数か、左端の項目が変わったかもしれないときに呼ばれる */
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
    send: (direction) => dispatch({ type: "send", direction }),
    destroy: () => {
      controller.abort();
      observer.disconnect();
      list.replaceChildren(...originalList);
      for (const [index, item] of originalList.entries())
        item.inert = originalInertList[index] ?? false;
    },
  };
}

/** 送る一覧の要素 */
interface LoopDom {
  scroller: HTMLElement;
  list: HTMLElement;
  /** もとからある項目 */
  originalList: readonly HTMLElement[];
  /** 項目（写しも含む）と、もとの並びでの番号 */
  indexMap: Map<Element, number>;
}

/** 画面の今のようすを読む */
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

/** 決まったとおりに画面を変える */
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

/** もとの並びに戻し、`total` 枚になるまで写しを足す */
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

/** 続けて呼ばれているあいだは待ち、止まってから `delay` ms 後に 1 回だけ `callback` を呼ぶ */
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
