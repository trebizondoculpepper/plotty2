import { expect, test, type Page } from "@playwright/test";
import { inspectorNamed } from "./inspector.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import type { Story } from "../src/model/story.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const tagWindow = (page: Page) => inspectorNamed(page, "Tag window");
const inWindow = (page: Page, name: string) =>
  tagWindow(page).getByRole("button", { name, exact: true });
const linked = (page: Page) =>
  tagWindow(page).getByRole("region", { name: "Scenes with this tag" }).getByRole("listitem");
const lane = (page: Page, tag: string) => page.getByRole("region", { name: tag, exact: true });

/** Ash and Rose have the shoe, and Fog has it unplaced. */
function tagged(): Story {
  const story = example();
  const look = { type: "thing" as const, icon: "", description: "", otherNames: [], notes: "" };
  const roles = new Map([
    ["Ash", "made"],
    ["Rose", "lost"],
    ["Fog", ""],
  ]);
  return {
    ...story,
    tags: [
      { ...look, id: "tshoe", name: "The shoe", color: "#1565c0", icon: "👠" },
      { ...look, id: "tclock", name: "The clock", color: "#aa3333" },
    ],
    scenes: story.scenes.map((scene) => {
      const role = roles.get(scene.title);
      return role === undefined
        ? { ...scene, tags: [] }
        : { ...scene, tags: [{ tag: "tshoe", intensity: 2, role }] };
    }),
  };
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.clock.install();
  await openScenes(page, tagged());
  await tab(page, "Threads").click();
  await page.clock.runFor(1000);
});

test("the window lists the scenes of a tag, and opens each in the Scene Inspector", async ({
  page,
}) => {
  await button(page, "The shoe").last().click();
  await expect(tagWindow(page)).toBeFocused();
  await expect(linked(page).getByRole("button", { name: / — / })).toHaveText([
    "Introduced — Ash",
    "Last seen — Rose",
    "Unplaced — Fog",
  ]);
  await expectAccessible(page);
  // On the two sides, both show.
  await button(page, "Move Tag window to the left").click();
  await inWindow(page, "Last seen — Rose").click();
  const editor = inspectorNamed(page, "Scene Inspector");
  await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Rose");
  await expect(inWindow(page, "Last seen — Rose")).toHaveAttribute("aria-current", "true");

  // Escape closes the window with the focus, and only that one.
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(inWindow(page, "Last seen — Rose")).toBeFocused();
  await inWindow(page, "Introduced — Ash").click();
  await inWindow(page, "Last seen — Rose").focus();
  await page.keyboard.press("Escape");
  await expect(tagWindow(page)).toHaveCount(0);
  await expect(editor).toBeVisible();
  await expect(button(page, "The shoe").last()).toBeFocused();
});

test("what changes in the window shows in the view behind it at once", async ({ page }) => {
  await button(page, "The shoe").last().click();
  const ash = linked(page).filter({ hasText: "Ash" });
  await ash.getByRole("combobox", { name: "Role in this scene" }).fill("a gift");
  await page.keyboard.press("Tab");
  await expect(lane(page, "The shoe").getByRole("listitem").first()).toContainText("a gift");

  await tagWindow(page).getByRole("combobox", { name: "Scene to add" }).selectOption("Snow");
  await inWindow(page, "+ Add scene").click();
  await expect(lane(page, "The shoe").getByRole("listitem")).toHaveText([
    /Introduced — Ash/,
    /Step 1 — Snow/,
    /Last seen — Rose/,
    /Unplaced — Fog/,
  ]);
  const choices = tagWindow(page).getByRole("combobox", { name: "Scene to add" });
  await expect(choices.getByRole("option")).toHaveText(["Choose a scene…", "Mist"]);
  await inWindow(page, "Untag Rose").click();
  await expect(lane(page, "The shoe").getByRole("listitem").nth(1)).toHaveText("Last seen — Snow");

  await inWindow(page, "+ New unplaced card").click();
  await tagWindow(page).getByRole("textbox", { name: "Title of the new card" }).fill("At dawn");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(lane(page, "The shoe").getByRole("listitem").last()).toHaveText(
    "Unplaced — At dawn",
  );

  // The order of the story counts here too.
  await tab(page, "Scenes").click();
  await expect(tagWindow(page)).toBeVisible();
});

test("the tag itself is changed, and another one is chosen", async ({ page }) => {
  await button(page, "The shoe").last().click();
  const name = tagWindow(page).getByRole("textbox", { name: "Name", exact: true });
  await name.fill("the clock");
  await page.keyboard.press("Enter");
  await expect(tagWindow(page).getByRole("alert")).toContainText("Another tag is already called");
  await name.fill("The slipper");
  await page.keyboard.press("Enter");
  await expect(lane(page, "The slipper")).toBeVisible();
  await name.fill("");
  await page.keyboard.press("Tab");
  await expect(name).toHaveValue("The slipper");
  await tagWindow(page).getByRole("textbox", { name: "Notes / commentary" }).fill("Glass, or fur?");

  await inWindow(page, "Open in the library").click();
  const library = page.getByRole("dialog", { name: "Tag library" });
  await expect(library.getByRole("textbox", { name: "Name", exact: true })).toHaveValue(
    "The slipper",
  );
  await expect(library.getByRole("textbox", { name: "Notes" })).toHaveValue("Glass, or fur?");
  await library.getByRole("button", { name: "Close", exact: true }).click();

  const menu = tagWindow(page).getByRole("combobox", { name: "Tag", exact: true });
  await menu.focus();
  await menu.selectOption("The clock");
  await expect(name).toHaveValue("The clock");
  await expect(tagWindow(page)).toContainText("None yet.");
  await expect(menu).toBeFocused();
});

test("deleting needs a second click, and leaves the scenes", async ({ page }) => {
  await button(page, "The shoe").last().click();
  await inWindow(page, "Delete this tag").click();
  await page.keyboard.press("Tab");
  await inWindow(page, "Delete this tag").click();
  await inWindow(page, "Click again to confirm").click();
  await expect(tagWindow(page)).toHaveCount(0);
  await expect(tab(page, "Threads")).toBeFocused();
  await expect(lane(page, "The shoe")).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expect(lane(page, "The shoe").getByRole("listitem")).toHaveCount(3);
  await expect(tagWindow(page)).toHaveCount(0);
});

test("choosing a tag doesn’t move the page, in a window of any width but a phone’s", async ({
  page,
}) => {
  await tab(page, "Threads").click();
  const name = page
    .getByRole("region", { name: "Tags to show" })
    .getByRole("button", { name: "The shoe", exact: true });
  for (let width = 1280; width > 480; width -= 60) {
    // One width after the other.
    /* oxlint-disable no-await-in-loop */
    await page.setViewportSize({ width, height: 720 });
    const before = await name.boundingBox();
    await name.click();
    await expect(button(page, "Clear filters")).toBeVisible();
    expect((await name.boundingBox())?.y, `${width} pixels`).toBe(before?.y);
    await name.click();
    await expect(button(page, "Clear filters")).toHaveCount(0);
    /* oxlint-enable no-await-in-loop */
  }
});

test("a double click on a name in the list opens it too, also in Intensity", async ({ page }) => {
  for (const view of ["Threads", "Intensity"]) {
    await tab(page, view).click();
    const list = page.getByRole("region", { name: "Tags to show" });
    const name = list.getByRole("button", { name: "The shoe" });
    await name.dblclick();
    await expect(tagWindow(page)).toBeVisible();
    await expect(name).toHaveAttribute("aria-pressed", "false");
    await button(page, "Close Tag window").click();
    await expect(name).toBeFocused();
  }
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the window works by touch, and fits", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await button(page, "The shoe").last().tap();
    const box = await tagWindow(page).boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
    await inWindow(page, "Untag Ash").tap();
    await expect(linked(page)).toHaveCount(2);
    await expectAccessible(page);
  });
});
