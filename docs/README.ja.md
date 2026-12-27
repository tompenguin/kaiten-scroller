<img src="https://raw.githubusercontent.com/tompenguin/kaiten-scroller/main/assets/icon.svg" width="96" alt="" />

# kaiten-scroller

🍣・🍤・🍙・🍵・🍣・🍤・🍙・🍵・…

横スクロールをループさせる、依存のない小さなライブラリ

カルーセル、カードの一覧、ロゴの帯やマーキーなどに使えます。ヘッドレスなので、見た目は自分の HTML と CSS で決められます。スマートフォンでは指でそのままスワイプできます。素の JavaScript・React・Preact・Vue・Astro で使えます。サイズは 2.1 kB（圧縮 + gzip）です。

[デモ](https://tompenguin.github.io/kaiten-scroller-demo/) ・ [CodePen](https://codepen.io/tompenguin-the-reactor/pen/ogwvXXd) ・ [English](https://github.com/tompenguin/kaiten-scroller/blob/main/README.md) ・ [简体中文](https://github.com/tompenguin/kaiten-scroller/blob/main/docs/README.zh.md)

## 🥢 インストール

```sh
npm install kaiten-scroller
```

## 🍣 使い方

```html
<div id="scroller">
  <ul>
    <li>まぐろ</li>
    <li>サーモン</li>
    <li>たまご</li>
  </ul>
</div>
<button id="prev">前へ</button>
<button id="next">次へ</button>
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

`autoplay` を使えば項目がひとりでに送られていくので、ロゴの帯をマーキーのようにループさせられます。

## 🍱 API

### 🍽️ オプション

`createKaitenScroller` は、次の引数を持つオブジェクトで呼びます。

| 引数 | 型 | 必須 | 内容 |
|---|---|---|---|
| `scroller` | `HTMLElement` | 必須 | 横スクロールする要素 |
| `list` | `HTMLElement` | 必須 | 項目を直接の子に持つ要素 |
| `onChange` | `(state: KaitenScrollerState) => void` | 任意 | 最初に 1 回と、下の値が変わったときに呼ばれる関数 |
| `onClone` | `(clone: HTMLElement, original: HTMLElement) => void` | 任意 | 項目の写しが作られるたび、その写しがリストに入った直後に、写しと複製元を引数に呼ばれる関数 |
| `onSettle` | `(state: KaitenScrollerState) => void` | 任意 | スクロールが止まって項目の並び替えが終わったときに、`onChange` と同じ値を引数に呼ばれる関数 |
| `autoplay` | `number` | 任意 | 次の項目へ自動で送るまでの時間（ミリ秒） |

自動で送るのは、マウスを載せているあいだ、触れているあいだ、フォーカスがあるあいだ、ページが隠れているあいだは待ちます。「視差効果を減らす」設定のときは送りません。利用者が止められるように、`pause()` を呼ぶボタンを置いてください。

### 🔄 状態

`onChange` と `onSettle` は、`KaitenScrollerState` として次の値を受け取ります。

| 値 | 型 | 内容 |
|---|---|---|
| `count` | `number` | 項目の数。すべて収まっていてスクロールが要らないときは `0` |
| `current` | `number` | 左端（RTL では右端）に見えている項目の番号（`0` から） |

### 🍴 メソッド

戻り値のオブジェクトには次の関数があります。

| 関数 | 内容 |
|---|---|
| `next()` | 1 つ次の項目へ送る |
| `prev()` | 1 つ前の項目へ送る |
| `goTo(index)` | 指定した番号の項目へ、近いほうの向きで送る |
| `play()` | 自動で送るのを再開する |
| `pause()` | 自動で送るのを止める |
| `destroy()` | ループをやめ、もとの並びに戻す |

### 🍙 回転寿司エイリアス

「回転」にちなんで、API のほとんどに回転寿司の別名が付いています 🍣 動作は本家とまったく同じですので、どうぞお好みの皿をお取りください。

| 別名 | 本家 |
|---|---|
| `omakase` | `autoplay` |
| `onPlate` | `onChange` |
| `onRestock` | `onClone` |
| `onRest` | `onSettle` |
| `order(index)` | `goTo(index)` |
| `nextPlate()` / `prevPlate()` | `next()` / `prev()` |
| `spin()` / `stop()` | `play()` / `pause()` |
| `gochisosama()` | `destroy()` |

引数と別名の両方が指定されたときは、本家のほうが優先されます。

## 🍤 フレームワーク

| | サンプル |
|---|---|
| JavaScript | [examples/vanilla](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/vanilla/main.ts) |
| React | [examples/react](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/react/carousel.tsx) |
| Preact | [examples/preact](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/preact/carousel.tsx) |
| Vue | [examples/vue](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/vue/carousel.vue) |
| Astro | [examples/astro](https://github.com/tompenguin/kaiten-scroller/blob/main/examples/astro/src/components/carousel.astro) |

React・Preact・Vue で項目を変えるときは、`key` も変えてコンポーネントごと作り直してください。

## 🐟 パフォーマンス

スクロールとその動きはブラウザに任せ、JavaScript ではアニメーションさせません。項目を移すのは、スクロールが止まった後か、送る先の項目が足りなくなったときだけです。

- **軽い**：2.1 kB で、Swiper 14.5.0 の本体（20.7 kB）の約 10 分の 1 です。どちらも JavaScript だけを圧縮 + gzip した大きさです。
- **なめらか**：60 fps でコマ落ちがなく、スクロールイベント 1 回あたりの処理は約 0.1 ms です。Mac のデスクトップ版 Chrome で、6 項目と 50 項目のときに測りました。

## 🍥 Swiper との違い

kaiten-scroller が引き受けるのは、幅のそろった項目を横に流してループさせる使い方だけです。スクロールそのものはブラウザと scroll-snap の仕事なので、JavaScript でアニメーションを回すようなことはしません。

次のようなときは、Swiper のほうが向いています。

- 項目の幅がまちまち
- 縦方向にスクロールさせたい
- 凝ったエフェクトや、ページネーション・ナビゲーションといったモジュールが要る

## ↔️ 右から左へ書く言語（RTL）

設定を足さなくても、RTL で動きます。ページか `scroller` に `dir="rtl"` を付けるなどして `direction` が `rtl` になっていれば、項目は右から左へ並び、`next()` で左側の項目へ進みます。

## ♿ アクセシビリティ

- 画面に映っていない項目は `inert` にして、キーボードでもスクリーンリーダーでもたどれないようにします。
- 項目にフォーカスがあるあいだは並べ替えをしません。操作の途中でフォーカスが外れてしまうことがないようにです。
- 自動で送るのは、マウスを載せているあいだ、触れているあいだ、フォーカスがあるあいだ、ページが隠れているあいだ、「視差効果を減らす」設定のときは待ちます。プログラムから起こすスクロールも、この設定のときはアニメーションさせず、その場で切り替えます。

## 🌐 対応ブラウザ

| Chrome / Edge | Firefox | Safari（iOS を含む） |
|---|---|---|
| 102 以降 | 112 以降 | 15.5 以降 |

動作は Chrome・Firefox・WebKit の新しい版で確認しています。下限の版は、使っているブラウザの機能から定めています。

## ⚠️ 制限

- 横方向だけに対応しています。
- 項目は 2 つ以上並べ、幅と間隔をそろえてください。
- 動かしているあいだは、項目を増減したり並べ替えたりしないでください。変えるときは `destroy()` してから作り直します。
- 項目が足りないときは写しを足します。項目の中の要素に付けたイベントは写しでは動かないので、`list` にまとめて付けるか、`onClone` で付け直してください。
- 項目の中では `id` を使わないでください。写しと重複します。
- 止まらずに同じ方向へスクロールし続けると、並べた項目の端まで届いて一度止まります。並べ替えはスクロールが落ち着いてから行うため、止まったあとはまた回り続けます。

## 🛠️ 開発

```sh
pnpm install
pnpm dev
pnpm test
pnpm exec playwright install firefox webkit
pnpm test:browser
```

`pnpm test:browser` には Google Chrome も必要です。

## 📄 ライセンス

[MIT](LICENSE)

<sub>🍵 ごちそうさまでした</sub>
