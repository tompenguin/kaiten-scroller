import { createKaitenScroller } from "kaiten-scroller";

const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector<T>(selector) as T;

const kaitenSushi = createKaitenScroller({
  scroller: find(".scroller"),
  list: find(".scroller ul"),
  onChange: ({ count, current }) => {
    find("output").textContent = count > 0 ? `${current + 1} / ${count}` : "";
  },
});

find("#prev").addEventListener("click", () => kaitenSushi.prev());
find("#next").addEventListener("click", () => kaitenSushi.next());
