import { createKaitenScroller } from "../src/index.ts";
import carouselCode from "./code-carousel.txt?highlight";
import listCode from "./code-list.txt?highlight";

const SUSHI_LIST = [
  { name: "Tuna", neta: "#e5484d", line: "#ffb3ad", plate: "#c8353a", back: "#f7d9d3" },
  { name: "Salmon", neta: "#ff8f5a", line: "#ffd9c2", plate: "#2f6fb5", back: "#d5e4f3" },
  { name: "Egg", neta: "#ffcf4a", line: "#f0b429", plate: "#3c8f5a", back: "#d9ecdc" },
  { name: "Squid", neta: "#f4f1f4", line: "#d9d3dc", plate: "#c99a2e", back: "#cfc4dd" },
  { name: "Yellowtail", neta: "#f6c1b8", line: "#d9736b", plate: "#2f6fb5", back: "#cfe6ea" },
  { name: "Eel", neta: "#a8683a", line: "#6f3f1d", plate: "#2b2520", back: "#ecdcc3" },
];

type Sushi = (typeof SUSHI_LIST)[number];

const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector<T>(selector) as T;

const drawSushi = ({ neta, line }: Sushi) => `
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="10" y="30" width="44" height="22" rx="10" fill="#fff6e5" stroke="#e3d3b8" stroke-width="2" />
    <path d="M5 36C5 21 17 13 32 13s27 8 27 23c0 4-3 5-6 4-13-5-29-5-42 0-3 1-6 0-6-4Z" fill="${neta}" />
    <path d="m17 19-5 13M29 14l-4 17M41 15l-2 16M51 20l1 12" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round" />
  </svg>`;

function startHero() {
  find("#hero ul").innerHTML = SUSHI_LIST.map(
    (sushi) =>
      `<li style="background: ${sushi.back}">${drawSushi(sushi)}<h2>${sushi.name}</h2></li>`,
  ).join("");
  find("#hero .dots").innerHTML = SUSHI_LIST.map(
    ({ name }) => `<button type="button" aria-label="${name}"></button>`,
  ).join("");
  const dotList = document.querySelectorAll<HTMLElement>("#hero .dots button");

  const kaitenSushi = createKaitenScroller({
    scroller: find("#hero .scroller"),
    list: find("#hero ul"),
    autoplay: 4000,
    onChange: ({ current }) => {
      for (const [index, dot] of dotList.entries())
        dot.ariaCurrent = `${index === current}`;
    },
  });

  find("#hero .prev").addEventListener("click", () => kaitenSushi.prev());
  find("#hero .next").addEventListener("click", () => kaitenSushi.next());
  for (const [index, dot] of dotList.entries())
    dot.addEventListener("click", () => kaitenSushi.goTo(index));

  let isPlaying = true;
  const toggle = find("#hero .toggle");
  toggle.addEventListener("click", () => {
    isPlaying = !isPlaying;
    if (isPlaying) kaitenSushi.play();
    else kaitenSushi.pause();
    toggle.textContent = isPlaying ? "Pause" : "Play";
  });
}

function startLane() {
  find("#lane ul").innerHTML = SUSHI_LIST.map(
    (sushi) =>
      `<li style="--plate: ${sushi.plate}">${drawSushi(sushi)}<span>${sushi.name}</span></li>`,
  ).join("");

  const kaitenSushi = createKaitenScroller({
    scroller: find("#lane .scroller"),
    list: find("#lane ul"),
    onChange: ({ count, current }) => {
      find("#lane .control").hidden = count === 0;
      find("#lane output").textContent = SUSHI_LIST[current]?.name ?? "";
    },
  });

  find("#lane .prev").addEventListener("click", () => kaitenSushi.prev());
  find("#lane .next").addEventListener("click", () => kaitenSushi.next());
}

startHero();
startLane();
find("#code-carousel").innerHTML = carouselCode;
find("#code-list").innerHTML = listCode;
