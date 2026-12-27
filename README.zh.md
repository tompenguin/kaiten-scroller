<img src="assets/icon.svg" width="96" alt="" />

# kaiten-scroller

一个用于横向循环滚动的小型零依赖库。

可用于轮播图、卡片列表和 Logo 滚动带。无头（Headless）：标记和样式由你自己提供。在手机上可原生滑动。支持原生 JavaScript、React、Preact、Vue 和 Astro。压缩并 gzip 后为 1.9 kB。

[演示](https://tompenguin.github.io/kaiten-scroller-demo/) ・ [English](README.md) ・ [日本語](README.ja.md)

## 安装

```sh
npm install kaiten-scroller
```

## 使用方法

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

const kaiten = createKaitenScroller({
  scroller,
  list: scroller.querySelector("ul"),
  onChange: ({ count, current }) => {
    console.log(`${current + 1} / ${count}`);
  },
});

document.querySelector("#prev").onclick = () => kaiten.prev();
document.querySelector("#next").onclick = () => kaiten.next();
```

## API

### `createKaitenScroller({ scroller, list, onChange, onClone, onSettle, autoplay })`

| 选项 | 说明 |
|---|---|
| `scroller` | 横向滚动的元素 |
| `list` | 直接子元素为各个项目的元素 |
| `onChange` | 一开始调用一次，之后在下述值发生变化时调用（可选） |
| `onClone` | 每创建一个克隆，就会在它被加入列表之后立即调用，参数为该克隆和被复制的项目（可选） |
| `onSettle` | 当滚动停止且项目重新排列完成后调用，参数与 `onChange` 相同（可选） |
| `autoplay` | 每个项目停留的时间，之后自动移到下一个（毫秒，可选） |

当列表被悬停、触摸或聚焦时，当页面隐藏时，以及当用户偏好减少动态效果时，自动播放会暂停。请提供一个调用 `pause()` 的按钮，让用户可以停止它。

`onChange` 接收：

| 值 | 说明 |
|---|---|
| `count` | 项目的数量；当所有项目都能显示、无需滚动时为 `0` |
| `current` | 最左侧可见项目的索引，从 `0` 开始 |

返回：

| 函数 | 说明 |
|---|---|
| `next()` / `prev()` | 滚动到下一个 / 上一个项目 |
| `goTo(index)` | 以较短的环绕方向滚动到指定索引的项目 |
| `pause()` / `play()` | 暂停 / 恢复自动播放 |
| `destroy()` | 停止循环并恢复原始顺序 |

## 框架

| | 示例 |
|---|---|
| JavaScript | [examples/vanilla](examples/vanilla/main.ts) |
| React | [examples/react](examples/react/carousel.tsx) |
| Preact | [examples/preact](examples/preact/carousel.tsx) |
| Vue | [examples/vue](examples/vue/carousel.vue) |
| Astro | [examples/astro](examples/astro/src/components/carousel.astro) |

在 React、Preact 和 Vue 中，当项目发生变化时，请同时更改组件的 `key`，让它重新创建。

## 性能

滚动及其动画都交给浏览器，没有 JavaScript 动画循环。只有在滚动停止后，或者要滚动到的方向上没有更多项目时，才会移动项目。

- **轻量：** 1.9 kB，约为 Swiper 14.5.0 核心（20.7 kB）的 1/11。两者都只计算 JavaScript，均为压缩并 gzip 后的大小。
- **流畅：** 在 Mac 上的桌面版 Chrome 中，以 6 个和 50 个项目测量，可保持 60 fps 无掉帧，每次滚动事件的处理约为 0.1 ms。

## 与 Swiper 的区别

kaiten-scroller 只负责一种情况：宽度相同的项目横向滚动并循环。滚动本身使用浏览器自带的功能并配合 scroll snap，因此没有 JavaScript 动画循环。

在以下情况，请选择 Swiper：

- 各个项目的宽度不同
- 需要纵向滚动
- 需要丰富的切换效果，或分页器、导航等附加模块

## 无障碍

- 可见范围之外的项目会被设为 `inert`，从而排除在键盘操作和屏幕阅读器之外。
- 当某个项目获得焦点时，不会重新排列项目，因此焦点不会在操作途中丢失。
- 当列表被悬停、触摸或聚焦时，当页面隐藏时，以及当用户偏好减少动态效果时，自动播放会暂停。在偏好减少动态效果时，程序触发的滚动也会立即完成，而不带动画。

## 浏览器支持

| Chrome / Edge | Firefox | Safari（包括 iOS） |
|---|---|---|
| 102+ | 112+ | 15.5+ |

已在当前版本的 Chrome、Firefox 和 WebKit 上测试。最低版本基于所使用的浏览器功能。

## 限制

- 仅支持横向滚动。
- 至少使用两个项目，且所有项目的宽度和间距相同。
- 运行期间不要添加、删除或重新排列项目。需要更改时，先调用 `destroy()`，然后重新创建。
- 当项目数量不足时，会克隆项目。项目内部元素的事件监听器在克隆上不起作用，请改为把监听器附加到 `list` 上，或在 `onClone` 中为克隆重新附加。
- 不要在项目内部使用 `id`。克隆会造成重复。

## 开发

```sh
pnpm install
pnpm dev
pnpm test
pnpm exec playwright install firefox webkit
pnpm test:browser
```

`pnpm test:browser` 还需要 Google Chrome。

## 许可证

[MIT](LICENSE)
