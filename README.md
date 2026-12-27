<img src="https://raw.githubusercontent.com/tompenguin/kaiten-scroller/main/assets/icon.svg" width="96" alt="" />

# kaiten-scroller

🍣・🍤・🍙・🍵・🍣・🍤・🍙・🍵・…

A small, zero-dependency library for looping horizontal scroll.

Use it for carousels, card lists, logo strips, and marquees. Headless: bring your own markup and styles. Swipes natively on phones. Works with plain JavaScript, React, Preact, Vue, and Astro. 2.1 kB minified and gzipped.

[Demo](https://tompenguin.github.io/kaiten-scroller-demo/) ・ [CodePen](https://codepen.io/tompenguin-the-reactor/pen/ogwvXXd) ・ [日本語](https://github.com/tompenguin/kaiten-scroller/blob/main/docs/README.ja.md) ・ [简体中文](https://github.com/tompenguin/kaiten-scroller/blob/main/docs/README.zh.md)

## 🥢 Install

```sh
npm install kaiten-scroller
```

## 🍣 Usage

```html
<div id="scroller">
  <ul>
    <li>Tuna</li>
    <li>Salmon</li>
    <li>Egg</li>
  </ul>
</div>
<button id="prev">Previous</button>
<button id="next">Next</button>
```

```css
#scroller {
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
}

#scroller ul {
  display: flex;
  gap: 24px;
  width: max-content;
  margin: 0;
  padding: 0;
  list-style: none;
}

#scroller li {
  flex: 0 0 260px;
  scroll-snap-align: start;
}
```

```js
import { createKaitenScroller } from "kaiten-scroller";

const scroller = document.querySelector("#scroller");

const kaitenSushi = createKaitenScroller({
  scroller,
  list: scroller.querySelector("ul"),
  onChange: ({ count, current }) => {
    console.log(`${current + 1} / ${count}`);
  },
});

document.querySelector("#prev").onclick = () => kaitenSushi.prev();
document.querySelector("#next").onclick = () => kaitenSushi.next();
```

With `autoplay`, the list keeps advancing on its own — handy for a marquee-style strip of logos.

## 🍱 API

### 🍽️ Options

`createKaitenScroller` is called with an object with these options:

| Option | Type | Required | Description |
|---|---|---|---|
| `scroller` | `HTMLElement` | Yes | The element that scrolls horizontally |
| `list` | `HTMLElement` | Yes | The element whose direct children are the items |
| `onChange` | `(state: KaitenScrollerState) => void` | No | Called once at the start, then whenever the values below change |
| `onClone` | `(clone: HTMLElement, original: HTMLElement) => void` | No | Called with each clone and the item it was copied from, right after the clone is added to the list |
| `onSettle` | `(state: KaitenScrollerState) => void` | No | Called when scrolling has settled and the items have been rearranged, with the same values as `onChange` |
| `autoplay` | `number` | No | Time each item stays before moving to the next one, in milliseconds |

Autoplay waits while the list is hovered, touched, or focused, while the page is hidden, and when reduced motion is preferred. Provide a button that calls `pause()` so that people can stop it.

### 🔄 State

`onChange` and `onSettle` receive a `KaitenScrollerState` with these values:

| Value | Type | Description |
|---|---|---|
| `count` | `number` | Number of items, or `0` when everything fits and there is nothing to scroll |
| `current` | `number` | Index of the leftmost visible item (rightmost in RTL), starting from `0` |

### 🍴 Methods

It returns an object with these methods:

| Method | Description |
|---|---|
| `next()` | Scroll to the next item |
| `prev()` | Scroll to the previous item |
| `goTo(index)` | Scroll to the given item, the shorter way around |
| `play()` | Resume autoplay |
| `pause()` | Pause autoplay |
| `destroy()` | Stop looping and restore the original order |

### 🍙 Sushi aliases

Kaiten means "rotating", as in conveyor-belt sushi 🍣 — so most of the API comes with a playful sushi alias that does exactly the same thing. Take whichever plate you like:

| Alias | Same as |
|---|---|
| `omakase` | `autoplay` |
| `onPlate` | `onChange` |
| `onRestock` | `onClone` |
| `onRest` | `onSettle` |
| `order(index)` | `goTo(index)` |
| `nextPlate()` / `prevPlate()` | `next()` / `prev()` |
| `spin()` / `stop()` | `play()` / `pause()` |
| `gochisosama()` | `destroy()` |

When an option and its alias are both given, the plain name wins.

## 🍤 Frameworks

| | Example |
|---|---|
| JavaScript | [examples/vanilla](examples/vanilla/main.ts) |
| React | [examples/react](examples/react/carousel.tsx) |
| Preact | [examples/preact](examples/preact/carousel.tsx) |
| Vue | [examples/vue](examples/vue/carousel.vue) |
| Astro | [examples/astro](examples/astro/src/components/carousel.astro) |

In React, Preact, and Vue, change the component's `key` whenever the items change so that it is recreated.

## 🐟 Performance

Scrolling and its animation are left to the browser, with no JavaScript animation loop. Items are moved only after scrolling stops, or when there are no more items on the side being scrolled to.

- **Light:** 2.1 kB, about 1/10 the size of Swiper 14.5.0 core (20.7 kB). Both are JavaScript only, minified and gzipped.
- **Smooth:** no dropped frames at 60 fps and about 0.1 ms of work per scroll event, measured with 6 and 50 items in desktop Chrome on a Mac.

## 🍥 Compared with Swiper

kaiten-scroller covers one case: items of the same width, scrolling sideways, in a loop. Scrolling itself is left to the browser, with scroll snap, so there is no JavaScript animation loop.

Choose Swiper when you need any of the following:

- Items with different widths
- Vertical scrolling
- Rich effects, or add-on modules such as pagination and navigation

## ↔️ Right-to-left (RTL)

RTL works with no extra options. When the scroller's `direction` is `rtl`, for example with `dir="rtl"` on the page or the scroller, items run from right to left and `next()` moves to the item on the left.

## ♿ Accessibility

- Items outside the visible range are made `inert`, which keeps them out of keyboard navigation and screen readers.
- Items are never rearranged while one of them has focus, so focus is not lost while navigating.
- Autoplay waits while the list is hovered, touched, or focused, while the page is hidden, and when reduced motion is preferred. Programmatic scrolling is instant, not animated, when reduced motion is preferred.

## 🌐 Browser support

| Chrome / Edge | Firefox | Safari (including iOS) |
|---|---|---|
| 102+ | 112+ | 15.5+ |

Tested with current versions of Chrome, Firefox, and WebKit. The minimum versions are based on the browser features used.

## ⚠️ Limitations

- Horizontal scrolling only.
- Use at least two items, all with the same width and spacing.
- Do not add, remove, or reorder items while it is running. Call `destroy()` first, then create it again.
- Items are cloned when there are not enough of them. Event listeners inside items do not work on clones, so attach them to `list` instead, or attach them again in `onClone`.
- Do not use `id` inside items. Clones would duplicate it.
- If you keep scrolling in one direction without stopping, you will eventually reach the end of the laid-out items and stop once. Items are rearranged after scrolling settles, so the loop resumes from there.

## 🛠️ Development

```sh
pnpm install
pnpm dev
pnpm test
pnpm exec playwright install firefox webkit
pnpm test:browser
```

`pnpm test:browser` also requires Google Chrome.

## 📄 License

[MIT](LICENSE)

<sub>🍵 Gochisosama deshita — thanks for the meal.</sub>
