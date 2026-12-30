import { expect, test } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseLayout, gear, options } from "./wheelBar.ts";
import { expectInFile } from "./storyTitle.ts";

for (const { kind, layout, width } of [
  { kind: "novel", layout: "By chapter", width: 1300 },
  { kind: "play", layout: "By act", width: 1300 },
  { kind: "novel", layout: "By chapter", width: 320 },
  { kind: "play", layout: "By act", width: 320 },
] as const) {
  test(`the keys choose how the wheel of a ${kind} looks, ${width} pixels wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openScenes(page, { ...example(), kind });
    await page.getByRole("tab", { name: "Wheel" }).press("Enter");
    const list = (name: string) => page.getByRole("combobox", { name, exact: true });
    const book = page.getByRole("listbox", { name: /^Scenes/ });
    // Threads has a view of its own, and nothing of it is here.
    await expect(list("Show")).toHaveCount(0);
    await expect(page.getByRole("group", { name: /tags/i })).toHaveCount(0);
    await expect(list("Layout")).toHaveCount(0);
    await expect(gear(page)).toHaveAccessibleDescription("Layout: Book. Scene size: Equal");
    await gear(page).focus();
    // Nothing of the options is between the gear and the next control.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Hub", exact: true })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(gear(page)).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(options(page)).toBeVisible();
    await expect(list("Layout").getByRole("option")).toHaveText(["Book", layout]);
    await expect(list("Layout")).toHaveValue("book");
    await expect(list("Arrangement")).toHaveCount(0);
    await expectAccessible(page);

    await page.keyboard.press("Tab");
    await expect(list("Layout")).toBeFocused();
    await page.keyboard.type("By");
    await expect(list("Layout")).toHaveValue("chapters");
    await expect(list("Layout")).toBeFocused();
    await expect(page.locator("[data-wheel]").nth(1)).toBeAttached();
    await page.keyboard.press("Tab");
    await expect(list("Arrangement")).toBeFocused();
    await expect(list("Arrangement").getByRole("option")).toHaveText(["Wrap", "Continuum"]);
    await expect(list("Arrangement")).toHaveValue("rows");
    await page.keyboard.type("C");
    await expect(list("Arrangement")).toHaveValue("line");
    await expect(list("Arrangement")).toBeFocused();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press("Escape");
    await expect(options(page)).toHaveCount(0);
    await expect(gear(page)).toBeFocused();
    await expect(gear(page)).toHaveAttribute("aria-expanded", "false");
    await expect(gear(page)).toHaveAccessibleDescription(
      `Layout: ${layout}. Arrangement: Continuum. Scene size: Equal`,
    );
    await expect(list("Scene size")).toHaveCount(0);
    // Only the gear is left in the bar.
    await expect(page.getByRole("button", { name: "Hub", exact: true })).toHaveCount(0);
    await expect(book.nth(1)).toBeAttached();
    await expectAccessible(page);

    // The story is as it was.
    await chooseLayout(page, "Book");
    await expect(gear(page)).toHaveAccessibleDescription("Layout: Book. Scene size: Equal");
    await expect(list("Show")).toHaveCount(0);
    await expectInFile(page, true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
