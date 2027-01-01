import { expectAutosaved } from "./autosaved.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { linkTag } from "../src/model/tagLinks.ts";
import { expectAccessible } from "./accessible.ts";
import { expectSaid } from "./byName.ts";
import { keepAcross } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu, loadFile } from "./open.ts";
import { expectInFile } from "./storyTitle.ts";

/**
 * Nobody has had a message yet, and everybody the welcome, which `welcome.spec.ts` tests, and those of
 * the menu and the second one of the wheel, which have tests of their own.
 */
test.use({ storageState: { cookies: [], origins: [] } });
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const key = "plotty.device.tips-closed";
    if (localStorage.getItem(key) === null)
      localStorage.setItem(
        key,
        '["welcome","unplaced-chapter","select-chapters","relationships","save-story","my-stories-trash","get-info"]',
      );
  }),
);

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name });
const tour = (page: Page) => page.getByRole("region", { name: "Guided tour" });
const message = (page: Page) => tour(page).getByRole("note");
const inTour = (page: Page, name: string) => tour(page).getByRole("button", { name, exact: true });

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
  await button(page, "Scene Inspector").click();
  const edit = page.getByRole("region", { name: "Scene Inspector" });
  await edit.getByRole("textbox", { name: "Main text" }).getByText("Slow").dblclick();
  await edit
    .getByRole("toolbar", { name: "Format of Main text" })
    .getByRole("button", { name: "+ Add note" })
    .click();
}

const boxOf = async (what: Locator) => {
  const box = await what.boundingBox();
  if (!box) throw new Error("Not on the page");
  return box;
};

test("each view explains itself once, over the page and without moving it", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await expect(tour(page)).toHaveCount(0);

  await view(page, "Wheel").click();
  await expect(message(page)).toContainText("drag its dots onto the wheel");
  await expect(tour(page)).toContainText("Guided tour · Wheel · 1 of 4");
  await expect(inTour(page, "Previous")).toBeDisabled();
  await expectSaid(page, "Guided tour, Wheel, 1 of 4. Point at or tap a scene");
  await expectAccessible(page);
  const wheel = page.getByRole("group", { name: "Wheel", exact: true });
  const place = await boxOf(wheel);
  const panel = await boxOf(page.getByRole("tabpanel"));
  // Showing it isn't having read it.
  await view(page, "Scenes").click();
  await expect(tour(page)).toHaveCount(0);
  await view(page, "Wheel").click();
  await inTour(page, "Dismiss").click();
  await expect(tour(page)).toHaveCount(0);
  expect(await boxOf(wheel)).toEqual(place);
  expect((await boxOf(page.getByRole("tabpanel"))).y).toBe(panel.y);

  // One that is dismissed leaves the others.
  await view(page, "Intensity").click();
  await expect(message(page)).toContainText("Drag a point up or down to set its intensity");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await expect(tour(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Graph", exact: true }).click();
  await inTour(page, "Finish").click();
  await expect(tour(page)).toHaveCount(0);

  await view(page, "Text").click();
  await expect(message(page)).toContainText("Click below a scene’s title and write its text");
  await expectAccessible(page);
  await inTour(page, "Skip all for this tab").click();

  await page.reload();
  for (const name of ["Wheel", "Intensity", "Text"]) {
    await view(page, name).click();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
    await expect(tour(page)).toHaveCount(0);
  }
});

test("the notes of a scene have a message of their own, before that of the tab", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await openNote(page);
  await expect(message(page)).toContainText("Each note is an idea too");
  await expect(tour(page)).toContainText("Guided tour · Notes · 1 of 1");
  await keepAcross(page.getByRole("region", { name: "Scene Inspector" }));
  await expectAccessible(page);
  await view(page, "Wheel").click();
  await expect(message(page)).toContainText("Each note is an idea too");
  await inTour(page, "Skip all for Notes").click();
  await expect(message(page)).toContainText("Several Inspectors can be open at once.");
  await expect(tour(page)).toContainText("Guided tour · Inspectors · 1 of 3");
  // Who has had that one still gets the one about its options.
  await inTour(page, "Dismiss").click();
  await page.reload();
  await view(page, "Wheel").click();
  await expect(message(page)).toContainText("has all that you can do with it");
  // It is without a scene now, so there is none about another one.
  await inTour(page, "Finish").click();
  await expect(message(page)).toContainText("Every step can still be undone");
  await inTour(page, "Finish").click();
  await expect(message(page)).toContainText("outer track");
});

test("the message about another Inspector waits until one can be opened", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await view(page, "Scenes").click();
  // Without a scene there is nothing to open another one on.
  await button(page, "Scene Inspector").click();
  await expect(tour(page)).toContainText("Guided tour · Inspectors · 1 of 2");
  await page.getByRole("row", { name: "Ash", exact: true }).click();
  await expect(tour(page)).toContainText("Guided tour · Inspectors · 1 of 3");
  await inTour(page, "Next").click();
  await inTour(page, "Next").click();
  await expect(message(page)).toContainText("opens a second one on the same thing");
  await inTour(page, "Previous").click();
  await chooseInMenu(page, "System settings");
  await page.getByRole("switch", { name: "Allow several Inspectors" }).press("Space");
  await page.keyboard.press("Escape");
  await expect(tour(page)).toContainText("Guided tour · Inspectors · 2 of 2");
});

test("the Jotter has a message about where it stands, and none of those about Inspectors", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await view(page, "Scenes").click();
  await button(page, "Jotter").click();
  await expect(tour(page)).toContainText("Guided tour · Jotter · 1 of 2");
  await inTour(page, "Next").click();
  await expect(message(page)).toHaveText(/^“⋮” docks the Jotter beside the page/);
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 950 });
  await expect(message(page)).toHaveText(/^“⋮” collapses the Jotter/);
  await expectAccessible(page);
  await inTour(page, "Dismiss").click();
  await expect(tour(page).getByText(/Inspectors/)).toHaveCount(0);
});

test("the message about the options says what can be done in a window of this width", async ({
  page,
}) => {
  const WIDE = /^“⋮” in the title .* let it float over the page/;
  const NARROW =
    "Open Inspector options (⋮) to see available actions. Moving and floating need a wider window.";
  await page.setViewportSize({ width: 760, height: 950 });
  await openScenes(page, withTag());
  await view(page, "Scenes").click();
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await expect(message(page)).toContainText("Several Inspectors can be open at once.");
  const next = inTour(page, "Next");
  await next.press("Enter");
  const words = message(page).locator("p");
  await expect(words).toHaveText(WIDE);
  const spoken = page.getByRole("status").filter({ hasText: "Guided tour, Inspectors, 2 of 3." });
  await expect(spoken).toContainText("let it float over the page");
  for (const [width, shown] of [
    [759, NARROW],
    [760, WIDE],
    [759, NARROW],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one width after another
    await test.step(`${width} pixels`, async () => {
      await page.setViewportSize({ width, height: 950 });
      await expect(words).toHaveText(shown);
      await expect(tour(page)).toContainText("Guided tour · Inspectors · 2 of 3");
      await expect(next).toBeFocused();
      // It is the same message, so nothing is spoken again.
      await expect(spoken).toContainText("let it float over the page");
    });
  }
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(words).toHaveText(NARROW);
  await expect(words).toBeInViewport({ ratio: 1 });
  await expectAccessible(page);
  // One that comes in a narrow window is spoken in its words.
  await next.press("Enter");
  await inTour(page, "Previous").press("Enter");
  await expect(spoken).toContainText(NARROW);
});

test("Escape ends a message although an Inspector waits in another tab", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await openNote(page);
  await view(page, "Wheel").click();
  await expect(page.locator("[data-inspector]")).toBeHidden();
  await expect(message(page)).toContainText("outer track");
  await page.keyboard.press("Escape");
  await expect(page.getByText("outer track")).toHaveCount(0);
});

test("whoever knows Text already hears of the notes in its margin once", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, withTag());
  await view(page, "Text").click();
  await inTour(page, "Dismiss").click();
  await expect(message(page)).toContainText("“Find and Replace” changes a word");
  await expectAccessible(page);
  await inTour(page, "Finish").click();
  await expect(tour(page)).toHaveCount(0);
  const text = page.getByRole("textbox", { name: "Main text of Ash", exact: true });
  await text.fill("The clock");
  await text.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "+ Add note" }).press("Enter");
  await expect(message(page)).toContainText("This is a note on the words with the same number.");
  await expectAccessible(page);
  await inTour(page, "Dismiss").click();
  await expect(message(page)).toContainText("The gear opens where these notes are");
  await expectAccessible(page);
  await inTour(page, "Dismiss").click();
  await expectAutosaved(page);
  await page.reload();
  await view(page, "Text").click();
  await expect(
    page.getByRole("list", { name: "Notes on Ash" }).getByRole("listitem"),
  ).toBeVisible();
  // What was written can still be undone, which is new to whoever comes back.
  await expect(message(page)).toContainText("Every step can still be undone");
  await expect(tour(page)).toContainText("Guided tour · Undo · 1 of 1");
  await expectAccessible(page);
  await inTour(page, "Finish").press("Enter");
  await expect(tour(page)).toHaveCount(0);
});

test("with the keys, the message is read again, dismissed, and gives the focus back", async ({
  page,
}) => {
  await openScenes(page);
  await view(page, "Wheel").click();
  const slider = page.getByRole("slider", { name: "Rotate Story" });
  await slider.focus();
  await inTour(page, "Show message").focus();
  await page.keyboard.press("Enter");
  await expect(message(page)).toBeFocused();
  await expect(message(page)).toHaveAccessibleName(/^Point at or tap a scene/);
  await page.keyboard.press("Tab");
  await expect(inTour(page, "Dismiss")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tour(page)).toHaveCount(0);
  await expect(slider).toBeFocused();
});

test("Escape dismisses the message, and only when nothing else needs it", async ({ page }) => {
  await openScenes(page);
  await view(page, "Wheel").click();
  const rose = page.getByRole("option", { name: "Rose", exact: true });
  await rose.click();
  await expect(rose).toHaveAttribute("aria-selected", "true");
  // The menu, and a drag, take it first.
  await button(page, "Menu").click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(message(page)).toBeVisible();
  await button(page, "Jotter").click();
  await rose.focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Jotter", exact: true })).toHaveCount(0);
  await expect(message(page)).toBeVisible();
  const from = await boxOf(rose);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 30, from.y + from.height / 2 + 30, { steps: 3 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator(":popover-open")).toHaveCount(0);
  await expect(message(page)).toBeVisible();
  await rose.focus();
  await page.keyboard.press("Escape");
  await expect(tour(page)).toHaveCount(0);
  await expect(rose).toHaveAttribute("aria-selected", "true");
  await expect(rose).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(rose).toHaveAttribute("aria-selected", "false");
});

test("System settings turn the tours off and start them again, apart from the story", async ({
  page,
}) => {
  await openScenes(page, withTag());
  await loadFile(page, withTag());
  await view(page, "Wheel").click();
  await inTour(page, "Skip all for this tab").click();
  await expect(tour(page)).toHaveCount(0);
  await view(page, "Intensity").click();
  await expect(message(page)).toContainText("Drag a point");

  const enabled = page.getByRole("switch", { name: "Enable guided tours" });
  await chooseInMenu(page, "System settings");
  // It waits until the dialog has gone.
  await expect(tour(page)).toHaveCount(0);
  await enabled.click();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(tour(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("tabpanel", { name: "Intensity" })).toBeVisible();
  await expect(tour(page)).toHaveCount(0);

  // On again, it goes on where it was.
  await chooseInMenu(page, "System settings");
  await enabled.click();
  await page.keyboard.press("Escape");
  await expect(message(page)).toContainText("Drag a point");
  await inTour(page, "Dismiss").click();

  await chooseInMenu(page, "System settings");
  await button(page, "Reset guided tours").click();
  await expect(page.getByText("The guided tours start again.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(message(page)).toContainText("Drag a point");
  await expect(page.getByRole("region", { name: "About autosave" })).toBeVisible();
  await expectInFile(page, true);
  await view(page, "Wheel").click();
  await expect(message(page)).toContainText("outer track");
});

test("who had the message from before the grip gets the new one, once", async ({ page }) => {
  await openScenes(page, withTag());
  await page.evaluate(() => {
    localStorage.setItem(
      "plotty.device.tips-closed",
      JSON.stringify([
        "welcome",
        "unplaced-chapter",
        "select-chapters",
        "relationships",
        "track",
        "save-story",
        "my-stories-trash",
        "get-info",
      ]),
    );
  });
  await page.reload();
  await view(page, "Wheel").click();
  await expect(message(page)).toContainText("drag its dots");
  await inTour(page, "Dismiss").click();
  await expect(tour(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("tabpanel", { name: "Wheel" })).toBeVisible();
  await expect(tour(page)).toHaveCount(0);
});

test("an unplaced chapter is introduced beside the button that adds one, also on an empty ring", async ({
  page,
}) => {
  const story = example();
  await openScenes(page, { ...story, scenes: story.scenes.filter(({ chapter }) => chapter) });
  await page.evaluate(() => {
    localStorage.setItem(
      "plotty.device.tips-closed",
      JSON.stringify(["welcome", "save-story", "my-stories-trash", "get-info"]),
    );
  });
  await page.reload();
  await view(page, "Wheel").click();
  await expect(message(page)).toContainText("This adds a chapter outside the book");
  await expect(tour(page)).toContainText("Guided tour · Wheel · 1 of 3");
  await expectAccessible(page);
  await inTour(page, "Next").click();
  await expect(message(page)).toContainText("Click a chapter on the wheel to select it");
  await expectAccessible(page);
  await inTour(page, "Next").click();
  await expect(message(page)).toContainText("“Create narrative relationship…” here");
  await expectAccessible(page);
  await inTour(page, "Finish").click();
  await expect(tour(page)).toHaveCount(0);
  await button(page, "Add an unplaced chapter").click();
  await expect(page.getByRole("region", { name: "Chapter Inspector" })).toBeVisible();
});

test("after those of the view, two messages say at the closed menu what is in it, and one what Get Info does, at 320 pixels too", async ({
  page,
}) => {
  await openScenes(page, withTag());
  await page.evaluate(() => {
    localStorage.setItem("plotty.device.tips-closed", JSON.stringify(["welcome"]));
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.reload();
  await view(page, "Wheel").click();
  await expect(tour(page)).toContainText("Guided tour · Wheel · 1 of 4");
  await inTour(page, "Next").click();
  await inTour(page, "Next").click();
  await inTour(page, "Next").click();
  await inTour(page, "Finish").click();
  await expect(tour(page)).toContainText("Guided tour · Menu · 1 of 3");
  await expect(message(page)).toContainText("“Save story” in this menu keeps the story");
  await expect(button(page, "Menu")).toHaveAttribute("aria-expanded", "false");
  await expectAccessible(page);
  await button(page, "Menu").press("Enter");
  await expect(page.getByRole("menuitem", { name: "Save story" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  // Another view says what is new there, and then the menu goes on.
  await view(page, "Ideas").click();
  await expect(message(page)).toContainText("Ideas and tags share their types now.");
  await expectAccessible(page);
  await inTour(page, "Finish").click();
  await expect(message(page)).toContainText("“Save story” in this menu keeps the story");
  await inTour(page, "Next").click();
  await expect(message(page)).toContainText("“Open story” in this menu shows all stories");
  await expectAccessible(page);
  await inTour(page, "Next").click();
  await expect(message(page)).toContainText("“Get Info” in the menu of a scene");
  await expectAccessible(page);
  await inTour(page, "Finish").click();
  await expect(tour(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("tabpanel", { name: "Ideas" })).toBeVisible();
  await expect(tour(page)).toHaveCount(0);
});

test("Setup says where a target goes, also of a part", async ({ page }) => {
  await openScenes(page, example());
  await view(page, "Setup").click();
  await expect(tour(page)).toContainText("Guided tour · Setup");
  await expect(message(page)).toContainText("Each scene, chapter and act can have a target");
  await expectAccessible(page);
  await inTour(page, "Finish").press("Enter");
  await expect(tour(page)).toHaveCount(0);
});

test("there is no message without anything to try it on", async ({ page }) => {
  const story = example();
  await openScenes(page, { ...story, scenes: story.scenes.filter(({ chapter }) => chapter) });
  await view(page, "Wheel").click();
  await expect(page.locator('[data-scene="sash"]')).toBeVisible();
  await expect(tour(page)).toHaveCount(0);
});

test("when what a message is about goes, the focus goes back, and the bar covers no end of a page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 2000 });
  await openScenes(page, withTag());
  await view(page, "Wheel").click();
  await page.setViewportSize({ width: 390, height: 640 });
  // The page grows a moment after the window has shrunk.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo({ top: 4000 }));
    const bar = await boxOf(tour(page).locator("div").last());
    const corner = await boxOf(page.getByRole("group", { name: "Turning" }));
    expect(corner.y + corner.height).toBeLessThanOrEqual(bar.y);
  }).toPass({ timeout: 3000 });

  const track = page.getByRole("group", { name: "Unplaced scenes" }).getByRole("option");
  // Not behind the tools, and their grips are over the middle of them.
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await track.first().click({ force: true });
  await track.last().click({ modifiers: ["Shift"], force: true });
  await page.keyboard.press("Delete");
  await expect(tour(page)).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(tour(page)).toHaveCount(1);
  await inTour(page, "Show message").focus();
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(tour(page)).toHaveCount(0);
  const focused = () => page.evaluate(() => document.activeElement?.tagName);
  await expect.poll(focused).not.toBe("BODY");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test("the message and its bar fit, stay apart, and follow the page", async ({ page }) => {
    await openScenes(page, withTag());
    await view(page, "Wheel").tap();
    await expect(message(page)).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.evaluate(() => window.scrollTo({ top: 4000 }));
    await expect(message(page)).toBeInViewport({ ratio: 1 });
    const bar = await boxOf(tour(page).locator("div").last());
    // At the end of the page, the bar leaves everything in sight.
    const corner = await boxOf(page.getByRole("group", { name: "Turning" }));
    expect(corner.y + corner.height).toBeLessThanOrEqual(bar.y);
    const own = await boxOf(message(page));
    expect(own.y + own.height).toBeLessThanOrEqual(bar.y);
    await inTour(page, "Show message").tap();
    await expect(page.getByRole("option", { name: "Fog", exact: true })).toBeInViewport();
    await inTour(page, "Dismiss").tap();
    await expect(tour(page)).toHaveCount(0);
  });
});
