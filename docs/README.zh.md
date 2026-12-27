<img src="https://raw.githubusercontent.com/tompenguin/kaiten-scroller/main/assets/icon.svg" width="96" alt="" />

# kaiten-scroller

🍣・🍤・🍙・🍵・🍣・🍤・🍙・🍵・…

一个小巧的零依赖库，用来让横向滚动循环起来。

适合轮播图、卡片列表、Logo 滚动条、跑马灯这类场景。它是无头（Headless）的，结构和样式都由你自己写。手机上可以直接用手指滑动。原生 JavaScript、React、Preact、Vue、Astro 都能用。压缩 + gzip 后只有 2.1 kB。

[演示](https://tompenguin.github.io/kaiten-scroller-demo/) ・ [CodePen](https://codepen.io/tompenguin-the-reactor/pen/ogwvXXd) ・ [English](https://github.com/tompenguin/kaiten-scroller/blob/main/README.md) ・ [日本語](https://github.com/tompenguin/kaiten-scroller/blob/main/docs/README.ja.md)

## 🥢 安装

```sh
npm install kaiten-scroller
```

## 🍣 使用方法

```html
<div id="scroller">
  <ul>
    <li>金枪鱼</li>
    <li>三文鱼</li>
    <li>鸡蛋</li>
  </ul>
</div>
<button id="prev">上一个</button>
<button id="next">下一个</button>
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

配合 `autoplay`，列表会自己往前推进，Logo 条就能像跑马灯一样循环流动。

## 🍱 API

### 🍽️ 选项

`createKaitenScroller` 接收一个包含以下选项的对象：

| 选项 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `scroller` | `HTMLElement` | 是 | 横向滚动的元素 |
| `list` | `HTMLElement` | 是 | 直接子元素就是各个项目的元素 |
| `onChange` | `(state: KaitenScrollerState) => void` | 否 | 首次会调用一次，此后每当下面的值发生变化时调用 |
| `onClone` | `(clone: HTMLElement, original: HTMLElement) => void` | 否 | 每生成一个克隆项，都会在它加入列表后立即调用，参数是这个克隆项和它的原件 |
| `onSettle` | `(state: KaitenScrollerState) => void` | 否 | 滚动停稳、项目重新排列完成后调用，参数与 `onChange` 相同 |
| `autoplay` | `number` | 否 | 每个项目停留多久再自动切到下一个，单位为毫秒 |

鼠标悬停、手指触摸、键盘聚焦时，页面切到后台时，还有开启了“减少动态效果”时，自动播放都会先停下来。请放一个调用 `pause()` 的按钮，让用户随时能把它停掉。

### 🔄 状态

`onChange` 和 `onSettle` 接收的 `KaitenScrollerState` 包含以下值：

| 值 | 类型 | 说明 |
|---|---|---|
| `count` | `number` | 项目总数；全部项目都放得下、不需要滚动时为 `0` |
| `current` | `number` | 当前最靠左（RTL 下为最靠右）的可见项目的下标，从 `0` 开始 |

### 🍴 方法

返回的对象有以下方法：

| 方法 | 说明 |
|---|---|
| `next()` | 滚动到下一个项目 |
| `prev()` | 滚动到上一个项目 |
| `goTo(index)` | 沿较短的环绕方向，滚动到指定下标的项目 |
| `play()` | 恢复自动播放 |
| `pause()` | 暂停自动播放 |
| `destroy()` | 停止循环，恢复到最初的顺序 |

### 🍙 回转寿司别名

“Kaiten”是“回转”的意思，就像回转寿司一样 🍣，所以 API 里的大部分名字都有一个回转寿司风格的别名，作用和原名完全相同，喜欢哪盘就拿哪盘：

| 别名 | 原名 |
|---|---|
| `omakase` | `autoplay` |
| `onPlate` | `onChange` |
| `onRestock` | `onClone` |
| `onRest` | `onSettle` |
| `order(index)` | `goTo(index)` |
| `nextPlate()` / `prevPlate()` | `next()` / `prev()` |
| `spin()` / `stop()` | `play()` / `pause()` |
| `gochisosama()` | `destroy()` |

如果原名和别名同时传入，以原名为准。

## 🍤 框架

| | 示例 |
|---|---|
| JavaScript | [examples/vanilla](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/vanilla/main.ts) |
| React | [examples/react](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/react/carousel.tsx) |
| Preact | [examples/preact](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/preact/carousel.tsx) |
| Vue | [examples/vue](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/vue/carousel.vue) |
| Astro | [examples/astro](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/astro/src/components/carousel.astro) |

在 React、Preact 和 Vue 里更换项目时，记得连组件的 `key` 一起换，让组件整个重建。

## 🐟 性能

滚动和动画都由浏览器原生处理，不跑 JavaScript 动画循环。只有等滚动停下来，或者要去的方向上已经没有项目了，才会挪动项目的位置。

- **轻量：** 2.1 kB，只有 Swiper 14.5.0 核心（20.7 kB）的约 1/10。两边都只算 JavaScript，同样是压缩 + gzip 后的体积。
- **流畅：** 在 Mac 上的桌面版 Chrome 里测过，6 个和 50 个项目时都能稳住 60 fps 不掉帧，每次滚动事件的处理时间约为 0.1 ms。

## 🍥 与 Swiper 的区别

kaiten-scroller 只做一件事：让等宽的项目横向滚动并循环起来。滚动用的是浏览器原生能力加 scroll snap，所以不需要 JavaScript 动画循环。

碰到下面这些情况，还是选 Swiper 更合适：

- 项目宽度不一
- 要纵向滚动
- 想要花哨的切换效果，或者需要分页器、导航这类附加模块

## ↔️ 从右到左（RTL）

支持 RTL，无需额外设置。只要 `scroller` 的 `direction` 是 `rtl`（例如在页面或 `scroller` 上加 `dir="rtl"`），项目就会从右往左排列，`next()` 会移到左边的项目。

## ♿ 无障碍

- 看不见的项目会被设为 `inert`，键盘 Tab 不过去，屏幕阅读器也读不到。
- 只要有项目正被聚焦，就不会重排顺序，免得操作到一半焦点丢了。
- 悬停、触摸、聚焦、页面切到后台，以及开启“减少动态效果”时，自动播放都会暂停；开启“减少动态效果”时，代码触发的滚动也会直接跳过去，不做动画。

## 🌐 浏览器支持

| Chrome / Edge | Firefox | Safari（包括 iOS） |
|---|---|---|
| 102+ | 112+ | 15.5+ |

已在最新版 Chrome、Firefox 和 WebKit 上验证过。最低版本是按用到的浏览器特性定的。

## ⚠️ 限制

- 只支持横向滚动。
- 项目至少要有两个，且宽度和间距要一致。
- 运行过程中不要增删或重排项目。真要改，先 `destroy()` 再重新创建。
- 项目不够时会用克隆项补齐。克隆项内部的事件监听不会被一起复制，请把监听器统一挂在 `list` 上，或在 `onClone` 里给克隆项重新挂上。
- 项目内部不要用 `id`，克隆之后会重复。
- 不停地朝一个方向滚动，最终会到达已排好项目的尽头并停下一次。重排是在滚动停稳之后才进行的，停下之后又会继续循环。

## 🛠️ 开发

```sh
pnpm install
pnpm dev
pnpm test
pnpm exec playwright install firefox webkit
pnpm test:browser
```

`pnpm test:browser` 还需要 Google Chrome。

## 📄 许可证

[MIT](LICENSE)

<sub>🍵 谢谢款待，吃饱啦。</sub>
