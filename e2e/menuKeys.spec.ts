import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { bands } from "./chaptersOnWheel.ts";
import { inspectorNamed, optionsOf } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { colorful, view } from "./skins.ts";

const selectAsh = (page: Page) =>
  page.getByRole("row", { name: "Ash", exact: true }).click({ position: { x: 4, y: 26 } });

interface Opener {
  readonly of: string;
  /** Without it a story without tags. */
  readonly story?: () => Story;
  /** Goes to where the button is, and gives it. */
  readonly button: (page: Page) => Promise<Locator>;
  /** The first item that can be chosen. */
  readonly first: string;
  /** What is there once that item was run. */
  readonly result: (page: Page) => Locator;
}

const OPENERS: readonly Opener[] = [
  {
    of: "scenes",
    button: async (page) => {
      await selectAsh(page);
      return button(page, "Scene actions");
    },
    first: "Scene Inspector",
    result: (page) => inspectorNamed(page, /^Scene Inspector/),
  },
  {
    of: "a chapter",
    button: (page) => Promise.resolve(button(page, "Menu of Storm")),
    first: "Chapter Inspector",
    result: (page) => inspectorNamed(page, /^Chapter Inspector/),
  },
  {
    of: "a scene in the table of Intensity",
    story: colorful,
    button: async (page) => {
      await view(page, "Intensity").click();
      await button(page, "Table").press("Enter");
      return button(page, "Scene actions for Ash");
    },
    first: "Scene Inspector",
    result: (page) => inspectorNamed(page, /^Scene Inspector/),
  },
  {
    of: "Plotty",
    button: (page) => Promise.resolve(button(page, "Menu")),
    first: "New story",
    result: (page) => page.getByRole("dialog"),
  },
  {
    of: "an Inspector",
    button: async (page) => {
      await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
      await optionsOf(page).press("Enter");
      await page.getByRole("menuitemradio", { name: "Dock right" }).press("Enter");
      return optionsOf(page);
    },
    first: "Dock left",
    result: (page) => page.locator('[data-dock="left"]'),
  },
];

const item = (page: Page, name: string) =>
  page.getByRole("menu").locator("[role^=menuitem]").filter({ hasText: name }).first();

for (const { of, story = example, button: find, first, result } of OPENERS) {
  test(`\`Return\` and \`Return\` runs the first item in the menu of ${of}`, async ({ page }) => {
    await openScenes(page, story());
    const opener = await find(page);
    for (const key of ["Space", "Enter"]) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      await opener.press(key);
      // oxlint-disable-next-line no-await-in-loop -- the same
      await expect(item(page, first)).toBeFocused();
      if (key === "Enter") break;
      // oxlint-disable-next-line no-await-in-loop -- the same
      await page.keyboard.press("Escape");
      // oxlint-disable-next-line no-await-in-loop -- the same
      await expect(page.getByRole("menu")).toHaveCount(0);
    }
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(result(page).first()).toBeVisible();
  });

  test(`a press without a pointer, as by a screen reader, goes to the first item in the menu of ${of}`, async ({
    page,
  }) => {
    await openScenes(page, story());
    await (await find(page)).evaluate((element: HTMLElement) => element.click());
    await expect(item(page, first)).toBeFocused();
  });
}

test("`Return` on a chapter of the Wheel opens its menu at the first item", async ({ page }) => {
  await openScenes(page, example());
  await view(page, "Wheel").click();
  await bands(page).first().press("Enter");
  await expect(item(page, "Chapter Inspector")).toBeFocused();
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one", "region"]);
  await page.keyboard.press("Enter");
  await expect(inspectorNamed(page, /^Chapter Inspector/)).toBeVisible();
});

test("`Return` that is held down opens the menu and runs nothing", async ({ page }) => {
  await openScenes(page, example());
  await selectAsh(page);
  await button(page, "Scene actions").focus();
  await page.keyboard.down("Enter");
  await expect(item(page, "Scene Inspector")).toBeFocused();
  // Each more without letting go is a repeat.
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(item(page, "Scene Inspector")).toBeFocused();
  await expect(inspectorNamed(page, /^Scene Inspector/)).toHaveCount(0);
});

test("an arrow key goes on from the first item", async ({ page }) => {
  await openScenes(page, example());
  await selectAsh(page);
  await button(page, "Scene actions").press("Enter");
  await expect(item(page, "Scene Inspector")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Jotter")).toBeFocused();
});
