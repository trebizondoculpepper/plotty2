import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { chooseIn, expectOn, expectOptions, inspectIdea, inspectorNamed } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";

/** Opens each window that has the menu, with the name that it says afterwards. */
const windows: readonly (readonly [string, (page: Page) => Promise<unknown>])[] = [
  ["Scene Inspector", (page) => page.getByRole("row", { name: "Ash", exact: true }).press("Enter")],
  ["Chapter Inspector", (page) => chooseForChapter(page, "Arrival", "Chapter Inspector")],
  [
    "Tag Inspector",
    async (page) => {
      await page.getByRole("tab", { name: "Tags", exact: true }).click();
      await button(page, "+ New tag").click();
      await page.getByRole("textbox", { name: "Name of the new tag" }).fill("Mara");
      await page.keyboard.press("Enter");
      await page.locator("button[data-tag]", { hasText: "Mara" }).dblclick();
    },
  ],
  [
    "Idea Inspector",
    async (page) => {
      await page.getByRole("tab", { name: "Ideas", exact: true }).click();
      await page.getByRole("textbox", { name: "New idea" }).fill("Bells");
      await page.keyboard.press("Enter");
      await inspectIdea(page, page.getByRole("button", { name: /^Bells/ }).first());
    },
  ],
  ["Jotter", (page) => button(page, "Jotter").press("Enter")],
];

const POSITIONS = ["Dock left", "Dock right", "Float"] as const;

/** Which one is checked, and that it is the only one. */
async function expectAt(options: Locator, position: string) {
  for (const each of POSITIONS) {
    // oxlint-disable-next-line no-await-in-loop -- the menu opens for each
    await expectOn(options, each, each === position);
  }
}

for (const [name, open] of windows) {
  test(`${name}: the same positions in the same order, and the present one is checked`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await openScenes(page, example());
    await open(page);
    const own = inspectorNamed(page, new RegExp(`^${name}`));
    const options = own.locator("[data-options]");
    await expectOptions(options, [
      ...POSITIONS,
      "Keep across tabs",
      ...(name === "Jotter" ? [] : ["Follow selection"]),
      "Collapse",
      ...(name === "Jotter" ? [] : ["Open another Inspector"]),
    ]);
    await chooseIn(options, "Dock left");
    await expectSaid(page, `${name} is at the left now.`);
    await expect(options).toBeFocused();
    await expect(own).toHaveAttribute("data-dock", "left");
    await expectAt(options, "Dock left");
    // The place where it is changes nothing.
    await chooseIn(options, "Dock left");
    await expect(own).toHaveAttribute("data-dock", "left");
    await chooseIn(options, "Dock right", "click");
    await expect(own).toHaveAttribute("data-dock", "right");
    await chooseIn(options, "Float");
    await expectSaid(page, `${name} floats now.`);
    await expect(options).toBeFocused();
    await expect(own).not.toHaveAttribute("data-dock");
    await expectAt(options, "Float");

    // With the keys alone, and a screen reader hears what the choice is about.
    await page.keyboard.press("Enter");
    await expect(page.getByRole("group", { name: "Position" })).toBeVisible();
    await expect(page.getByRole("menuitemradio", { name: "Dock left" })).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(own).toHaveAttribute("data-dock", "right");

    // One place is left below the page, so there is nothing to choose. The choice comes back.
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(own).toHaveAttribute("data-dock", "bottom");
    await options.press("Enter");
    await expect(page.getByRole("menuitemcheckbox").first()).toBeVisible();
    await expect(page.getByRole("menuitemradio")).toHaveCount(0);
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1400, height: 900 });
    await expect(own).toHaveAttribute("data-dock", "right");
  });
}
