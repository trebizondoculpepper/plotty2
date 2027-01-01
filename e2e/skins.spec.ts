import { expectInFile, rename } from "./storyTitle.ts";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chooseInMenu, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, colorful, SKIN_NAMES, throughScreens } from "./skins.ts";

const places = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("button, input, select, textarea, [role], h1, h2, h3")].map(
      (element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [element.tagName, element.textContent, x, y, width, height].join(" ");
      },
    ),
  );

test("the skin is chosen in System settings, with the keyboard too, and is remembered", async ({
  page,
}) => {
  await openScenes(page);
  await loadFile(page, example());
  await chooseInMenu(page, "System settings");
  await expect(page.getByRole("group", { name: "Skin" }).getByRole("radio")).toHaveCount(
    // And "System", which is one of two by the device.
    SKIN_NAMES.length + 1,
  );
  await expect(page.getByRole("radio", { name: "Paper" })).toBeFocused();
  await expect(page.getByRole("radio", { name: "Paper" })).toBeChecked();
  for (const name of SKIN_NAMES.slice(1, SKIN_NAMES.indexOf("Neon") + 1)) {
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name, exact: true })).toBeChecked();
  }
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 3, 10)");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(button(page, "Menu")).toBeFocused();
  // The story is as it was.
  await expectInFile(page, true);
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 3, 10)");
  await choose(page, "Paper");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(253, 253, 252)");
});

test("every view has the same controls in the same places, and can be read", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1400, height: 950 });
  await page.clock.install();
  await openScenes(page, colorful());
  const seen = new Map<string, readonly string[]>();
  for (const skin of ["Paper", "Neon"]) {
    await choose(page, skin);
    await throughScreens(page, async (name) => {
      await page.clock.runFor(2000);
      await page.mouse.move(0, 0);
      // The signs on the stamps count as words of the label for this rule.
      await expectAccessible(page, ["label-content-name-mismatch"]);
      const now = await places(page);
      expect(now.length).toBeGreaterThan(20);
      if (skin === "Paper") seen.set(name, now);
      else expect(now, name).toEqual(seen.get(name));
    });
  }
});

test("the windows can be read too", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 950 });
  await openScenes(page, colorful());
  await choose(page, "Neon");
  await page.locator('[data-scene="sash"]').click({ position: { x: 100, y: 4 } });
  for (const [name, opener] of [
    ["Stamps", "Stamps"],
    ["Jotter", "Jotter"],
    ["Scene Inspector", "Scene Inspector"],
  ]) {
    await button(page, opener).click();
    await expectAccessible(page);
    await button(page, `Close ${name}`).click();
  }
  await button(page, "Colour of the scene clicked last").click();
  await expect(page.getByRole("dialog", { name: "Colour of Ash" })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
});

test("the story file is the same in every skin", async ({ page }) => {
  await openScenes(page, colorful());
  const files: string[] = [];
  for (const skin of ["Paper", "Neon"]) {
    await choose(page, skin);
    await rename(page, `Skin ${files.length}`);
    const download = page.waitForEvent("download");
    await chooseInMenu(page, "Download story");
    files.push(readFileSync(await (await download).path(), "utf8").replaceAll(/Skin \d/g, "Skin"));
  }
  expect(files[1]).toBe(files[0]);
  expect(files[0]).toContain("#6a1b9a");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger changes the skin", async ({ page }) => {
    await openScenes(page, colorful());
    await chooseInMenu(page, "System settings");
    await page.getByText("Neon", { exact: true }).tap();
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 3, 10)");
    await button(page, "Close").tap();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
