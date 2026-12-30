import { chooseShown } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { linkTag } from "../src/model/tagLinks.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name });
const tip = (page: Page) => page.getByRole("note");
const gotIt = (page: Page) => tip(page).getByRole("button", { name: "Got it" });
const news = (page: Page) => page.getByRole("region", { name: "About autosave" });

/** With a tag, and a note on a passage. */
function withTag(): Story {
  const added = addTag(example(), "Kindness");
  if (!added.ok) throw new Error(added.problem);
  const linked = linkTag(added.story, "sash", added.thing.id);
  if (!linked.ok) throw new Error(linked.problem);
  return {
    ...linked.story,
    scenes: linked.story.scenes.map((scene) =>
      scene.id === "sash" ? { ...scene, text: "<p>Slow fog came.</p>" } : scene,
    ),
  };
}

async function openNote(page: Page) {
  await view(page, "Scenes").click();
  await page.locator('[data-scene="sash"]').click({ position: { x: 100, y: 4 } });
  await button(page, "Edit scene").click();
  const edit = page.getByRole("region", { name: "Edit scene" });
  await edit.getByRole("textbox", { name: "Main text" }).getByText("Slow").dblclick();
  await edit
    .getByRole("toolbar", { name: "Format of Main text" })
    .getByRole("button", { name: "+ Add note" })
    .click();
}

test("each tip shows where it helps, until it is closed once", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await expect(tip(page)).toHaveCount(0);

  await view(page, "Wheel").click();
  await expect(tip(page)).toContainText("Drag an unplaced scene from the outer track");
  await expectAccessible(page);
  await chooseShown(page, "Threads");
  await expect(tip(page)).toContainText("Drag a tag’s dot onto a scene to link them");
  await expectAccessible(page);
  await gotIt(page).click();
  await expect(tip(page)).toHaveCount(0);
  // Closing one leaves the others.
  await chooseShown(page, "Story");
  await expect(tip(page)).toContainText("outer track");
  await gotIt(page).click();
  await expect(tip(page)).toHaveCount(0);

  await view(page, "Intensity").click();
  await expect(tip(page)).toContainText("Drag a point up or down to set its intensity");
  await expectAccessible(page);
  await gotIt(page).click();
  await expect(tip(page)).toHaveCount(0);

  await openNote(page);
  await expect(tip(page)).toContainText("Each note is an idea too");
  await expectAccessible(page);
  await gotIt(page).click();
  await expect(tip(page)).toHaveCount(0);

  await page.reload();
  for (const name of ["Wheel", "Intensity"]) {
    await view(page, name).click();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
    await expect(tip(page)).toHaveCount(0);
  }
  await expect(news(page)).toHaveCount(0);
});

test("Reset tips brings all of them back, and leaves the story alone", async ({ page }) => {
  await openScenes(page, withTag());
  await view(page, "Wheel").click();
  await gotIt(page).click();
  await view(page, "Intensity").click();
  await gotIt(page).click();
  await chooseInMenu(page, "System settings");
  await button(page, "Reset tips").click();
  await expect(page.getByText("Tips show again until you close them.")).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(tip(page)).toContainText("Drag a point");
  await expect(news(page)).toBeVisible();
  await expect(page.getByText("✓ No changes since the last file")).toBeVisible();
  await view(page, "Wheel").click();
  await expect(tip(page)).toContainText("outer track");
});

test("with the keyboard the focus goes on after a tip", async ({ page }) => {
  await openScenes(page);
  await view(page, "Wheel").click();
  await gotIt(page).focus();
  await page.keyboard.press("Enter");
  await expect(tip(page)).toHaveCount(0);
  await expect(page.locator('[data-scene="sash"]')).toBeFocused();
});

test("there is no tip without anything to try it on", async ({ page }) => {
  const story = example();
  await openScenes(page, { ...story, scenes: story.scenes.filter(({ chapter }) => chapter) });
  await view(page, "Wheel").click();
  await expect(page.locator('[data-scene="sash"]')).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await chooseShown(page, "Threads");
  await expect(tip(page)).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger closes a tip", async ({ page }) => {
    await openScenes(page, withTag());
    await view(page, "Wheel").tap();
    await expectAccessible(page);
    await gotIt(page).tap();
    await expect(tip(page)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
