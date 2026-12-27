import { expect, test as it, type Page } from "@playwright/test";

const LUNCH = ["Tuna", "Salmon", "Egg", "Squid", "Yellowtail", "Eel"];
const DINNER = ["Urchin", "Roe", "Shrimp", "Octopus", "Mackerel", "Scallop", "Crab"];

const EXAMPLE_LIST = [
  { name: "vanilla", url: "/examples/vanilla/", canChange: false },
  { name: "react", url: "/examples/react/", canChange: true },
  { name: "preact", url: "/examples/preact/", canChange: true },
  { name: "vue", url: "/examples/vue/", canChange: true },
  { name: "astro", url: "http://localhost:5180/", canChange: false },
];

/** The 4 items visible when the leftmost one is at `from` */
const pick = (items: string[], from: number) =>
  [0, 1, 2, 3].map((n) => items[(from + n) % items.length]);

/** Returns the visible items from left to right */
const listVisible = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector(".scroller")?.getBoundingClientRect();
    return [...document.querySelectorAll(".scroller li")]
      .filter((item) => {
        const { left, right } = item.getBoundingClientRect();
        return frame && right > frame.left + 1 && left < frame.right - 1;
      })
      .map((item) => item.textContent);
  });

for (const { name, url, canChange } of EXAMPLE_LIST) {
  it(`${name}: loops back to the first item`, async ({ page }) => {
    const errorList: string[] = [];
    page.on("pageerror", (error) => errorList.push(error.message));
    await page.goto(url);
    await expect(page.locator("output")).toHaveText("1 / 6");
    for (let i = 1; i <= 7; i++) {
      await page.getByText("Next").click();
      await expect.poll(() => listVisible(page)).toEqual(pick(LUNCH, i));
      await expect(page.locator("output")).toHaveText(`${(i % 6) + 1} / 6`);
    }
    expect(errorList).toEqual([]);
  });

  if (!canChange) continue;
  it(`${name}: loops after the items are replaced`, async ({
    page,
  }) => {
    const errorList: string[] = [];
    page.on("pageerror", (error) => errorList.push(error.message));
    await page.goto(url);
    await expect(page.locator("output")).toHaveText("1 / 6");
    await page.getByText("Next").click();
    await expect.poll(() => listVisible(page)).toEqual(pick(LUNCH, 1));

    await page.getByText("Change the menu").click();
    await expect(page.locator("output")).toHaveText("1 / 7");
    await expect.poll(() => listVisible(page)).toEqual(pick(DINNER, 0));
    await page.getByText("Previous").click();
    await expect.poll(() => listVisible(page)).toEqual(pick(DINNER, 6));
    expect(errorList).toEqual([]);
  });
}
