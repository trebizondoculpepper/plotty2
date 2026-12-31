import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { bands } from "./chaptersOnWheel.ts";
import { inspectorNamed } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const any = (page: Page) => page.locator("[data-inspector]:not([hidden])");
const scene = (page: Page, name: string) =>
  inspectorNamed(page, new RegExp(`^Scene Inspector.* — ${name}$`));
const title = (page: Page) => any(page).getByRole("textbox", { name: "Title", exact: true });
const several = (page: Page) => page.getByRole("switch", { name: "Allow several Inspectors" });
const settings = (page: Page) => page.getByRole("dialog", { name: "System settings" });
const question = (page: Page) => page.getByRole("dialog", { name: "Some changes aren’t saved" });

const openScene = (page: Page, name: string) =>
  page.getByRole("row", { name, exact: true }).press("Enter");

async function openChapter(page: Page, name: string) {
  await button(page, `Menu of ${name}`).press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector", exact: true }).press("Enter");
}

async function onlyOne(page: Page) {
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  await expect(several(page)).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openScenes(page, example());
});

test("one Inspector shows what is opened next, where it is", async ({ page }) => {
  await onlyOne(page);
  await openScene(page, "Ash");
  await scene(page, "Ash")
    .getByRole("button", { name: /to the left$/ })
    .click();
  await openChapter(page, "Storm");
  await expect(any(page)).toHaveCount(1);
  await expect(title(page)).toHaveValue("Storm");
  await expect(title(page)).toBeFocused();
  await expect(any(page)).toHaveAttribute("data-dock", "left");
  await expect(page.getByRole("tablist", { name: /^Inspectors/ })).toHaveCount(0);
  await openScene(page, "Snow");
  await expect(any(page)).toHaveCount(1);
  await expect(scene(page, "Snow")).toBeVisible();
  // It gives the focus back to what opened this.
  await page.keyboard.press("Escape");
  await expect(any(page)).toHaveCount(0);
  await expect(page.getByRole("row", { name: "Snow", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(any(page)).toHaveCount(1);

  // With several again, the next one opens beside it.
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  await page.keyboard.press("Escape");
  await openChapter(page, "Arrival");
  await expect(page.locator("[data-inspector]")).toHaveCount(2);
});

test("the button lets the one that shows the scene follow", async ({ page }) => {
  await onlyOne(page);
  await openScene(page, "Ash");
  await expect(scene(page, "Ash")).toBeVisible();
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(any(page)).toHaveCount(1);
  await page.getByRole("row", { name: "Snow", exact: true }).click();
  await expect(scene(page, "Snow")).toBeVisible();
  await expect(any(page)).toHaveCount(1);
});

test("changes that Undo brings back show in the view that is open", async ({ page }) => {
  await onlyOne(page);
  await openChapter(page, "Storm");
  await title(page).fill("Thunder");
  await button(page, "Menu of Storm").press("Enter");
  await page.getByRole("menuitem", { name: /^Delete/ }).press("Enter");
  const sure = page.getByRole("dialog").getByRole("button", { name: /^(Yes, d|D)elete/ });
  if (await sure.first().isVisible()) await sure.first().click();
  await expect(any(page)).toHaveCount(0);
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(any(page)).toHaveCount(1);
  await button(page, "Menu").press("ControlOrMeta+z");
  await expect(any(page)).toHaveCount(1);
  await expect(title(page)).toHaveValue("Thunder");
});

test("changes to a chapter are kept, saved or discarded before something else shows", async ({
  page,
}) => {
  await onlyOne(page);
  await openChapter(page, "Storm");
  await title(page).fill("Thunder");
  await openScene(page, "Ash");
  await expect(question(page)).toContainText("changes to “Chapter: Storm”");
  await expect(question(page)).toContainText("“Scene: Ash”");
  await expect(button(page, "Keep editing")).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(question(page)).toBeHidden();
  await expect(title(page)).toHaveValue("Thunder");
  await expect(title(page)).toBeFocused();

  await openScene(page, "Ash");
  await button(page, "Save changes").press("Enter");
  await expect(scene(page, "Ash")).toBeVisible();
  await expect(any(page)).toHaveCount(1);
  await expect(title(page)).toHaveValue("Ash");
  await expect(button(page, "Menu of Thunder")).toBeVisible();

  await openChapter(page, "Thunder");
  await title(page).fill("Hail");
  await openScene(page, "Snow");
  await button(page, "Discard changes").press("Enter");
  await expect(scene(page, "Snow")).toBeVisible();
  await expect(button(page, "Menu of Thunder")).toBeVisible();
  await openChapter(page, "Thunder");
  await expect(title(page)).toHaveValue("Thunder");
});

test("changes to two chapters are asked about one after the other", async ({ page }) => {
  await onlyOne(page);
  await openChapter(page, "Storm");
  await title(page).fill("Thunder");
  // It waits for Undo, with its changes.
  await button(page, "Menu of Storm").press("Enter");
  await page.getByRole("menuitem", { name: /^Delete/ }).press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Delete/ })
    .press("Enter");
  await openChapter(page, "Arrival");
  await title(page).fill("Landing");
  await chooseInMenu(page, "Undo");
  await expect(button(page, "Menu of Storm")).toBeVisible();
  await expect(any(page)).toHaveCount(1);

  await openScene(page, "Snow");
  await expect(question(page)).toContainText("changes to “Chapter: Arrival”");
  await button(page, "Discard changes").press("Enter");
  await expect(question(page)).toContainText("changes to “Chapter: Storm”");
  await expect(question(page)).toContainText("“Scene: Snow”");
  await expect(button(page, "Keep editing")).toBeFocused();
  await button(page, "Save changes").press("Enter");
  await expect(question(page)).toBeHidden();
  await expect(scene(page, "Snow")).toBeVisible();
  await expect(title(page)).toBeFocused();
  await expect(button(page, "Menu of Thunder")).toBeVisible();
  await expect(button(page, "Menu of Arrival")).toBeVisible();
});

test("changes that waited behind others show in the view where those close", async ({ page }) => {
  await onlyOne(page);
  await openChapter(page, "Storm");
  await title(page).fill("Thunder");
  await button(page, "Menu of Storm").press("Enter");
  await page.getByRole("menuitem", { name: /^Delete/ }).press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Delete/ })
    .press("Enter");
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await bands(page).filter({ hasText: "Arrival" }).locator("text").first().dblclick();
  await title(page).fill("Landing");
  await button(page, "Menu").press("ControlOrMeta+z");
  await expect(title(page)).toHaveValue("Landing");
  await title(page).press("Escape");
  await any(page).getByRole("button", { name: "Discard changes" }).press("Enter");
  await expect(any(page)).toHaveCount(1);
  await expect(title(page)).toHaveValue("Thunder");
  // Where nothing was open, nothing opens.
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await expect(any(page)).toHaveCount(0);
});

test("saving the changes of others warns before it replaces newer ones", async ({ page }) => {
  await openChapter(page, "Storm");
  await any(page).getByRole("textbox", { name: "Notes on this chapter" }).fill("Mine.");
  await openScene(page, "Rose");
  await button(page, "Jotter").click();
  const jotter = page.getByRole("region", { name: "Jotter", exact: true });
  await jotter.getByRole("button", { name: "Chapter", exact: true }).press("Enter");
  await jotter.getByRole("textbox", { name: "Jotter notes" }).fill("Theirs.");
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  const warning = settings(page).getByText(
    "Some of what is in “Chapter: Storm” changed somewhere else meanwhile. Saving puts yours in its place.",
  );
  await expect(warning).toBeVisible();
  await expect(button(page, "Save their changes and close the others")).toHaveAccessibleDescription(
    /Saving puts yours in its place/,
  );
  await expectAccessible(page);
  // The one that stays loses nothing.
  await settings(page)
    .getByRole("radio", { name: /^Chapter/ })
    .check();
  await expect(warning).toBeHidden();
});

test("one that floats stays where it was moved to", async ({ page }) => {
  await onlyOne(page);
  await openScene(page, "Ash");
  await button(page, "Float Scene Inspector").click();
  const handle = any(page).locator("h2 button").first();
  for (let i = 0; i < 5; i += 1) await handle.press("ArrowRight");
  const place = await any(page).boundingBox();
  await openChapter(page, "Storm");
  await expect(title(page)).toHaveValue("Storm");
  expect(await any(page).boundingBox()).toEqual(place);
  await openScene(page, "Snow");
  await expect(scene(page, "Snow")).toBeVisible();
  expect(await any(page).boundingBox()).toEqual(place);
});

test("with several open the author chooses which one stays", async ({ page }) => {
  await openChapter(page, "Storm");
  await title(page).fill("Thunder");
  await openChapter(page, "Arrival");
  await title(page).fill("Landing");
  await openScene(page, "Ash");
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  const choice = (name: RegExp) => settings(page).getByRole("radio", { name });
  await expect(choice(/^Scene: Ash$/)).toBeFocused();
  await expect(choice(/^Scene: Ash$/)).toBeChecked();
  await expect(several(page)).toBeChecked();
  await expect(choice(/^Chapter: Storm, with changes that aren’t saved$/)).toBeVisible();
  await expectAccessible(page);
  // Nothing has closed so far.
  await button(page, "Cancel").last().press("Enter");
  await expect(several(page)).toBeFocused();
  await expect(several(page)).toBeChecked();
  await expect(settings(page).getByText("All of them stay open.")).toBeVisible();
  await expect(page.locator("[data-inspector]")).toHaveCount(3);

  await several(page).press("Space");
  await page.keyboard.press("ArrowDown");
  await expect(choice(/^Chapter: Arrival/)).toBeChecked();
  await button(page, "Save their changes and close the others").press("Enter");
  await expect(several(page)).toBeFocused();
  await expect(several(page)).not.toBeChecked();
  await expect(settings(page).getByText("The others are closed.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(any(page)).toHaveCount(1);
  await expect(title(page)).toHaveValue("Landing");
  await expect(button(page, "Menu of Thunder")).toBeVisible();
  await expect(button(page, "Menu of Arrival")).toBeVisible();
});

test("changes can be discarded when the others close", async ({ page }) => {
  await openChapter(page, "Storm");
  await title(page).fill("Thunder");
  await openScene(page, "Ash");
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  await button(page, "Discard their changes and close the others").press("Enter");
  await page.keyboard.press("Escape");
  await expect(any(page)).toHaveCount(1);
  await expect(scene(page, "Ash")).toBeVisible();
  await expect(button(page, "Menu of Storm")).toBeVisible();
});

test("one that no longer follows the scenes doesn’t open again with the page", async ({ page }) => {
  const follows = () => page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await onlyOne(page);
  await follows();
  await openChapter(page, "Storm");
  await expectAutosaved(page);
  await page.reload();
  await expect(button(page, "Menu of Storm")).toBeVisible();
  await expect(any(page)).toHaveCount(0);

  // The same when the author keeps a chapter instead.
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  await page.keyboard.press("Escape");
  await follows();
  await openChapter(page, "Storm");
  await chooseInMenu(page, "System settings");
  await several(page).press("Space");
  await button(page, "Close the others").press("Enter");
  await page.reload();
  await expect(button(page, "Menu of Storm")).toBeVisible();
  await expect(any(page)).toHaveCount(0);
});

test("the switch takes away what was said about the defaults", async ({ page }) => {
  await chooseInMenu(page, "System settings");
  await button(page, "Restore defaults for Inspectors").press("Enter");
  const restored = settings(page).getByText(/several can be open\.$/);
  await expect(restored).toBeVisible();
  await several(page).press("Space");
  await expect(restored).toHaveCount(0);
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("the question and the choices fit", async ({ page }) => {
    await openChapter(page, "Storm");
    await title(page).fill("Thunder");
    await openScene(page, "Snow");
    await title(page).fill("Donaudampfschifffahrt".repeat(4));
    await openScene(page, "Ash");
    await chooseInMenu(page, "System settings");
    await page.setViewportSize({ width: 320, height: 640 });
    await several(page).tap();
    const parts = [
      ...(await settings(page).getByRole("radio").all()),
      button(page, "Save their changes and close the others"),
      button(page, "Discard their changes and close the others"),
    ];
    const beside = await settings(page).evaluate((box) => box.scrollWidth - box.clientWidth);
    expect(beside).toBe(0);
    for (const part of parts) {
      await part.scrollIntoViewIfNeeded();
      await expect(part).toBeInViewport({ ratio: 1 });
    }
    await settings(page)
      .getByRole("radio", { name: /^Chapter/ })
      .tap();
    await button(page, "Close the others").tap();
    await page.keyboard.press("Escape");
    await expect(title(page)).toHaveValue("Thunder");
    await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
    for (const name of ["Keep editing", "Discard changes", "Save changes"])
      await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    await button(page, "Keep editing").tap();
    await expect(title(page)).toHaveValue("Thunder");
  });
});
