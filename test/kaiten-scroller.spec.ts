import { expect, test as it, type Page } from "@playwright/test";

const MODULE = "/src/index.ts";

/** Options for the loop a test opens */
interface LoopHooks {
  rtl?: boolean;
  onClone?: boolean;
  onSettle?: boolean;
  /** Use the sushi aliases instead of the plain names */
  aliases?: boolean;
  /** Autoplay interval in ms, passed as `autoplay`, or as `omakase` with `aliases` */
  autoplay?: number;
}

/** Lays out 100px items with 10px gaps and makes them loop */
async function openLoop(
  page: Page,
  count: number,
  width: number,
  hooks: LoopHooks = {},
) {
  await page.goto("/test/");
  await page.evaluate(
    async ({ count, width, hooks, path }) => {
      const itemList = Array.from(
        { length: count },
        (_, i) =>
          `<li style="flex:0 0 100px;height:40px;scroll-snap-align:start"><a href="#${i}">${i}</a></li>`,
      ).join("");
      document.body.innerHTML = `<div id="scroller" ${hooks.rtl ? 'dir="rtl"' : ""} style="width:${width}px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth"><ul style="display:flex;gap:10px;width:max-content;margin:0;padding:0;list-style:none">${itemList}</ul></div><button id="prev">prev</button><button id="next">next</button><button id="destroy">destroy</button><output></output><span id="clicked"></span>`;
      const find = (selector: string) =>
        document.querySelector(selector) as HTMLElement;
      const { createKaitenScroller } = await import(path);
      const recorded = window as unknown as {
        cloneCalls: string[];
        settleCalls: string[];
        loop: {
          order: (index: number) => void;
          spin: () => void;
          stop: () => void;
        };
      };
      recorded.cloneCalls = [];
      recorded.settleCalls = [];
      const showState = (state: { count: number; current: number }) => {
        find("output").textContent = `${state.current}/${state.count}`;
      };
      const recordClone = (clone: HTMLElement, original: HTMLElement) => {
        recorded.cloneCalls.push(original.textContent ?? "");
        clone.dataset.cloneOf = original.textContent ?? "";
        clone.querySelector("a")?.addEventListener("click", () => {
          find("#clicked").textContent = `clicked:${original.textContent}`;
        });
      };
      const recordSettle = (state: { count: number; current: number }) => {
        recorded.settleCalls.push(`${state.current}/${state.count}`);
      };
      const loop = createKaitenScroller({
        scroller: find("#scroller"),
        list: find("#scroller ul"),
        ...(hooks.aliases
          ? { onPlate: showState }
          : { onChange: showState }),
        ...(hooks.onClone &&
          (hooks.aliases
            ? { onRestock: recordClone }
            : { onClone: recordClone })),
        ...(hooks.onSettle &&
          (hooks.aliases
            ? { onRest: recordSettle }
            : { onSettle: recordSettle })),
        ...(hooks.autoplay &&
          (hooks.aliases
            ? { omakase: hooks.autoplay }
            : { autoplay: hooks.autoplay })),
      });
      recorded.loop = loop;
      find("#prev").onclick = () => (hooks.aliases ? loop.prevPlate() : loop.prev());
      find("#next").onclick = () => (hooks.aliases ? loop.nextPlate() : loop.next());
      find("#destroy").onclick = () =>
        hooks.aliases ? loop.gochisosama() : loop.destroy();
    },
    { count, width, hooks, path: MODULE },
  );
  await expect(page.locator("output")).not.toBeEmpty();
}

/** Returns the visible item numbers from left to right */
const listVisible = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector("#scroller")?.getBoundingClientRect();
    return [...document.querySelectorAll("#scroller li")]
      .filter((item) => {
        const { left, right } = item.getBoundingClientRect();
        return frame && right > frame.left + 1 && left < frame.right - 1;
      })
      .map((item) => Number(item.textContent));
  });

/**
 * Moves focus forward and returns the text of the focused element, or "scroller" for the scroller itself.
 * Firefox also stops at the scroller, and Safari needs Option to stop at links
 */
async function pressTab(page: Page, browserName: string) {
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  return page.evaluate(() => {
    const element = document.activeElement;
    return element?.id === "scroller" ? "scroller" : (element?.textContent ?? "");
  });
}

it("continues from the last item to the first when sent forward", async ({ page }) => {
  await openLoop(page, 6, 430);
  await expect(page.locator("output")).toHaveText("0/6");
  for (let i = 1; i <= 7; i++) {
    await page.click("#next");
    await expect
      .poll(() => listVisible(page))
      .toEqual([0, 1, 2, 3].map((n) => (n + i) % 6));
    await expect(page.locator("output")).toHaveText(`${i % 6}/6`);
  }
});

it("shows the last item when sent back from the first", async ({ page }) => {
  await openLoop(page, 6, 430);
  await page.click("#prev");
  await expect.poll(() => listVisible(page)).toEqual([5, 0, 1, 2]);
  await expect(page.locator("output")).toHaveText("5/6");
});

it("loops in RTL, counting items from the start edge on the right", async ({
  page,
}) => {
  await openLoop(page, 6, 430, { rtl: true });
  await expect(page.locator("output")).toHaveText("0/6");
  // In DOM order the visible items are the same as in LTR;
  // on screen they run from the right edge, so the last one sits at the left
  await expect.poll(() => listVisible(page)).toEqual([0, 1, 2, 3]);
  for (let i = 1; i <= 6; i++) {
    await page.click("#next");
    await expect(page.locator("output")).toHaveText(`${i % 6}/6`);
    await expect
      .poll(() => listVisible(page))
      .toEqual([0, 1, 2, 3].map((n) => (n + i) % 6));
  }
  await page.click("#prev");
  await expect(page.locator("output")).toHaveText("5/6");
});

it("advances four items when sent four times in a row", async ({ page }) => {
  await openLoop(page, 8, 430);
  await page.evaluate(() => {
    const next = document.querySelector("#next") as HTMLElement;
    for (let i = 0; i < 4; i++) next.click();
  });
  await expect.poll(() => listVisible(page)).toEqual([4, 5, 6, 7]);
});

it("does not lose a send made just before the items are rearranged", async ({
  page,
}) => {
  await openLoop(page, 6, 430);
  const delayList = [100, 106, 110, 113, 116, 118];
  for (const [index, delay] of delayList.entries()) {
    await page.evaluate(async (delay) => {
      const find = (selector: string) =>
        document.querySelector(selector) as HTMLElement;
      const scroller = find("#scroller");
      // Send again `delay` ms after the last scroll event
      await new Promise<void>((resolve) => {
        let timer = 0;
        scroller.addEventListener("scroll", () => {
          clearTimeout(timer);
          timer = window.setTimeout(resolve, delay);
        });
        find("#next").click();
      });
      find("#next").click();
    }, delay);
    await expect
      .poll(() => listVisible(page))
      .toEqual([0, 1, 2, 3].map((n) => (n + (index + 1) * 2) % 6));
  }
});

it("resumes a send that was interrupted midway", async ({ page }) => {
  await openLoop(page, 6, 430);
  for (let i = 1; i <= 3; i++) {
    await page.evaluate(async () => {
      const find = (selector: string) =>
        document.querySelector(selector) as HTMLElement;
      const scroller = find("#scroller");
      find("#next").click();
      await new Promise((resolve) =>
        scroller.addEventListener("scroll", resolve, { once: true }),
      );
      scroller.scrollTo({ left: scroller.scrollLeft, behavior: "instant" });
    });
    await expect
      .poll(() => listVisible(page))
      .toEqual([0, 1, 2, 3].map((n) => (n + i) % 6));
  }
});

it("calls onChange only when the values change", async ({ page }) => {
  await openLoop(page, 6, 430);
  await page.evaluate(() => {
    const output = document.querySelector("output") as HTMLElement;
    new MutationObserver((list) => {
      output.dataset.count = `${Number(output.dataset.count ?? 0) + list.length}`;
    }).observe(output, { childList: true });
  });
  await page.click("#next");
  await expect(page.locator("output")).toHaveText("1/6");
  await page.waitForTimeout(500);
  await expect(page.locator("output")).toHaveAttribute("data-count", "1");
});

it("loops even with few items", async ({ page }) => {
  await openLoop(page, 2, 150);
  for (const visible of [
    [1, 0],
    [0, 1],
    [1, 0],
  ]) {
    await page.click("#next");
    await expect.poll(() => listVisible(page)).toEqual(visible);
  }
});

it("does not scroll when everything fits", async ({ page }) => {
  await openLoop(page, 3, 430);
  await expect(page.locator("output")).toHaveText("0/0");
  await page.click("#next");
  expect(await listVisible(page)).toEqual([0, 1, 2]);
});

it("keeps the leftmost item when the width changes", async ({ page }) => {
  await openLoop(page, 6, 430);
  await page.click("#next");
  await expect.poll(() => listVisible(page)).toEqual([1, 2, 3, 4]);
  await page.evaluate(() => {
    (document.querySelector("#scroller") as HTMLElement).style.width = "210px";
  });
  await expect.poll(() => listVisible(page)).toEqual([1, 2]);
});

it("reaches only visible items with Tab, then leaves the list", async ({
  page,
  browserName,
}) => {
  await openLoop(page, 6, 430);
  const list: string[] = [];
  while (list.at(-1) !== "prev" && list.length < 10) {
    list.push(await pressTab(page, browserName));
    // Wait until scrolling stops and items are moved
    await page.waitForTimeout(200);
  }
  expect(list.filter((text) => text !== "scroller")).toEqual([
    "0",
    "1",
    "2",
    "3",
    "prev",
  ]);
});

it("keeps focus on an item when resized, and rearranges after it leaves", async ({
  page,
  browserName,
}) => {
  await openLoop(page, 6, 430);
  while ((await pressTab(page, browserName)) === "scroller");
  await page.evaluate(() => {
    (document.querySelector("#scroller") as HTMLElement).style.width = "210px";
  });
  await page.waitForTimeout(200);
  await expect(page.locator("a:focus")).toHaveText("0");
  await page.locator("#next").focus();
  await expect(page.locator("li:not([inert])")).toHaveCount(2);
});

it("restores the original order and makes every item usable after destroy", async ({ page }) => {
  await openLoop(page, 6, 430);
  await page.click("#next");
  await expect.poll(() => listVisible(page)).toEqual([1, 2, 3, 4]);
  await page.click("#destroy");
  await expect(page.locator("#scroller li")).toHaveText([
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
  ]);
  await expect(page.locator("li[inert]")).toHaveCount(0);
});

it("calls onClone for each clone, in time to attach listeners to it", async ({
  page,
}) => {
  await openLoop(page, 2, 150, { onClone: true });
  // Two items are repeated up to 18, so 16 clones are made
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { cloneCalls: string[] }).cloneCalls.length,
      ),
    )
    .toBe(16);
  await page.click("#next");
  await expect(page.locator("output")).toHaveText("1/2");
  // A listener attached in onClone works on the clone that ends up showing
  await expect
    .poll(async () => {
      await page.evaluate(() => {
        document
          .querySelector("li[data-clone-of]:not([inert]) a")
          ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      });
      return page.locator("#clicked").textContent();
    })
    .toMatch(/^clicked:/);
});

it("calls onSettle after scrolling settles, with the settled state", async ({
  page,
}) => {
  await openLoop(page, 6, 430, { onSettle: true });
  await page.click("#next");
  await expect(page.locator("output")).toHaveText("1/6");
  await expect
    .poll(() =>
      page.evaluate(() =>
        (
          window as unknown as { settleCalls: string[] }
        ).settleCalls.at(-1),
      ),
    )
    .toBe("1/6");
});

it("works through the sushi aliases", async ({ page }) => {
  await openLoop(page, 6, 430, { aliases: true, onSettle: true });
  await expect(page.locator("output")).toHaveText("0/6");
  // #next and #prev call nextPlate() and prevPlate()
  await page.click("#next");
  await expect(page.locator("output")).toHaveText("1/6");
  await page.evaluate(() =>
    (
      window as unknown as { loop: { order: (index: number) => void } }
    ).loop.order(3),
  );
  await expect(page.locator("output")).toHaveText("3/6");
  await page.click("#prev");
  await expect(page.locator("output")).toHaveText("2/6");
  // onRest hears about the settled state, like onSettle
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { settleCalls: string[] }).settleCalls.at(-1),
      ),
    )
    .toBe("2/6");

  // onRestock is called for each clone, like onClone
  await openLoop(page, 2, 150, { aliases: true, onClone: true });
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { cloneCalls: string[] }).cloneCalls.length,
      ),
    )
    .toBe(16);
  // gochisosama() restores the original order, like destroy()
  await page.click("#destroy");
  await expect(page.locator("#scroller li")).toHaveText(["0", "1"]);
  await expect(page.locator("li[inert]")).toHaveCount(0);
});

it("runs autoplay as omakase, and stop() and spin() control it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openLoop(page, 6, 430, { aliases: true, autoplay: 300 });
  await expect(page.locator("output")).toHaveText("0/6");
  // The belt starts moving on its own
  await expect(page.locator("output")).not.toHaveText("0/6", {
    timeout: 5000,
  });
  await page.evaluate(() =>
    (window as unknown as { loop: { stop: () => void } }).loop.stop(),
  );
  // Let the scroll in flight settle, then the position stays where it stopped
  await page.waitForTimeout(600);
  const stopped = await page.locator("output").textContent();
  await page.waitForTimeout(1200);
  await expect(page.locator("output")).toHaveText(stopped ?? "");
  await page.evaluate(() =>
    (window as unknown as { loop: { spin: () => void } }).loop.spin(),
  );
  await expect(page.locator("output")).not.toHaveText(stopped ?? "", {
    timeout: 5000,
  });
});
