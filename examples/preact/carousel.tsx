/** @jsxImportSource preact */
import { createKaitenScroller, type KaitenScroller } from "kaiten-scroller";
import { useEffect, useRef, useState } from "preact/hooks";
import "../carousel.css";

/** Change `key` together with `items` to recreate it */
export function Carousel({ items }: { items: string[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const kaitenRef = useRef<KaitenScroller>(null);
  const [{ count, current }, setState] = useState({ count: 0, current: 0 });

  useEffect(() => {
    if (!scrollerRef.current || !listRef.current) return;
    const kaiten = createKaitenScroller({
      scroller: scrollerRef.current,
      list: listRef.current,
      onChange: setState,
    });
    kaitenRef.current = kaiten;
    return () => kaiten.destroy();
  }, []);

  return (
    <>
      <div class="scroller" ref={scrollerRef}>
        <ul ref={listRef}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={() => kaitenRef.current?.send(-1)}>
        Previous
      </button>
      <output>{count > 0 && `${current + 1} / ${count}`}</output>
      <button type="button" onClick={() => kaitenRef.current?.send(1)}>
        Next
      </button>
    </>
  );
}
