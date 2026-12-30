import { expect, test } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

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
    await expect(list("Layout").getByRole("option")).toHaveText(["Book", layout]);
    await expect(list("Layout")).toHaveValue("book");
    // Threads has a view of its own, and nothing of it is here.
    await expect(list("Show")).toHaveCount(0);
    await expect(page.getByRole("group", { name: /tags/i })).toHaveCount(0);
    await list("Layout").focus();
    await page.keyboard.press("Tab");
    await expect(list("Scene size")).toBeFocused();
    await expectAccessible(page);

    await list("Layout").focus();
    await page.keyboard.type("By");
    await expect(list("Layout")).toHaveValue("chapters");
    await expect(list("Layout")).toBeFocused();
    await expect(list("Scene size")).toBeVisible();
    await expect(page.getByRole("group", { name: "Arrangement" })).toBeVisible();
    await expect(book.nth(1)).toBeAttached();
    await expectAccessible(page);

    // The story is as it was.
    await list("Layout").selectOption("book");
    await expect(list("Layout")).toHaveValue("book");
    await expect(list("Show")).toHaveCount(0);
    await expect(page.getByText("No changes since the last file")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
