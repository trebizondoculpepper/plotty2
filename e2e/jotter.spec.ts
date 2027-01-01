import { chooseChapters } from "./chapterBar.ts";
import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { expectAutosaved } from "./autosaved.ts";
import { resolveIdeas } from "../src/model/ideas.ts";
import { done } from "../src/testing/done.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { expectTitle } from "./storyTitle.ts";
import { addNote, jotter, newNote, notesIn, withNotes } from "./jotterNotes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const field = (page: Page) => notesIn(jotter(page));
const tab = (page: Page, name: string) => jotter(page).getByRole("button", { name, exact: true });
const about = (page: Page) => jotter(page).getByRole("heading", { level: 3 });
const scene = (page: Page, id: string) => page.locator(`[data-scene="${id}"]`).first();

/** Chooses an item in the Jotter's own menu. */
async function option(page: Page, name: string) {
  await page.getByRole("button", { name: "Options: Jotter" }).press("Enter");
  await page.getByRole("menuitem", { name, exact: true }).press("Enter");
}

async function write(page: Page, words: string) {
  await addNote(jotter(page), words);
  // The next change is a step of its own for Undo.
  await page.clock.runFor(1000);
}

// Tall enough for the window to leave the scenes free.
test.use({ viewport: { width: 1400, height: 1300 } });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

test("notes on the book, a chapter and a scene are apart, and come back", async ({ page }) => {
  await openScenes(page);
  await button(page, "Jotter").click();
  await expect(tab(page, "Book")).toHaveAttribute("aria-pressed", "true");
  await expect(about(page)).toHaveText("Cinder");
  await expect(tab(page, "Scene")).toHaveAttribute("aria-disabled", "true");
  // It is off, so the test has to insist.
  await tab(page, "Scene").click({ force: true });
  await expect(jotter(page).getByText("Click a scene first")).toBeVisible();
  await tab(page, "Chapter").click({ force: true });
  await expect(jotter(page).getByText("Choose a chapter or click a scene first")).toBeVisible();
  await expectAccessible(page);
  await write(page, "Slower");

  await chooseChapters(page, "Storm");
  await expect(about(page)).toHaveText("Storm");
  await expect(field(page)).toHaveCount(0);
  await write(page, "Thunder");
  await scene(page, "srose").click();
  await expect(about(page)).toHaveText("Rose");
  await write(page, "Thorns");
  await expectAccessible(page);

  await page.reload();
  // It was open, and then doesn't take the focus.
  await expect(about(page)).toHaveText("Cinder");
  await expect(field(page)).toHaveText("Slower");
  await expect(field(page)).not.toBeFocused();
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "srose").click();
  await expect(field(page)).toHaveText("Thorns");
  await tab(page, "Chapter").click();
  await expect(about(page)).toHaveText("Storm");
  await expect(field(page)).toHaveText("Thunder");
});

test("it follows each click on another scene, and a tab holds until then", async ({ page }) => {
  await openScenes(page);
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await expect(about(page)).toHaveText("Ash");
  await scene(page, "ssnow").click();
  await expect(about(page)).toHaveText("Snow");
  await tab(page, "Book").click();
  await scene(page, "ssnow").click();
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(about(page)).toHaveText("Cinder");
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "sash").click();
  await expect(about(page)).toHaveText("Ash");
  await tab(page, "Book").click();
  await chooseChapters(page, "Arrival");
  await expect(about(page)).toHaveText("Ash");
  // One that is unplaced has no chapter.
  await chooseChapters(page);
  await scene(page, "sfog").click();
  await expect(tab(page, "Chapter")).toHaveAttribute("aria-disabled", "true");
});

test("a new note is one step for Undo, and shows on the scene's card", async ({ page }) => {
  await openScenes(page);
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await write(page, "See https://example.org/a.");
  await chooseInMenu(page, "Undo");
  await expect(field(page)).toHaveCount(0);
  await chooseInMenu(page, "Redo");
  await expect(field(page)).toHaveText("See https://example.org/a.");
  await button(page, "Detail").click();
  const card = page.getByRole("tabpanel").locator('[data-part="card"][aria-label="Ash"]');
  await card.getByRole("button", { name: "Jotter, has notes" }).click();
  await expect(notesIn(card)).toHaveText("See https://example.org/a.");
  for (const place of [card, jotter(page)]) {
    // oxlint-disable-next-line no-await-in-loop -- one place after the other
    await expect(place.getByRole("link", { name: "example.org/a", exact: true })).toHaveAttribute(
      "href",
      "https://example.org/a",
    );
  }
});

const said = (page: Page) =>
  jotter(page).locator('[data-part="content"]').getByRole("status").first();
const add = (page: Page) => jotter(page).getByRole("button", { name: /^Add note on / });

test("each note is an idea: with the keys it is written in, resolved, reopened and unlinked", async ({
  page,
}) => {
  await openScenes(page, withNotes(example(), { sash: "<p>Grey</p>" }));
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await add(page).press("Enter");
  await expect(newNote(jotter(page))).toBeFocused();
  await page.keyboard.type("Is it dusk?");
  await expectAccessible(page);
  await jotter(page).getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(said(page)).toHaveText(/^Note added\./);
  const second = jotter(page).getByRole("textbox", { name: "Note 2 on Ash" });
  await expect(second).toBeFocused();
  await page.keyboard.press("ControlOrMeta+ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.type(" Yes");
  await expect(second).toHaveText("Is it dusk? Yes");

  const turn = (name: RegExp) => jotter(page).getByRole("button", { name });
  await turn(/^Resolve Is it dusk/).press("Enter");
  await expect(said(page)).toHaveText("Note resolved. It stays here.");
  await expect(turn(/^Reopen Is it dusk/)).toBeFocused();
  await expect(jotter(page).getByText("Resolved", { exact: true })).toBeVisible();
  // It can be read, and is written in once it is open again.
  await expect(field(page)).toHaveCount(1);
  await expect(jotter(page).getByText("Is it dusk? Yes")).toBeVisible();
  await expectAccessible(page);
  await turn(/^Reopen Is it dusk/).press("Enter");
  await expect(turn(/^Resolve Is it dusk/)).toBeFocused();
  await expect(field(page)).toHaveCount(2);

  await turn(/^Unlink Grey/).press("Enter");
  await expect(said(page)).toHaveText("The note is no longer linked to “Ash”. It stays in Ideas.");
  await expect(turn(/^Resolve Is it dusk/)).toBeFocused();
  await expect(field(page)).toHaveText("Is it dusk? Yes");
  await turn(/^Unlink Is it dusk/).press("Enter");
  await expect(add(page)).toBeFocused();
  await page.getByRole("tab", { name: "Ideas" }).click();
  for (const words of ["Grey", "Is it dusk? Yes"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(page.getByRole("tabpanel").getByText(words).first()).toBeAttached();
  }
});

test("a new note that is cancelled or has no words makes nothing, and one that waits isn’t lost", async ({
  page,
}) => {
  await openScenes(page);
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  const end = (name: string) => jotter(page).getByRole("button", { name, exact: true });
  await add(page).press("Enter");
  await page.keyboard.type("Never mind");
  await end("Cancel").press("Enter");
  await expect(add(page)).toBeFocused();
  await add(page).press("Enter");
  await expect(newNote(jotter(page))).toHaveText("");
  await end("Save").press("Enter");
  await expect(add(page)).toBeFocused();
  await expect(field(page)).toHaveCount(0);
  await expectCan(page, "Undo", false);

  await add(page).press("Enter");
  await page.keyboard.type("Half a thought");
  await scene(page, "ssnow").click();
  await expect(about(page)).toHaveText("Snow");
  await expect(add(page)).toBeVisible();
  await jotter(page).getByRole("button", { name: "Close Jotter" }).click();
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await expect(newNote(jotter(page))).toHaveText("Half a thought");
  // The keys that save the story take it along.
  await newNote(jotter(page)).focus();
  await page.keyboard.press("ControlOrMeta+s");
  await expect(field(page)).toHaveText("Half a thought");
});

test("a new note that waits in another story keeps the page from closing unasked", async ({
  page,
}) => {
  await openScenes(page);
  /** Whether the browser would ask before the page closes. */
  const asks = () =>
    page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await add(page).press("Enter");
  await page.keyboard.type("Half a thought");
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill("Other");
  await page.keyboard.press("Enter");
  await expectTitle(page, "Other");
  await expectAutosaved(page);
  expect(await asks()).toBe(true);

  await chooseInMenu(page, "Undo");
  await scene(page, "sash").click();
  await expect(newNote(jotter(page))).toHaveText("Half a thought");
  await jotter(page).getByRole("button", { name: "Cancel", exact: true }).press("Enter");
  await expectAutosaved(page);
  expect(await asks()).toBe(false);
});

test("an older file opens with its pages as notes, and has each of them once when it is saved", async ({
  page,
}) => {
  await openScenes(page);
  const old = `import type { Scene, Story } from "plotty";
const scene_a: Scene = { title: "Fire", notes: "<p>Too <b>soon</b>?</p>" };
export const story: Story = { format: 1, title: "Old", notes: "<p>For Ann</p>", scenes: [scene_a] };
`;
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const file = { name: "old.story.ts", mimeType: "text/plain", buffer: Buffer.from(old) };
  await (await chooser).setFiles(file);
  await expect(page.locator("[data-scene]").filter({ hasText: "Fire" }).first()).toBeVisible();
  await button(page, "Jotter").click();
  await expect(field(page)).toHaveText("For Ann");
  await page.locator("[data-scene]").filter({ hasText: "Fire" }).first().click();
  await expect(field(page)).toHaveText("Too soon?");
  await expect(field(page).locator("strong, b")).toHaveText("soon");
  await page.clock.runFor(2000);
  await expectAutosaved(page);
  await page.reload();
  await expect(field(page)).toHaveText("For Ann");
  await expect(field(page)).toHaveCount(1);
});

test("notes can be read in every skin", async ({ page }) => {
  const one = withNotes(example(), { book: "<p>One, see https://example.org/a</p>" });
  const two = withNotes(one, { book: "<p>Two</p>" });
  await openScenes(page, done(resolveIdeas(two, [two.ideas[1].id])).story);
  await button(page, "Jotter").click();
  await add(page).press("Enter");
  await page.keyboard.type("Three");
  for (const skin of SKIN_NAMES) {
    /* oxlint-disable no-await-in-loop -- one skin after the other */
    await choose(page, skin);
    await expect(newNote(jotter(page))).toHaveText("Three");
    await expectAccessible(page);
    /* oxlint-enable no-await-in-loop */
  }
});

test("at 320 pixels notes and a new one fit", async ({ page }) => {
  await openScenes(page, withNotes(example(), { book: "<p>One</p>" }));
  await button(page, "Jotter").click();
  await page.setViewportSize({ width: 320, height: 800 });
  await add(page).press("Enter");
  await page.keyboard.type("Two");
  await expectAccessible(page);
  for (const name of ["Save", "Cancel", "Resolve One", "Unlink One"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(button(page, name)).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the window moves, changes size, collapses and stays that way", async ({ page }) => {
  await openScenes(page);
  await button(page, "Jotter").click();
  const box = async () => (await jotter(page).boundingBox())!;
  expect(await box()).toMatchObject({ x: 16, width: 310, height: 330 });
  await jotter(page).getByRole("button", { name: "JOTTER", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await jotter(page).getByRole("button", { name: "Size of Jotter" }).focus();
  await page.keyboard.press("ArrowRight");
  expect(await box()).toMatchObject({ x: 36, width: 330, height: 330 });
  for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowRight");
  expect((await box()).width).toBe(720);

  await tab(page, "Book").click();
  await option(page, "Collapse");
  await expect(tab(page, "Book")).toBeHidden();
  expect((await box()).height).toBeLessThan(60);
  await expectAccessible(page);
  await page.clock.runFor(1000);
  await page.reload();
  await expect(tab(page, "Book")).toBeHidden();
  expect(await box()).toMatchObject({ x: 36, width: 720 });
  await option(page, "Expand");
  await jotter(page)
    .getByRole("button", { name: /^Add note/ })
    .click();
  await expect(newNote(jotter(page))).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(jotter(page)).toHaveCount(0);
  await expect(button(page, "Jotter")).toBeFocused();

  // The same in the texts of the Scene Inspector.
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "sash").click();
  await button(page, "Scene Inspector").click();
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  await editor.getByRole("textbox", { name: "Précis" }).click();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
});

test("a chapter's wheel opens it at the chapter, and shows that there are notes", async ({
  page,
}) => {
  await openScenes(page, withNotes(example(), { cstorm: "<p>Thunder</p>" }));
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await option(page, "Collapse");
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseLayout(page, "By chapter");
  await expect(button(page, "Jotter of Arrival")).toHaveText("Jotter");
  const storm = button(page, "Jotter of Storm, has notes");
  await expect(storm).toHaveText("● Jotter");
  await storm.click();
  await expect(about(page)).toHaveText("Storm");
  await expect(field(page)).toHaveText("Thunder");
  await expectAccessible(page);
  await tab(page, "Scene").click();
  await expect(about(page)).toHaveText("Ash");
  await tab(page, "Chapter").click();
  await expect(about(page)).toHaveText("Storm");
});

test("the menu of a scene opens it at that scene, and closing it goes back there", async ({
  page,
}) => {
  await openScenes(page);
  async function noteOn(role: "option" | "row", name: string, words: string) {
    const one = page.getByRole(role, { name: new RegExp(`^${name}`) }).first();
    await one.focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "Jotter", exact: true }).click();
    await expect(about(page)).toHaveText(name);
    await expect(jotter(page)).toBeFocused();
    await expect(field(page)).toHaveCount(0);
    await write(page, words);
    await jotter(page).getByRole("button", { name: "Close Jotter" }).click();
    await expect(one).toBeFocused();
    await expect(one).toHaveAttribute("aria-selected", "true");
  }
  await noteOn("row", "Ash", "Grey");
  await page.getByRole("tab", { name: "Wheel" }).click();
  await noteOn("option", "Fog", "Damp");
  await chooseLayout(page, "By chapter");
  await noteOn("option", "Rose", "Thorns");

  // Several scenes have no notes together.
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "sash").click();
  await scene(page, "srose").focus();
  await page.keyboard.press("ControlOrMeta+Enter");
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Stamp 2 scenes" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Jotter" })).toHaveCount(0);
});

test("a story has the notes on the book", async ({ page }) => {
  await openScenes(page, withNotes(example(), { book: "<p>Slower</p>" }));
  await button(page, "Jotter").click();
  await expect(field(page)).toHaveText("Slower");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("it fits, and is written in by touch", async ({ page }) => {
    await openScenes(page);
    await button(page, "Jotter").tap();
    await jotter(page).getByRole("button", { name: "Add note on Cinder" }).tap();
    await page.keyboard.type("Slower");
    await expectAccessible(page);
    await jotter(page).getByRole("button", { name: "Save", exact: true }).tap();
    await expect(field(page)).toHaveText("Slower");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
