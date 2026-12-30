import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { openScenes } from "./scenes.ts";
import { expectTitle, titleField } from "./storyTitle.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const synopsis = (page: Page) => page.getByRole("textbox", { name: "Synopsis", exact: true });

test("the keys reach the page of the story, and write its title and synopsis", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await expect(page.getByRole("tab").first()).toHaveText("Story");
  await page.keyboard.press("Home");
  await expect(tab(page, "Story")).toBeFocused();
  await expect(tab(page, "Story")).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveTitle("Cinder — Story — Plotty");
  await expect(titleField(page)).toHaveValue("Cinder");
  await expectAccessible(page);

  await tabTo(page, titleField(page));
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("The Ball");
  await expectTitle(page, "The Ball");
  await page.clock.runFor(1000);
  await tabTo(page, synopsis(page));
  await page.keyboard.type("She loses a ");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("shoe");
  await page.clock.runFor(1000);

  await button(page, "Undo").press("Enter");
  await expectSaid(page, "The synopsis of the story changed.");
  await expect(synopsis(page)).toHaveText("");
  await button(page, "Redo").press("Enter");
  await expect(synopsis(page).locator("strong, b")).toHaveText("shoe");

  // Both are in the file, and the page opens again where it was.
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Save story");
  const file = readFileSync(await (await download).path(), "utf8");
  expect(file).toContain('  title: "The Ball",\n');
  expect(file).toMatch(/ {2}synopsis: "<p>She loses a <(b|strong)>shoe<\/\1><\/p>",\n/);
  await page.clock.runFor(2000);
  await page.reload();
  await expect(tab(page, "Story")).toHaveAttribute("aria-selected", "true");
  await expect(titleField(page)).toHaveValue("The Ball");
  await expect(synopsis(page)).toHaveText("She loses a shoe");
  await tab(page, "Wheel").press("Enter");
  await expect(titleField(page)).toHaveCount(0);
  await expectTitle(page, "The Ball");
});

test("a very long title fits on a small page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openScenes(page);
  await tab(page, "Story").click();
  await titleField(page).fill("A very long title that goes on and on, ".repeat(6));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);
  await titleField(page).fill("");
  await expectTitle(page, "");
  await expect(page).toHaveTitle("Story — Plotty");
});
