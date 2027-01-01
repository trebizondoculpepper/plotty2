import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { chooseDestination } from "./destinations.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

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
    page.getByRole("listbox", { name: "Chapters" }).getByRole("option", { name: "Storm, 1 scene" }),
  ).toHaveCount(1);
  await inOrder(["Ash", "Snow", "Rose"]);

  const fog = page.getByRole("option", { name: "Fog", exact: true });
  await fog.press("Enter");
  const window = page.getByRole("region", { name: "Scene Inspector" });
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

/** Arrival and Storm each have a scene of the same title. */
function twins() {
  const story = example();
  return {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id === "ssnow" || scene.id === "srose" ? { ...scene, title: "Midnight" } : scene,
    ),
  };
}

const focused = (page: Page) => page.locator(":focus");
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveText(words);

async function chooseInSceneMenu(page: Page, name: string) {
  await page.keyboard.press("Shift+F10");
  await page.getByRole("menuitem", { name, exact: true }).focus();
  await page.keyboard.press("Enter");
}

async function expectFocus(page: Page, name: string, description: RegExp) {
  await expect(focused(page)).toHaveAccessibleName(name);
  await expect(focused(page)).toHaveAccessibleDescription(description);
}

for (const kind of ["Book", "By chapter"]) {
  test(`the scenes are read in order, with their places, in ${kind}`, async ({ page }) => {
    await openScenes(page, twins());
    await page.getByRole("tab", { name: "Wheel" }).press("Enter");
    await chooseLayout(page, kind);
    await page.getByRole("option", { name: "Ash", exact: true }).focus();
    await expectFocus(page, "Ash", /^1 of 2 in Arrival/);
    // The first step only selects the first scene.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expectFocus(page, "Midnight", /^2 of 2 in Arrival/);
    await page.keyboard.press("ArrowRight");
    await expectFocus(page, "Midnight", /^1 of 1 in Storm/);
    await page.keyboard.press("ArrowRight");
    await expectFocus(page, "Fog", /^1 of 2 of the unplaced scenes/);
    await chooseInSceneMenu(page, "Show details");
    await expectFocus(page, "Fog", /^1 of 2 of the unplaced scenes\. Its details stay open$/);
    await expectAccessible(page);
  });
}

test("a scene goes to places on both sides of a border, and out and back", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, twins());
  await page.getByRole("tab", { name: "Wheel" }).press("Enter");
  const dialog = page.getByRole("dialog", { name: /^Move / });
  async function moveTo(chapter: string, position: string) {
    await chooseInSceneMenu(page, "Move to…");
    await chooseDestination(dialog, chapter);
    await dialog.getByLabel("Position").selectOption({ label: position });
    await dialog.getByRole("button", { name: "Move" }).press("Enter");
    await expect(dialog).toHaveCount(0);
    await page.clock.runFor(1000);
  }
  await page.getByRole("option", { name: "Fog", exact: true }).focus();
  await chooseInSceneMenu(page, "Move to…");
  const angle = dialog.getByRole("spinbutton", { name: /Track angle/ });
  await angle.fill("180");
  await expect(dialog.getByLabel("Position")).toBeDisabled();
  await angle.press("Enter");
  await expect(dialog).toHaveCount(0);
  await page.clock.runFor(1000);
  await expectFocus(page, "Fog", /of the unplaced scenes/);
  await page.keyboard.press("ControlOrMeta+z");
  await expectFocus(page, "Fog", /^1 of 2 of the unplaced scenes/);
  await moveTo("Arrival", "At the end, after 2. Midnight");
  await said(page, "Fog moved: 3 of 3 in Arrival. After Midnight.");
  await moveTo("Storm", "At the start");
  await said(page, "Fog moved: 1 of 2 in Storm. Before Midnight.");
  await expectFocus(page, "Fog", /^1 of 2 in Storm/);
  await moveTo("Home", "The only one");
  await said(page, "Fog moved: 1 of 1 in Home.");
  await chooseInSceneMenu(page, "Unplace");
  await expectFocus(page, "Fog", /of the unplaced scenes/);
  await page.clock.runFor(1000);
  await page.keyboard.press("ControlOrMeta+z");
  await expectFocus(page, "Fog", /^1 of 1 in Home/);
  await page.keyboard.press("ControlOrMeta+z");
  await expectFocus(page, "Fog", /^1 of 2 in Storm/);

  // Turning changes no order.
  await page.getByRole("slider", { name: "Rotate Story" }).fill("200");
  await page.getByRole("option", { name: "Ash", exact: true }).focus();
  for (const name of ["Midnight", "Fog", "Midnight", "Mist"]) {
    await page.keyboard.press("ArrowRight");
    await expect(focused(page)).toHaveAccessibleName(name);
  }
});

test("the wheel of a chapter turns and goes back with the keys", async ({ page }) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).press("Enter");
  await chooseLayout(page, "By chapter");
  const slider = page.getByRole("slider", { name: "Rotate Arrival" });
  await expect(slider).toHaveAttribute("aria-valuetext", "0°, Ash at the top");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "359°, Ash at the top");
  await slider.fill("90");
  await expect(slider).toHaveAttribute("aria-valuetext", "90°, Snow at the top");
  await page.getByRole("button", { name: "Reset Arrival" }).press("Enter");
  await expect(slider).toBeFocused();
  await expect(slider).toHaveAttribute("aria-valuetext", "0°, Ash at the top");
});

for (const [width, height] of [
  [1000, 420],
  [320, 500],
] as const) {
  test(`the bar at the top covers no scene that has the focus, at ${width} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).press("Enter");
    await page.getByRole("option", { name: "Ash", exact: true }).focus();
    for (const name of ["Snow", "Rose", "Fog", "Mist", "Fog", "Rose", "Snow", "Ash"]) {
      await page.keyboard.press(name === "Fog" || name === "Mist" ? "ArrowRight" : "ArrowLeft");
      const seen = await focused(page).evaluate((scene) => {
        const { left, top, width: wide, height: high } = scene.getBoundingClientRect();
        // Some of the wedge must be there for the eye, wherever it is.
        return Array.from({ length: 400 }, (_, i) => [(i % 20) + 0.5, Math.floor(i / 20) + 0.5])
          .map(([x, y]) => document.elementFromPoint(left + (wide * x) / 20, top + (high * y) / 20))
          .some((element) => element !== null && scene.contains(element));
      });
      expect(seen, await focused(page).getAttribute("aria-label").then(String)).toBe(true);
    }
  });
}
