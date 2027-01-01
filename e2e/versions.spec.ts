import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { choosePlace, expectAutosaved } from "./autosaved.ts";
import { button, message, tabTo } from "./byName.ts";
import { books, cover, myStories, showMyStories } from "./myStories.ts";
import { chooseInMenu, expectCan, knowsAutosave, loadFile, openBlank } from "./open.ts";
import { example } from "./scenes.ts";
import { expectTitle, rename } from "./storyTitle.ts";

const list = (page: Page) => page.getByRole("dialog", { name: /^Versions of / });
const rows = (page: Page) => list(page).getByRole("listitem");
const preview = (page: Page) =>
  page
    .getByRole("dialog")
    .filter({ has: page.getByText("This is to read only.") })
    .last();
const restore = (page: Page) => preview(page).getByRole("button", { name: "Restore this version" });
const look = (page: Page, at: number) =>
  rows(page).nth(at).getByRole("button", { name: "Look at" });

async function save(page: Page, title: string) {
  await rename(page, title);
  await chooseInMenu(page, "Save story");
  await expect(message(page, "saved")).toBeVisible();
  await page
    .getByRole("button", { name: /^Close message/ })
    .first()
    .press("Enter");
}

/** One story with two versions, which has changed since. */
async function begin(page: Page) {
  await knowsAutosave(page);
  await openBlank(page);
  await save(page, "First");
  await save(page, "Second");
  await rename(page, "Third");
  await expectAutosaved(page);
}

async function showVersions(page: Page, title: string) {
  await showMyStories(page);
  const more = myStories(page).getByRole("button", { name: new RegExp(`^More for ${title}, `) });
  await more.first().press("Enter");
  await myStories(page)
    .getByRole("button", { name: new RegExp(`^Versions of ${title}, `) })
    .press("Enter");
  await expect(list(page)).toBeVisible();
}

async function another(page: Page, title: string) {
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill(title);
  await page.keyboard.press("Enter");
  await expectTitle(page, title);
  await expectAutosaved(page);
}

/** Writes down what has the focus at the very moment when a list with this name is put on the page. */
const watchFocus = (page: Page, name: string) =>
  page.evaluate((label) => {
    Object.assign(window, { focused: null });
    const observer = new MutationObserver(() => {
      if (!document.querySelector(`ul[aria-label="${label}"]`)) return;
      observer.disconnect();
      Object.assign(window, { focused: document.activeElement?.textContent });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }, name);
const focusedThen = (page: Page) =>
  page.waitForFunction("window.focused").then((found) => found.jsonValue());

/** Has the browser refuse safety copies until `makeRoom()` is called. */
const refuseVersions = (page: Page) =>
  page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    Object.assign(window, { makeRoom: () => (IDBObjectStore.prototype.put = put) });
    IDBObjectStore.prototype.put = function (value: unknown) {
      if (this.name === "versions") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, value);
    };
  });

test("with the keys alone a version is looked at and restored, and Undo takes that back", async ({
  page,
}) => {
  await begin(page);
  await showVersions(page, "Third");
  await expect(rows(page)).toHaveText([/^Saved by you, at .*Delete$/, /^Saved by you, at /]);
  await expect(look(page, 0)).toBeFocused();
  await tabTo(page, look(page, 1));
  await page.keyboard.press("Enter");
  await expect(preview(page)).toContainText("“First”. Saved by you");
  await expect(preview(page).getByRole("button", { name: "Cancel" })).toBeFocused();
  // Looking changes nothing.
  await page.keyboard.press("Enter");
  await expect(preview(page)).toHaveCount(0);
  await expect(look(page, 1)).toBeFocused();
  await expectTitle(page, "Third");

  await page.keyboard.press("Enter");
  await tabTo(page, restore(page));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectTitle(page, "First");
  await expect(message(page, "“First” is as it was then.")).toContainText("Saved by you");
  await expect(button(page, "Menu")).toBeFocused();
  await expectAutosaved(page);

  // What was there before is in the list too, also after the page was opened again.
  await page.reload();
  await expectTitle(page, "First");
  await showVersions(page, "First");
  const before = rows(page).filter({ hasText: "Kept before another version took its place" });
  await expect(before).toHaveCount(1);
  await expect(before.getByRole("button")).toHaveCount(1);
  await before.getByRole("button").click();
  await expect(preview(page)).toContainText("“Third”. Kept before");
  await restore(page).click();
  await expectTitle(page, "Third");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "First");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Third");
});

test("a preview has the whole story to read, and nothing in it can be changed", async ({
  page,
}) => {
  await knowsAutosave(page);
  await openBlank(page);
  await loadFile(page, example(), "Cinder");
  await chooseInMenu(page, "Save story");
  await showVersions(page, "Cinder");
  await expectAccessible(page);
  await look(page, 0).click();
  const { scenes } = example();
  await expect(preview(page).getByRole("heading", { level: 4 })).toHaveCount(scenes.length);
  await expect(preview(page)).toContainText(`${scenes.length} scenes`);
  await expect(preview(page).getByRole("heading", { name: "Ash", exact: true })).toBeVisible();
  await expect(preview(page).getByRole("textbox")).toHaveCount(0);
  await expect(preview(page).locator("[contenteditable=true]")).toHaveCount(0);
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 1000 });
  await expectAccessible(page);
  await expect(restore(page)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(preview(page)).toHaveCount(0);
  await expectAccessible(page);
});

test("a story that isn’t open gets an earlier version back, and opens", async ({ page }) => {
  await begin(page);
  await another(page, "Snow");
  await showVersions(page, "Third");
  await look(page, 1).click();
  await restore(page).click();
  await expectTitle(page, "First");
  await showMyStories(page);
  await expect(books(page)).toHaveCount(2);
  await expect(cover(page, "Snow")).toBeVisible();
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Third");
});

test("with autosave off, what only the page has is kept before", async ({ page }) => {
  await begin(page);
  await choosePlace(page, "Off");
  await rename(page, "Only here");
  await showVersions(page, "Only here");
  await look(page, 1).click();
  await restore(page).click();
  await expectTitle(page, "First");
  await showVersions(page, "First");
  await rows(page).filter({ hasText: "Kept before" }).getByRole("button").click();
  await expect(preview(page)).toContainText("“Only here”");
});

test("without room for the safety copy nothing changes, and it can be tried again", async ({
  page,
}) => {
  await begin(page);
  await showVersions(page, "Third");
  await refuseVersions(page);
  await look(page, 1).click();
  await restore(page).press("Enter");
  await expect(preview(page).getByRole("alert")).toHaveText(
    "Nothing was changed. The browser refuses to keep a copy of how it is now, for example because it is full.",
  );
  await expect(restore(page)).toBeFocused();
  await expectTitle(page, "Third");
  await page.evaluate("makeRoom()");
  await restore(page).press("Enter");
  await expectTitle(page, "First");
});

test("what another tab wrote meanwhile isn’t replaced before the author knows", async ({
  page,
  context,
}) => {
  await begin(page);
  await another(page, "Snow");
  const other = await context.newPage();
  await other.goto("./");
  await showMyStories(other);
  await cover(other, "Third").press("Enter");
  await expectTitle(other, "Third");
  await showVersions(page, "Third");
  await look(page, 1).click();
  await rename(other, "Fourth");
  await expectAutosaved(other);
  await restore(page).click();
  await expect(preview(page).getByRole("alert")).toContainText("It changed in the meantime");
  await expectTitle(page, "Snow");
  await restore(page).click();
  await expectTitle(page, "First");
  await expectTitle(other, "Fourth");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Fourth");
});

test("the first button has the focus as soon as there is a list, of versions and of Trash", async ({
  page,
}) => {
  await begin(page);
  await another(page, "Ash");
  await watchFocus(page, "Versions");
  await showVersions(page, "Third");
  expect(await focusedThen(page)).toBe("Look at");
  await page.keyboard.press("Escape");
  await myStories(page)
    .getByRole("button", { name: /^Move to Trash: Third, / })
    .press("Enter");
  await watchFocus(page, "Stories in Trash");
  await myStories(page).getByRole("button", { name: "Trash (1)" }).press("Enter");
  expect(await focusedThen(page)).toBe("Restore");
});

test("only a version that the author saved can be deleted, after a second click", async ({
  page,
}) => {
  await begin(page);
  await showVersions(page, "Third");
  await rows(page)
    .nth(1)
    .getByRole("button", { name: /^Delete: / })
    .press("Enter");
  await page.keyboard.press("Escape");
  await expect(list(page)).toBeVisible();
  await expect(rows(page)).toHaveCount(2);
  await page.keyboard.press("Enter");
  const sure = rows(page).nth(1).getByRole("button", { name: "Delete for good?" });
  await expect(sure).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(1);
  await expect(look(page, 0)).toBeFocused();
  await expect(list(page).getByRole("status").filter({ hasText: "Deleted: " })).toBeVisible();
  await rows(page)
    .getByRole("button", { name: /^Delete: / })
    .press("Enter");
  await page.keyboard.press("Enter");
  await expect(list(page)).toContainText("There are none yet.");
  await expect(list(page).getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Enter");
  // The story itself is as it was.
  await expect(cover(page, "Third")).toHaveAccessibleDescription(/^Draft/);
  await myStories(page).getByRole("button", { name: "Close" }).click();
  await expectTitle(page, "Third");
  await expectCan(page, "Undo", true);
});
