import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, message } from "./byName.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";
import { myStories, openFromShelf, showMyStories, titlesOnShelf } from "./myStories.ts";
import { example } from "./scenes.ts";
import { expectTitle, rename } from "./storyTitle.ts";
import { writeStory } from "../src/storage/writeStory.ts";

/** A file with the example, which has scenes, so that it can be told from a blank story. */
const fileOf = (title: string) => writeStory({ ...example(), title });

const conflict = (page: Page) => page.getByRole("dialog", { name: /is already in My Stories$/ });
const choice = (page: Page, name: string | RegExp) => conflict(page).getByRole("radio", { name });
const upload = (page: Page) => conflict(page).getByRole("button", { name: "Upload" });

async function choose(page: Page, title: string, text = fileOf(title)) {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from(text);
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
}

async function begin(page: Page, title = "Cinder") {
  await openBlank(page);
  await rename(page, title);
  await expectAutosaved(page);
  await closeAutosaveNews(page);
}

/** Begins one more story, which is open then. */
async function another(page: Page, title: string) {
  await chooseInMenu(page, "New story");
  await page.getByRole("dialog", { name: "New story" }).getByRole("textbox").first().fill(title);
  await button(page, "Create story").click();
  await expectTitle(page, title);
  await expectAutosaved(page);
}

async function expectShelf(page: Page, titles: readonly string[]) {
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(titles);
  await page.keyboard.press("Escape");
  await expect(myStories(page)).toHaveCount(0);
}

/** It is still there after a restart. */
const hasCopy = async (page: Page, title: string) => {
  await page.reload();
  await expectTitle(page, title);
};

const hasScenes = async (page: Page, isThere: boolean) => {
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(page.locator("main [data-scene]")).toHaveCount(
    isThere ? example().scenes.length : 0,
  );
};

test("with the keys alone a file is added with the next number, and the others stay", async ({
  page,
}) => {
  await begin(page);
  await choose(page, " cinder ");
  await expect(choice(page, /^Keep both/)).toBeFocused();
  await expect(choice(page, /^Keep both/)).toBeChecked();
  await expect(conflict(page)).toContainText("The file is added as “cinder (2)”.");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(upload(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expectTitle(page, "cinder (2)");
  await expect(
    message(page, "Added as “cinder (2)”, because “cinder” is already in My Stories."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
  await choose(page, "Cinder");
  await upload(page).press("Enter");
  await expectTitle(page, "Cinder (3)");
  await expectAutosaved(page);
  // One that ends with a number goes on from it.
  await choose(page, "Cinder (2)");
  await expect(conflict(page)).toContainText("“Cinder (4)”");
  await page.keyboard.press("Escape");
  await expect(conflict(page)).toHaveCount(0);
  await expectTitle(page, "Cinder (3)");
  await expectShelf(page, ["Cinder (3)", "cinder (2)", "Cinder"]);
});

test("a title that is free asks nothing", async ({ page }) => {
  await begin(page);
  await choose(page, "Ash");
  await expectTitle(page, "Ash");
  await expect(message(page, "“Ash” was added to My Stories and is open.")).toBeVisible();
});

test("a file becomes a new version of a story that isn’t open, and Undo brings it back", async ({
  page,
}) => {
  await begin(page);
  await another(page, "Ash");
  await choose(page, "Cinder");
  await expect(choice(page, /^Keep both/)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(choice(page, /^Save as a new version/)).toBeChecked();
  await upload(page).press("Enter");
  await expectTitle(page, "Cinder");
  await expect(message(page, "“Cinder” is as in the file now, as a new version.")).toBeVisible();
  await expect(message(page, "Added as")).toHaveCount(0);
  await hasScenes(page, true);
  await expectAutosaved(page);
  await expectShelf(page, ["Cinder", "Ash"]);
  await page.reload();
  await expectTitle(page, "Cinder");
  await hasScenes(page, true);
  await chooseInMenu(page, "Undo");
  await hasScenes(page, false);
  await expectTitle(page, "Cinder");
});

test("the story that is open gets a new version too, also with autosave off", async ({ page }) => {
  await begin(page);
  await chooseInMenu(page, "System settings");
  await page.getByRole("radio", { name: /^Off/ }).check();
  await page.keyboard.press("Escape");
  await rename(page, "Cinder two");
  await choose(page, "Cinder two");
  await expect(conflict(page)).toContainText("open now");
  await choice(page, /^Save as a new version/).check();
  await upload(page).click();
  await expect(conflict(page)).toHaveCount(0);
  await hasScenes(page, true);
  await expect(message(page, "“Cinder two” is as in the file now")).toBeVisible();
  await chooseInMenu(page, "Undo");
  await hasScenes(page, false);
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Cinder");
});

test("of several with the title the author has to choose one", async ({ page }) => {
  await begin(page);
  await another(page, "Snow");
  await another(page, "Cinder");
  await another(page, "Ash");
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  const which = conflict(page).getByRole("group", { name: "A new version of which story?" });
  await expect(which.getByRole("radio")).toHaveCount(2);
  await expect(which.getByRole("radio", { checked: true })).toHaveCount(0);
  await upload(page).click();
  await expect(conflict(page).getByRole("status")).toHaveText(
    "Choose first which story it belongs to.",
  );
  await expectTitle(page, "Ash");
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 1000 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await which.getByRole("radio").last().check();
  await upload(page).click();
  await expectTitle(page, "Cinder");
  await hasScenes(page, true);
  await expectAutosaved(page);
  await expectShelf(page, ["Cinder", "Ash", "Cinder", "Snow"]);
});

test("without room for the safety copy nothing is replaced, and it can be tried again", async ({
  page,
}) => {
  await begin(page);
  await another(page, "Ash");
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    Object.assign(window, { makeRoom: () => (IDBObjectStore.prototype.put = put) });
    IDBObjectStore.prototype.put = function (value: unknown) {
      if (this.name === "versions") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, value);
    };
  });
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  await upload(page).press("Enter");
  await expect(conflict(page).getByRole("alert")).toHaveText(
    "Nothing was replaced. The browser refuses to keep a copy of how it is now, for example because it is full.",
  );
  await expect(upload(page)).toBeFocused();
  await expect(choice(page, /^Save as a new version/)).toBeChecked();
  await expectTitle(page, "Ash");
  await page.evaluate("makeRoom()");
  await upload(page).press("Enter");
  await expectTitle(page, "Cinder");
  await hasScenes(page, true);
});

test("a story that another tab changed meanwhile isn’t replaced before the author has seen that", async ({
  page,
  context,
}) => {
  await begin(page);
  await another(page, "Ash");
  const other = await context.newPage();
  await other.goto("/");
  await openFromShelf(other, "Cinder");
  await expectTitle(other, "Cinder");
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  await other.getByRole("tab", { name: "Scenes", exact: true }).click();
  await rename(other, "CINDER");
  await expectAutosaved(other);
  await upload(page).click();
  await expect(conflict(page).getByRole("alert")).toHaveText(
    "Nothing was replaced. It changed in the meantime, for example in another tab.",
  );
  await expect(conflict(page)).toContainText("CINDER, changed");
  await expectTitle(page, "Ash");
  // Now it is known how it is.
  await upload(page).click();
  await expectTitle(page, "Cinder");
  await hasScenes(page, true);
  await hasScenes(other, false);
});

test("when another tab gave the open story a title meanwhile, it isn’t replaced", async ({
  page,
  context,
}) => {
  await begin(page);
  await another(page, "Ash");
  const other = await context.newPage();
  await other.goto("/");
  await openFromShelf(other, "Cinder");
  await expectTitle(other, "Cinder");
  await choose(page, "Ash");
  await choice(page, /^Save as a new version/).check();
  await showMyStories(other);
  await myStories(other)
    .getByRole("button", { name: /^More for Ash, / })
    .click();
  await myStories(other)
    .getByRole("button", { name: /^Rename Ash, / })
    .click();
  const naming = other.getByRole("dialog", { name: "Rename story" });
  await naming.getByRole("textbox").fill("Ashes");
  await naming.getByRole("button", { name: "Rename" }).click();
  await expect(titlesOnShelf(other).filter({ hasText: "Ashes" })).toHaveCount(1);
  await upload(page).click();
  await expect(conflict(page)).toHaveCount(0);
  const again = page.getByRole("dialog", { name: "“Ash” isn’t in My Stories any more" });
  await expect(again.getByRole("alert")).toContainText("It changed in the meantime");
  await expectTitle(page, "Ashes");
  await again.getByRole("button", { name: "Upload" }).click();
  await expectTitle(page, "Ash");
  await hasScenes(page, true);
});

test("what another tab saved of the open story is never replaced, and Keep both goes on", async ({
  page,
  context,
}) => {
  await begin(page);
  const other = await context.newPage();
  await other.goto("/");
  await expectTitle(other, "Cinder");
  await rename(other, "Cinder by the sea");
  await expectAutosaved(other);
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  await upload(page).click();
  await expect(conflict(page).getByRole("alert")).toHaveText(
    "Nothing was replaced. It changed in the meantime, for example in another tab.",
  );
  await expectTitle(page, "Cinder");
  await hasCopy(other, "Cinder by the sea");
  await choice(page, /^Keep both/).check();
  await upload(page).click();
  await expectTitle(page, "Cinder (2)");
  await hasScenes(page, true);
  await hasCopy(other, "Cinder by the sea");
});

test("unfinished notes are asked about first, and Cancel leads back to the choice", async ({
  page,
}) => {
  await begin(page);
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await page.getByRole("textbox", { name: "New idea" }).first().fill("A glass slipper");
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  await upload(page).click();
  const asked = page.getByRole("dialog", { name: "Something isn’t saved yet" });
  await expect(asked).toContainText("What you typed for a new idea");
  await asked.getByRole("button", { name: "Cancel" }).click();
  await expect(conflict(page)).toBeVisible();
  await upload(page).click();
  await asked.getByRole("button", { name: "Go on without it" }).click();
  await expect(conflict(page)).toHaveCount(0);
  await hasScenes(page, true);
});

test("a file that can’t be read as a whole can only be added", async ({ page }) => {
  await begin(page);
  await choose(
    page,
    "Cinder",
    fileOf("Cinder").replace('title: "Cinder"', 'title: "Cinder", weather: "fog"'),
  );
  await expect(conflict(page)).toContainText("It can’t be a new version of a story");
  await expect(conflict(page).getByRole("radio")).toHaveCount(1);
  await upload(page).click();
  await expectTitle(page, "Cinder (2)");
  await expect(message(page, "The story opened, but 1 thing")).toContainText(
    "It is called “Cinder (2)”, because “Cinder” is already in My Stories.",
  );
  await openFromShelf(page, "Cinder");
  await hasScenes(page, false);
});

test("a story that only Redo leads to isn’t lost without a question", async ({ page }) => {
  await begin(page);
  await chooseInMenu(page, "System settings");
  await page.getByRole("radio", { name: /^Off/ }).check();
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "New story");
  await page.getByRole("dialog", { name: "New story" }).getByRole("textbox").first().fill("Rain");
  await button(page, "Create story").click();
  await expectTitle(page, "Rain");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Cinder");
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  await upload(page).press("Enter");
  const asked = page.getByRole("dialog", { name: "Something isn’t saved yet" });
  await expect(asked.getByRole("listitem")).toHaveText(["“Rain”, which only Redo leads to"]);
  await expect(asked.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expectAccessible(page);
  // Nothing has changed after "Cancel", and Redo still leads there.
  await page.keyboard.press("Enter");
  await expect(upload(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Redo");
  await expectTitle(page, "Rain");
  await chooseInMenu(page, "Undo");
  await choose(page, "Cinder");
  await choice(page, /^Save as a new version/).check();
  await upload(page).press("Enter");
  await asked.getByRole("button", { name: "Go on without it" }).press("Enter");
  await hasScenes(page, true);
  await chooseInMenu(page, "Undo");
  await hasScenes(page, false);
});
