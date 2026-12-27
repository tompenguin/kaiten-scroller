import { createKaitenScroller } from "https://cdn.jsdelivr.net/npm/kaiten-scroller@0.2.0/+esm";

const scroller = document.querySelector("#scroller");
const dots = document.querySelector("#dots");

// Build one dot per plate. Dots are yours to draw —
// the library only reports where you are via onChange.
let dotButtons = [];
function drawDots({ count, current }) {
  if (dotButtons.length !== count) {
    dotButtons = Array.from({ length: count }, (_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Go to plate ${i + 1}`);
      b.onclick = () => kaitenSushi.order(i); // order(i) is goTo(i)
      dots.append(b);
      return b;
    });
  }
  dotButtons.forEach((b, i) =>
    b.setAttribute("aria-current", String(i === current))
  );
}

const kaitenSushi = createKaitenScroller({
  scroller,
  list: scroller.querySelector("ul"),
  omakase: 2600, // omakase is autoplay: one plate every 2.6s
  onChange: drawDots,
});

document.querySelector("#prev").onclick = () => kaitenSushi.prevPlate();
document.querySelector("#next").onclick = () => kaitenSushi.nextPlate();

const toggle = document.querySelector("#toggle");
toggle.onclick = () => {
  const playing = toggle.getAttribute("aria-pressed") === "true";
  if (playing) {
    kaitenSushi.stop(); // stop() is pause()
    toggle.textContent = "▶ Spin the lane";
    toggle.setAttribute("aria-pressed", "false");
  } else {
    kaitenSushi.spin(); // spin() is play()
    toggle.textContent = "⏸ Stop the lane";
    toggle.setAttribute("aria-pressed", "true");
  }
};
