import { expect, test } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { openScenes } from "./scenes.ts";

// The worked example in doc/accessibility/wheel.md. It uses only roles, names and keys, as someone
// does who speaks to the page and hears it. No step uses a place on the screen.
test("a scene goes from the track to the end of a chapter, by names and keys alone", async ({
  page,
}) => {
  await page.clock.install();
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).press("Enter");
  const inOrder = async (names: readonly string[]) => {
    const placed = page
      .getByRole("group", { name: "Placed scenes", exact: true })
      .getByRole("option");
    await expect(placed).toHaveCount(names.length);
    for (const [i, name] of names.entries()) {
      await expect(placed.nth(i)).toHaveAccessibleName(name);
    }
  };
  await expect(
    page.getByRole("img", { name: /^Chapters: Arrival, 2 scenes; Storm, 1/ }),
  ).toHaveCount(1);
  await inOrder(["Ash", "Snow", "Rose"]);

  const fog = page.getByRole("option", { name: "Fog", exact: true });
  await fog.press("Enter");
  const window = page.getByRole("region", { name: "Edit scene" });
  await window.getByRole("combobox", { name: "Chapter" }).selectOption({ label: "1. Arrival" });
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(window).toHaveCount(0);
  await expect(fog).toBeFocused();
  await inOrder(["Ash", "Snow", "Fog", "Rose"]);
  await page.clock.runFor(1000);

  await page.keyboard.press("ControlOrMeta+ArrowLeft");
  await expect(page.getByRole("status").filter({ hasText: "Fog moved" })).toHaveText(
    "Fog moved: 2 of 3 in Arrival. Between Ash and Snow.",
  );
  await expect(fog).toBeFocused();
  await inOrder(["Ash", "Fog", "Snow", "Rose"]);
  await page.clock.runFor(1000);

  await page.keyboard.press("ControlOrMeta+z");
  await inOrder(["Ash", "Snow", "Fog", "Rose"]);
  await expect(fog).toBeFocused();
});
