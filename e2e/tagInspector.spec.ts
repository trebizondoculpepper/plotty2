import { expect, test, type Locator, type Page } from "@playwright/test";
import { openTag } from "./tagType.ts";
import { chooseIn, inspectorNamed, keepAcross, optionsOf } from "./inspector.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import type { Story } from "../src/model/story.ts";
import { chooseInMenu, loadFile } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const tagInspector = (page: Page) => inspectorNamed(page, "Tag Inspector");
const inWindow = (page: Page, name: string) =>
  tagInspector(page).getByRole("button", { name, exact: true });
const linked = (page: Page) =>
  tagInspector(page).getByRole("region", { name: "Scenes with this tag" }).getByRole("listitem");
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

test("the Inspector lists the scenes of a tag, and opens each in the Scene Inspector", async ({
  page,
}) => {
  await button(page, "The shoe").last().click();
  await expect(tagInspector(page)).toBeFocused();
  await expect(linked(page).getByRole("button", { name: / — / })).toHaveText([
    "Introduced — Ash",
    "Last seen — Rose",
    "Unplaced — Fog",
  ]);
  await expectAccessible(page);
  // On the two sides, both show.
  await chooseIn(optionsOf(page, "Tag Inspector"), "Dock left", "click");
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
  await expect(tagInspector(page)).toHaveCount(0);
  await expect(editor).toBeVisible();
  await expect(button(page, "The shoe").last()).toBeFocused();
});

test("what changes in the window shows in the view behind it at once", async ({ page }) => {
  await button(page, "The shoe").last().click();
  const ash = linked(page).filter({ hasText: "Ash" });
  await ash.getByRole("combobox", { name: "Role in this scene" }).fill("a gift");
  await page.keyboard.press("Tab");
  await expect(lane(page, "The shoe").getByRole("listitem").first()).toContainText("a gift");

  await tagInspector(page).getByRole("combobox", { name: "Scene to add" }).selectOption("Snow");
  await inWindow(page, "+ Add scene").click();
  await expect(lane(page, "The shoe").getByRole("listitem")).toHaveText([
    /Introduced — Ash/,
    /Step 1 — Snow/,
    /Last seen — Rose/,
    /Unplaced — Fog/,
  ]);
  const choices = tagInspector(page).getByRole("combobox", { name: "Scene to add" });
  await expect(choices.getByRole("option")).toHaveText(["Choose a scene…", "Mist"]);
  await inWindow(page, "Untag Rose").click();
  await expect(lane(page, "The shoe").getByRole("listitem").nth(1)).toHaveText("Last seen — Snow");

  await inWindow(page, "+ New unplaced card").click();
  await tagInspector(page).getByRole("textbox", { name: "Title of the new card" }).fill("At dawn");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(lane(page, "The shoe").getByRole("listitem").last()).toHaveText(
    "Unplaced — At dawn",
  );

  await keepAcross(tagInspector(page));
  await tab(page, "Scenes").click();
  await expect(tagInspector(page)).toBeVisible();
});

test("the tag itself is changed, and another one is chosen", async ({ page }) => {
  await button(page, "The shoe").last().click();
  const name = tagInspector(page).getByRole("textbox", { name: "Name", exact: true });
  await name.fill("the clock");
  await page.keyboard.press("Enter");
  await expect(tagInspector(page).getByRole("alert")).toContainText(
    "Another tag is already called",
  );
  await name.fill("The slipper");
  await page.keyboard.press("Enter");
  await expect(lane(page, "The slipper")).toBeVisible();
  await name.fill("");
  await page.keyboard.press("Tab");
  await expect(name).toHaveValue("The slipper");
  await tagInspector(page)
    .getByRole("textbox", { name: "Notes", exact: true })
    .fill("Glass, or fur?");

  const menu = tagInspector(page).getByRole("combobox", { name: "Tag", exact: true });
  await menu.focus();
  await menu.selectOption("The clock");
  await expect(name).toHaveValue("The clock");
  await expect(tagInspector(page)).toContainText("No scene has this tag yet.");
  await expect(menu).toBeFocused();
});

test("deleting needs a second click, and leaves the scenes", async ({ page }) => {
  await button(page, "The shoe").last().click();
  await inWindow(page, "Delete the tag The shoe").click();
  await page.keyboard.press("Tab");
  await inWindow(page, "Delete the tag The shoe").click();
  await inWindow(page, "Delete tag from 3 scenes?").click();
  await expect(tagInspector(page)).toHaveCount(0);
  await expect(tab(page, "Threads")).toBeFocused();
  await expect(lane(page, "The shoe")).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expect(lane(page, "The shoe").getByRole("listitem")).toHaveCount(3);
  await expect(tagInspector(page)).toHaveCount(0);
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
    await expect(tagInspector(page)).toBeVisible();
    await expect(name).toHaveAttribute("aria-pressed", "false");
    await button(page, "Close Tag Inspector").click();
    await expect(name).toBeFocused();
  }
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the window works by touch, and fits", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await button(page, "The shoe").last().tap();
    const box = await tagInspector(page).boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
    await inWindow(page, "Untag Ash").tap();
    await expect(linked(page)).toHaveCount(2);
    await expectAccessible(page);
  });
});

test("what is still being typed is kept when another tag is chosen, and the menu opens a tag with keys", async ({
  page,
}) => {
  await tab(page, "Tags").click();
  await openTag(page, "The shoe");
  await tagInspector(page).getByRole("textbox", { name: "Name", exact: true }).fill("The slipper");
  const clock = page.locator("button[data-tag]", { hasText: "The clock" });
  await clock.click({ button: "right" });
  await expect(page.getByRole("menu", { name: "Tag" })).toBeVisible();
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one", "region"]);
  await page.keyboard.press("Escape");
  await expect(clock).toBeFocused();
  await expect(page.locator("button[data-tag]", { hasText: "The slipper" })).toBeVisible();
  await page.keyboard.press("Shift+F10");
  await page.getByRole("menuitem", { name: "Tag Inspector" }).press("Enter");
  // The one that was open stays, in a tab of its own.
  await expect(page.getByRole("tablist", { name: "Inspectors on the right" })).toBeVisible();
  await expect(inspectorNamed(page, /^Tag Inspector: .*The clock/)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(clock).toBeFocused();
  // Selecting another tag leaves the Inspector as it is.
  await clock.click();
  await expect(clock).toHaveAttribute("aria-pressed", "true");
  await expect(tagInspector(page).getByRole("textbox", { name: "Name", exact: true })).toHaveValue(
    "The slipper",
  );
  await chooseInMenu(page, "Undo");
  await expect(page.locator("button[data-tag]", { hasText: "The shoe" })).toBeVisible();
});

test("every list of tags has the menu", async ({ page }) => {
  const opens = async (name: Locator) => {
    await name.click({ button: "right" });
    await page.getByRole("menuitem", { name: "Tag Inspector" }).click();
    await expect(tagInspector(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(tagInspector(page)).toHaveCount(0);
    await expect(name).toBeFocused();
  };
  // In the list of Threads and as the name of its lane.
  await opens(button(page, "The shoe").first());
  await opens(button(page, "The shoe").last());
  await page.getByRole("tab", { name: "Encounters" }).click();
  await opens(page.getByRole("list", { name: "Tags in Encounters" }).getByText("The shoe"));
  await tab(page, "Intensity").click();
  await opens(button(page, "The shoe").first());
});

test.describe("at 320 pixels", () => {
  test.use({ hasTouch: true });

  test("a tag opens over the page, and an idea that it leads to isn’t hidden", async ({ page }) => {
    const idea = {
      ...{ id: "i1", text: "A glass shoe", type: "event" as const, x: 14, y: 14 },
      ...{ where: "board" as const, reason: "", became: [], belongsTo: [], color: null },
      ...{ drawing: "", passages: [], tags: ["tshoe"] },
    };
    await loadFile(page, { ...tagged(), ideas: [idea] });
    await page.setViewportSize({ width: 320, height: 800 });
    await tab(page, "Tags").click();
    await page.locator("button[data-tag]", { hasText: "The shoe" }).tap();
    await expectAccessible(page);
    await button(page, "Open the tag The shoe").tap();
    await expect(tagInspector(page)).toBeFocused();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await inWindow(page, "A glass shoe").tap();
    await expect(tagInspector(page)).toHaveCount(0);
    await expect(tab(page, "Ideas")).toHaveAttribute("aria-selected", "true");
  });
});
