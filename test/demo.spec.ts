import { readFile } from "node:fs/promises";
import { expect, test as it, type Page } from "@playwright/test";

const current = (page: Page) =>
  page.locator('#hero .dots [aria-current="true"]');

/** Moves the pointer off the carousel, which would otherwise wait */
const leave = (page: Page) => page.mouse.move(0, 700);

it.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/demo/");
  await leave(page);
  await expect(current(page)).toHaveAccessibleName("Tuna");
});

it("goes to the chosen item", async ({ page }) => {
  await page.getByRole("button", { name: "Pause" }).click();
  for (const name of ["Squid", "Eel", "Salmon"]) {
    await page.getByRole("button", { name }).click();
    await expect(current(page)).toHaveAccessibleName(name);
    await expect(page.locator("#hero li:not([inert]) h2")).toHaveText(name);
  }
});

it("moves by itself", async ({ page }) => {
  await page.clock.runFor(4500);
  await expect(current(page)).toHaveAccessibleName("Salmon");
  await page.clock.runFor(6000);
  await expect(current(page)).toHaveAccessibleName("Egg");
});

it("waits while hovered", async ({ page }) => {
  await page.locator("#hero .scroller").hover();
  await page.clock.runFor(10000);
  await expect(current(page)).toHaveAccessibleName("Tuna");
  await leave(page);
  await page.clock.runFor(4500);
  await expect(current(page)).toHaveAccessibleName("Salmon");
});

it("stops while paused, and resumes", async ({ page }) => {
  await page.getByRole("button", { name: "Pause" }).click();
  await leave(page);
  await page.clock.runFor(10000);
  await expect(current(page)).toHaveAccessibleName("Tuna");
  await page.getByRole("button", { name: "Play" }).click();
  await leave(page);
  await page.clock.runFor(4500);
  await expect(current(page)).toHaveAccessibleName("Salmon");
});

it("does not move by itself when reduced motion is preferred", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.runFor(10000);
  await expect(current(page)).toHaveAccessibleName("Tuna");
});

for (const name of ["carousel", "list"]) {
  it(`runs the ${name} code shown on the page`, async ({ page }) => {
    const code = await readFile(`demo/code-${name}.txt`, "utf8");
    await expect(page.locator(`#code-${name}`)).toHaveText(code);
    await expect(
      page.locator(`#code-${name} span[style*=color]`).first(),
    ).toBeVisible();

    await page.route("**/shown-code", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><body style="width: 430px">${code.replace('"kaiten-scroller"', '"/src/index.ts"')}`,
      }),
    );
    await page.goto("/shown-code");
    const first = page.locator("li:not([inert])").first();
    await expect(page.locator("li[inert]").first()).toBeAttached();
    await expect(first).toHaveText("Tuna");
    await page.locator("#next").click();
    await page.clock.runFor(1000);
    await expect(first).toHaveText("Salmon");
  });
}
