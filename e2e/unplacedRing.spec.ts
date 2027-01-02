import { expect, test, type Page } from "@playwright/test";
import { middleOf, SIZE_OF_BOOK, STORY_RIM } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { button, tabTo } from "./byName.ts";
import { chooseDestination } from "./destinations.ts";
import { expectCan, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectInFile } from "./storyTitle.ts";
import { chooseLayout, gear, options } from "./wheelBar.ts";

const show = (page: Page) => page.getByRole("switch", { name: "Show unplaced ring" });
const drawing = (page: Page) => page.getByRole("group", { name: "Wheel", exact: true });
const slider = (page: Page, part: "Story" | "Unplaced") =>
  page.getByRole("slider", { name: `Rotate ${part}` });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const unplaced = (page: Page) => page.getByRole("group", { name: "Unplaced scenes" });
const shape = (page: Page, name: string) =>
  scene(page, name).locator("path").first().getAttribute("d");
const reset = (page: Page) => button(page, "Reset");

async function openWheel(page: Page) {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(unplaced(page)).toBeVisible();
}

async function turnRing(page: Page) {
  await gear(page).click();
  await show(page).click();
  await page.keyboard.press("Escape");
  await expect(options(page)).toHaveCount(0);
}

/** Drags the ring of the story by about 30 degrees. */
async function dragStory(page: Page) {
  await page.evaluate(() => scrollTo(0, 0));
  const box = await drawing(page).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const radius = (middleOf(STORY_RIM) * box.width) / SIZE_OF_BOOK;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  // Up at the left, where nothing lies over it.
  const at = (angle: number) =>
    page.mouse.move(x - radius * Math.cos(angle), y - radius * Math.sin(angle), { steps: 4 });
  await at(0.7);
  await page.mouse.down();
  await at(1.2);
  await page.mouse.up();
}

test("the keys hide the ring and bring it back as it was, and the focus stays on the switch", async ({
  page,
}) => {
  await openWheel(page);
  await slider(page, "Story").fill("40");
  await slider(page, "Unplaced").fill("90");
  const fog = await shape(page, "Fog");
  const wide = async () => (await scene(page, "Ash").locator("path").first().boundingBox())?.width;
  const before = (await wide()) ?? 0;

  await gear(page).press("Enter");
  await expect(show(page)).toBeChecked();
  await tabTo(page, show(page));
  await page.keyboard.press("Space");
  await expect(show(page)).not.toBeChecked();
  await expect(show(page)).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(gear(page)).toBeFocused();
  await expect(gear(page)).toHaveAccessibleDescription(/Unplaced ring: Hidden$/);

  // All of it is gone, and the story fills the room.
  await expect(unplaced(page)).toHaveCount(0);
  await expect(scene(page, "Fog")).toHaveCount(0);
  await expect(slider(page, "Unplaced")).toHaveCount(0);
  await expect(page.locator('[data-rim="what is unplaced"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Add an unplaced/ })).toHaveCount(0);
  await expect(page.locator("[data-add='unplaced']")).toHaveCount(0);
  expect((await wide()) ?? 0).toBeGreaterThan(before * 1.1);
  await expectAccessible(page);

  // The story turns alone, also by "Reset" and from a ring that Shift would turn both by.
  await expect(reset(page)).toBeEnabled();
  await page.keyboard.down("Shift");
  await dragStory(page);
  await page.keyboard.up("Shift");
  await expect(slider(page, "Story")).not.toHaveValue("40");
  await reset(page).click();
  await expect(slider(page, "Story")).toHaveValue("0");
  await expect(reset(page)).toBeDisabled();
  await turnRing(page);
  await expect(slider(page, "Unplaced")).toHaveValue("90");
  expect(await shape(page, "Fog")).toBe(fog);
  await expect(gear(page)).not.toHaveAccessibleDescription(/Unplaced ring/);
  await reset(page).click();
  await expect(slider(page, "Unplaced")).toHaveValue("0");

  await expectCan(page, "Undo", false);
  await expectInFile(page, true);
});

test("it stays hidden after a refresh, in another story and without the rotation controls", async ({
  page,
}) => {
  await openWheel(page);
  await turnRing(page);
  await button(page, "Hide rotation controls").click();
  await expect(gear(page)).toHaveAccessibleDescription(
    /Rotation controls: Hidden\. Unplaced ring: Hidden$/,
  );
  await page.reload();
  await expect(scene(page, "Ash")).toBeVisible();
  await expect(unplaced(page)).toHaveCount(0);
  await loadFile(page, { ...example(), title: "Another" });
  await expect(scene(page, "Ash")).toBeVisible();
  await expect(unplaced(page)).toHaveCount(0);
  const before = (await shape(page, "Ash")) ?? "";
  await dragStory(page);
  await expect(scene(page, "Ash").locator("path").first()).not.toHaveAttribute("d", before);

  // By chapter what is unplaced shows as before, and there is no such switch.
  await chooseLayout(page, "By chapter");
  await expect(scene(page, "Fog")).toBeVisible();
  await gear(page).click();
  await expect(options(page)).toBeVisible();
  await expect(show(page)).toHaveCount(0);
});

test("nothing can be dropped or added where the ring was, and a selected scene stays selected", async ({
  page,
}) => {
  await openWheel(page);
  await scene(page, "Fog").click();
  await expect(scene(page, "Fog")).toHaveAttribute("aria-selected", "true");
  await turnRing(page);
  await expect(page.locator('[data-part="grip"][data-scene="sfog"]')).toHaveCount(0);
  await turnRing(page);
  await expect(scene(page, "Fog")).toHaveAttribute("aria-selected", "true");
  await turnRing(page);

  await scene(page, "Snow").press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Add unplaced scene here" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await scene(page, "Snow").click();
  const grip = await page.locator('[data-part="grip"][data-scene="ssnow"]').boundingBox();
  const wheel = await drawing(page).boundingBox();
  if (!grip || !wheel) throw new Error("Not on the page");
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(wheel.x + wheel.width / 2, wheel.y + wheel.height * 0.5, { steps: 4 });
  await page.mouse.move(wheel.x + 4, wheel.y + wheel.height / 2, { steps: 4 });
  await expect(page.getByText("Nowhere", { exact: true })).toBeVisible();
  await page.mouse.up();
  await expectCan(page, "Undo", false);
});

for (const how of ["the key", "the menu", "the window"]) {
  const leaves = async (page: Page, name: string) => {
    await scene(page, name).focus();
    await page.keyboard.press("Enter");
    await expect(scene(page, name)).toHaveAttribute("aria-selected", "true");
    await scene(page, name).focus();
    if (how === "the key") await page.keyboard.press("u");
    else {
      await page.keyboard.press("Shift+F10");
      const item = how === "the menu" ? "Unplace" : "Move to…";
      await page.getByRole("menuitem", { name: item, exact: true }).press("Enter");
    }
    if (how === "the window") {
      const dialog = page.getByRole("dialog");
      await chooseDestination(dialog, "Unplaced");
      await dialog.getByRole("button", { name: "Move", exact: true }).click();
    }
    await expect(scene(page, name)).toHaveCount(0);
  };

  test(`when a scene leaves the book by ${how}, the focus goes to the next one, and at last to the tab`, async ({
    page,
  }) => {
    const story = example();
    const scenes = story.scenes.filter(({ id }) => id !== "ssnow");
    await openScenes(page, { ...story, scenes });
    await page.getByRole("tab", { name: "Wheel" }).click();
    await turnRing(page);
    await leaves(page, "Ash");
    await expect(scene(page, "Rose")).toBeFocused();
    await leaves(page, "Rose");
    await expect(page.getByText(/^No placed scenes\./)).toBeVisible();
    await expect(page.getByRole("tab", { name: "Wheel" })).toBeFocused();
    await turnRing(page);
    await expect(unplaced(page).getByRole("option", { name: "Rose" })).toBeVisible();
  });
}

test("when Undo or Redo takes a scene out of the book, the focus goes to the next one, and at last to the tab", async ({
  page,
}) => {
  const story = example();
  await openScenes(page, {
    ...story,
    scenes: story.scenes.filter(({ chapter }) => chapter === null),
  });
  const tab = page.getByRole("tab", { name: "Wheel" });
  await tab.click();
  for (const name of ["Fog", "Mist"]) {
    await scene(page, name).press("Shift+F10");
    await page.getByRole("menuitem", { name: "Move to…", exact: true }).press("Enter");
    const dialog = page.getByRole("dialog");
    await chooseDestination(dialog, "Arrival");
    await dialog.getByRole("button", { name: "Move", exact: true }).click();
    await expect(unplaced(page).getByRole("option", { name, exact: true })).toHaveCount(0);
    // Each is a step of its own.
    await page.waitForTimeout(800);
  }
  await turnRing(page);

  await scene(page, "Mist").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(scene(page, "Mist")).toHaveCount(0);
  await expect(scene(page, "Fog")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(scene(page, "Fog")).toHaveCount(0);
  await expect(tab).toBeFocused();

  // What is unplaced by hand, brought back and unplaced again.
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(scene(page, "Fog")).toBeVisible();
  await expect(tab).toBeFocused();
  await scene(page, "Fog").press("Enter");
  await scene(page, "Fog").press("u");
  await expect(tab).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await scene(page, "Fog").focus();
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(scene(page, "Fog")).toHaveCount(0);
  await expect(tab).toBeFocused();
});

test("without a placed scene it says where the others are", async ({ page }) => {
  const story = example();
  await openScenes(page, {
    ...story,
    scenes: story.scenes.filter(({ chapter }) => chapter === null),
  });
  await page.getByRole("tab", { name: "Wheel" }).click();
  await turnRing(page);
  await expect(page.getByText(/^No placed scenes\./)).toBeVisible();
  await expectAccessible(page);
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true });

  test("the switch hides the ring, and nothing is wider than the page", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openWheel(page);
    await gear(page).tap();
    await show(page).tap();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(unplaced(page)).toHaveCount(0);
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test("details that are kept open of an unplaced scene go and come back with the ring", async ({
  page,
}) => {
  await openWheel(page);
  const details = (name: string) => page.getByRole("region", { name: `Details of ${name}` });
  for (const name of ["Ash", "Fog"]) {
    await scene(page, name).focus();
    await page.keyboard.press("Space");
    await expect(details(name)).toBeVisible();
  }
  await turnRing(page);
  await expect(details("Fog")).toHaveCount(0);
  await expect(details("Ash")).toBeVisible();
  await expectAccessible(page);
  // Closing what shows leaves what waits.
  await scene(page, "Ash").focus();
  await page.keyboard.press("Escape");
  await expect(details("Ash")).toHaveCount(0);

  await turnRing(page);
  await expect(details("Ash")).toHaveCount(0);
  await expect(details("Fog")).toBeVisible();
  await button(page, "Close details of Fog").press("Enter");
  await expect(details("Fog")).toHaveCount(0);
  await expect(scene(page, "Fog")).toBeFocused();
});
