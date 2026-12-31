import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chooseInMenu, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, colorful, settings, SKIN_NAMES, view } from "./skins.ts";
import { expectInFile } from "./storyTitle.ts";

const cursor = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => getComputedStyle(element).cursor);

const pointers = (page: Page) => page.getByRole("switch", { name: "Themed pointers" });

test("every skin has a pointer that can be drawn, and a point in it that clicks", async ({
  page,
}) => {
  await openScenes(page);
  const seen = new Set<string>();
  for (const name of SKIN_NAMES) {
    await choose(page, name);
    const value = await cursor(page, "body");
    const [, drawing, x, y] = /^url\("(data:.+)"\) (\d+) (\d+), auto$/.exec(value) ?? [];
    expect(drawing, name).toBeDefined();
    seen.add(drawing);
    // Something is drawn close to the point that clicks.
    const drawn = await page.evaluate(
      async ([source, left, top]) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = new OffscreenCanvas(32, 32);
        const paint = canvas.getContext("2d")!;
        paint.drawImage(image, 0, 0);
        const near = paint.getImageData(Number(left) - 1, Number(top) - 1, 3, 3).data;
        const opaque = near.filter((_, i) => i % 4 === 3 && near[i] > 100).length;
        return { width: image.naturalWidth, height: image.naturalHeight, isDrawn: opaque > 0 };
      },
      [drawing, x, y],
    );
    expect(drawn, name).toEqual({ width: 32, height: 32, isDrawn: true });
  }
  expect(seen.size).toBe(SKIN_NAMES.length);
});

test("the keyboard turns the pointers off, for every skin and after a reload", async ({ page }) => {
  await openScenes(page);
  await loadFile(page, example());
  await chooseInMenu(page, "System settings");
  await expect(pointers(page)).toBeChecked();
  await expect(pointers(page)).toHaveAccessibleDescription(/the pointer of your computer shows/);
  await pointers(page).focus();
  await page.keyboard.press("Space");
  await expect(pointers(page)).not.toBeChecked();
  await expect(pointers(page)).toBeFocused();
  expect(await cursor(page, "body")).toBe("auto");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(settings(page)).toHaveCount(0);
  // It is no part of the story.
  await expectInFile(page, true);
  await choose(page, "Neon");
  expect(await cursor(page, "body")).toBe("auto");
  await page.reload();
  await expect(button(page, "Menu")).toBeVisible();
  expect(await cursor(page, "body")).toBe("auto");
  await chooseInMenu(page, "System settings");
  await page.getByText("Themed pointers").click();
  await expect(pointers(page)).toBeChecked();
  expect(await cursor(page, "body")).toContain("url(");
});

test("whatever has a pointer of its own keeps it", async ({ page }) => {
  await openScenes(page, colorful());
  expect(await cursor(page, "main")).toContain("url(");
  expect(await cursor(page, "main button:enabled:not([aria-disabled])")).toBe("pointer");
  expect(await cursor(page, 'input[type="text"]')).toBe("text");
  await view(page, "Text").click();
  // The first text of a page can still be taking its place.
  await expect.poll(() => cursor(page, '[data-part="paper"] p')).toBe("text");
});

test("a computer with colours of its own keeps its pointer", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openScenes(page);
  expect(await cursor(page, "body")).toBe("auto");
});
