import { expect, test as it, type Page } from "@playwright/test";

const MODULE = "/src/index.ts";

/** 幅 100px・間隔 10px の項目を並べ、途切れず送れるようにする */
async function openLoop(page: Page, count: number, width: number) {
  await page.goto("/test/");
  await page.evaluate(
    async ({ count, width, path }) => {
      const itemList = Array.from(
        { length: count },
        (_, i) =>
          `<li style="flex:0 0 100px;height:40px;scroll-snap-align:start"><a href="#${i}">${i}</a></li>`,
      ).join("");
      document.body.innerHTML = `<div id="scroller" style="width:${width}px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth"><ul style="display:flex;gap:10px;width:max-content;margin:0;padding:0;list-style:none">${itemList}</ul></div><button id="prev">前</button><button id="next">次</button><button id="destroy">やめる</button><output></output>`;
      const find = (selector: string) =>
        document.querySelector(selector) as HTMLElement;
      const { createKaitenScroller } = await import(path);
      const loop = createKaitenScroller({
        scroller: find("#scroller"),
        list: find("#scroller ul"),
        onChange: (state: { count: number; current: number }) => {
          find("output").textContent = `${state.current}/${state.count}`;
        },
      });
      find("#prev").onclick = () => loop.send(-1);
      find("#next").onclick = () => loop.send(1);
      find("#destroy").onclick = () => loop.destroy();
    },
    { count, width, path: MODULE },
  );
  await expect(page.locator("output")).not.toBeEmpty();
}

/** 見えている項目の番号を、左から順に返す */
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

it("次へ送り続けると、最後の次に最初の項目が続く", async ({ page }) => {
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

it("最初の項目から前へ送ると、最後の項目が出る", async ({ page }) => {
  await openLoop(page, 6, 430);
  await page.click("#prev");
  await expect.poll(() => listVisible(page)).toEqual([5, 0, 1, 2]);
  await expect(page.locator("output")).toHaveText("5/6");
});

it("続けて 4 回押すと、4 つ先へ送る", async ({ page }) => {
  await openLoop(page, 8, 430);
  await page.evaluate(() => {
    const next = document.querySelector("#next") as HTMLElement;
    for (let i = 0; i < 4; i++) next.click();
  });
  await expect.poll(() => listVisible(page)).toEqual([4, 5, 6, 7]);
});

it("項目が少なくても、途切れず送れる", async ({ page }) => {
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

it("すべて収まるときは、送らない", async ({ page }) => {
  await openLoop(page, 3, 430);
  await expect(page.locator("output")).toHaveText("0/0");
  await page.click("#next");
  expect(await listVisible(page)).toEqual([0, 1, 2]);
});

it("幅が変わっても、左端の項目は変わらない", async ({ page }) => {
  await openLoop(page, 6, 430);
  await page.click("#next");
  await expect.poll(() => listVisible(page)).toEqual([1, 2, 3, 4]);
  await page.evaluate(() => {
    (document.querySelector("#scroller") as HTMLElement).style.width = "210px";
  });
  await expect.poll(() => listVisible(page)).toEqual([1, 2]);
});

it("Tab キーは見えている項目だけを通り、一覧の外へ抜ける", async ({ page }) => {
  await openLoop(page, 6, 430);
  const list: string[] = [];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    // 送りが止まって付け替わる時間を待つ
    await page.waitForTimeout(200);
    list.push(
      await page.evaluate(() => document.activeElement?.textContent ?? ""),
    );
  }
  expect(list).toEqual(["0", "1", "2", "3", "前"]);
});

it("並べ直すときに項目へフォーカスがあれば、フォーカスを残し、外れてから並べ直す", async ({
  page,
}) => {
  await openLoop(page, 6, 430);
  await page.keyboard.press("Tab");
  await page.evaluate(() => {
    (document.querySelector("#scroller") as HTMLElement).style.width = "210px";
  });
  await page.waitForTimeout(200);
  await expect(page.locator("a:focus")).toHaveText("0");
  await page.locator("#next").focus();
  await expect(page.locator("li:not([inert])")).toHaveCount(2);
});

it("やめると、もとの並びに戻り、すべての項目を操作できる", async ({ page }) => {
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
