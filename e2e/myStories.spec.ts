import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { choosePlace, expectAutosaved } from "./autosaved.ts";
import { button, expectSaid, message, tabTo } from "./byName.ts";
import { jotter, newNote } from "./jotterNotes.ts";
import { books, cover, myStories, showMyStories, titlesOnShelf } from "./myStories.ts";
import { chooseInMenu, expectCan, knowsAutosave, openBlank } from "./open.ts";
import { expectTitle, rename } from "./storyTitle.ts";

/** Makes these stories one after another. The last one stays open. */
async function make(page: Page, titles: readonly string[]) {
  await knowsAutosave(page);
  await openBlank(page);
  const [first, ...others] = titles;
  await rename(page, first);
  await expectAutosaved(page);
  for (const title of others) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await begin(page, title);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await expectAutosaved(page);
  }
}

async function begin(page: Page, title: string) {
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill(title);
  await page.keyboard.press("Enter");
  await expectTitle(page, title);
}

const more = (page: Page, title: string) =>
  myStories(page).getByRole("button", { name: new RegExp(`^More for ${title}, `) });
const act = (page: Page, what: string, title: string) =>
  myStories(page).getByRole("button", { name: new RegExp(`^${what} ${title}, `) });
const question = (page: Page, name: RegExp | string) => page.getByRole("dialog", { name });

/** Has the browser refuse to keep copies until `makeRoom()` is called. */
const refuseCopies = (page: Page) =>
  page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = function (...given: Parameters<typeof put>) {
      if (this.name === "copies") throw new DOMException("Full", "QuotaExceededError");
      return put.apply(this, given);
    };
    Object.assign(window, {
      makeRoom: () => {
        IDBObjectStore.prototype.put = put;
      },
    });
  });

test("with the keys alone a story opens from the shelf, and goes on by itself", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow", "Rain"]);
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(["Rain", "Snow", "Ash"]);
  await expect(cover(page, "Rain")).toBeFocused();
  await expect(cover(page, "Rain")).toHaveAccessibleDescription("Draft Open now");
  await expect(cover(page, "Snow")).toHaveAccessibleDescription("Draft");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(myStories(page)).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem").and(page.locator(":focus"))).toBeVisible();
  // The menu goes to what is typed.
  await page.keyboard.type("Open");
  await expect(page.getByRole("menuitem", { name: "Open story" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(myStories(page)).toBeVisible();
  await tabTo(page, cover(page, "Ash"));
  await page.keyboard.press("Enter");
  await expect(myStories(page)).toHaveCount(0);
  await expectTitle(page, "Ash");
  await expectSaid(page, "“Ash” is open.");
  await expect(button(page, "Menu")).toBeFocused();
  // Undo is about this story, and never leads to another.
  await expectCan(page, "Redo", false);
  await chooseInMenu(page, "Undo");
  await expectCan(page, "Undo", false);
  await chooseInMenu(page, "Redo");
  await expectTitle(page, "Ash");

  // The one that is open stays as it is.
  await showMyStories(page);
  await cover(page, "Ash").click();
  await expect(myStories(page)).toHaveCount(0);
  await expectTitle(page, "Ash");
});

test("more than eight stories are there, and the same titles are told apart", async ({ page }) => {
  await make(page, ["Ash", "Ash", ...Array.from({ length: 8 }, (_, i) => `Story ${i + 1}`)]);
  await showMyStories(page);
  await expect(books(page)).toHaveCount(10);
  const names = await titlesOnShelf(page).evaluateAll((all) =>
    all.map((each) => each.getAttribute("aria-label")),
  );
  expect(new Set(names).size).toBe(10);
  // What tells them apart is there to be seen too.
  const same = await books(page)
    .filter({ has: page.getByRole("button", { name: /^Ash, / }) })
    .locator("p")
    .allTextContents();
  expect(new Set(same).size).toBe(2);
});

test("what can be done with a book opens beside it, and doesn’t open the story", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow"]);
  await page.setViewportSize({ width: 320, height: 640 });
  await showMyStories(page);
  await tabTo(page, more(page, "Ash"));
  await page.keyboard.press("Enter");
  await expect(more(page, "Ash")).toHaveAttribute("aria-expanded", "true");
  await expectAccessible(page);
  const isCut = () => myStories(page).evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth);
  expect(await isCut()).toBe(false);
  await page.keyboard.press("Tab");
  await expect(act(page, "Rename", "Ash")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more(page, "Ash")).toBeFocused();
  await expect(more(page, "Ash")).toHaveAttribute("aria-expanded", "false");
  await expect(myStories(page)).toBeVisible();

  const colorOf = () =>
    cover(page, "[A-Z]\\w+")
      .last()
      .evaluate((it) => it.style.background);
  const color = await colorOf();
  await page.keyboard.press("Enter");
  await act(page, "Rename", "Ash").press("Enter");
  const field = question(page, "Rename story").getByRole("textbox", { name: "Name of the story" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Ash");
  await expectAccessible(page);
  await field.fill("Donaudampfschifffahrtsgesellschaftskapitän and everything that came after");
  await page.keyboard.press("Enter");
  await expectSaid(page, "“Ash” is called “Donau");
  await expect(act(page, "Rename", "Donau.*")).toBeFocused();
  // It changed just now, so it comes first.
  await expect(titlesOnShelf(page)).toHaveText([/^Donau/, "Snow"]);
  expect(await cover(page, "Donau.*").evaluate((it) => it.style.background)).toBe(color);
  expect(await isCut()).toBe(false);
  await expectAccessible(page);

  const coming = page.waitForEvent("download");
  await act(page, "Download story", "Donau.*").press("Enter");
  const file = await coming;
  expect(await readFile(await file.path(), "utf8")).toContain("everything that came after");
  await expectSaid(page, "was handed to the browser to download.");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expectTitle(page, "Snow");
  await showMyStories(page);
  await cover(page, "Donau.*").press("Enter");
  // The new title is a step of its own.
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ash");
});

test("the story that is open gets its new title at once, and Undo takes it back", async ({
  page,
}) => {
  await make(page, ["Ash"]);
  await showMyStories(page);
  await more(page, "Ash").click();
  await act(page, "Rename", "Ash").click();
  await page.keyboard.type("Snow");
  await page.keyboard.press("Enter");
  await expect(titlesOnShelf(page)).toHaveText(["Snow"]);
  await button(page, "Close").click();
  await expectTitle(page, "Snow");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ash");
});

test("a story that another tab has open is renamed there, and stays one story", async ({
  page,
  context,
}) => {
  await make(page, ["Ash", "Snow"]);
  const other = await context.newPage();
  await other.goto("./");
  await expectTitle(other, "Snow");
  await showMyStories(other);
  await cover(other, "Ash").press("Enter");
  await expectTitle(other, "Ash");

  await showMyStories(page);
  await more(page, "Ash").click();
  await act(page, "Rename", "Ash").click();
  await page.keyboard.type("Rain");
  await page.keyboard.press("Enter");
  await expectSaid(page, "“Ash” is called “Rain” now.");
  await expectTitle(other, "Rain");
  // What is done there from then on goes to the same story.
  await rename(other, "Rainfall");
  await expectAutosaved(other);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(["Rainfall", "Snow"]);
  await chooseInMenu(other, "Undo");
  await expectTitle(other, "Rain");
});

test("a story that goes on in two tabs becomes two, and the author is told", async ({
  page,
  context,
}) => {
  await make(page, ["Ash"]);
  const other = await context.newPage();
  await other.setViewportSize({ width: 320, height: 640 });
  await other.goto("./");
  await expectTitle(other, "Ash");
  await rename(page, "Ashes");
  await expectAutosaved(page);

  // It comes to the front again, and nothing has changed there, so the other tab keeps its story.
  await other.bringToFront();
  await other.keyboard.press("ControlOrMeta+s");
  const told = message(other, "“Ash” changed in another tab too.");
  await expect(told).toContainText(
    "Your changes here are kept as a story of their own. Both are in My Stories.",
  );
  await expect(other.getByRole("dialog")).toHaveCount(0);
  await expectAccessible(other);
  await told.getByRole("button", { name: /^Close message/ }).press("Enter");
  await expect(told).toHaveCount(0);

  await showMyStories(other);
  await expect(titlesOnShelf(other)).toHaveText(["Ash", "Ashes"]);
  await rename(page, "Ashes again");
  await expectAutosaved(page);
  await expect(message(page, "changed in another tab")).toHaveCount(0);
  await page.reload();
  await expectTitle(page, "Ashes again");
});

test("a title that the browser refuses in another tab costs nothing there, not even Redo", async ({
  page,
  context,
}) => {
  await make(page, ["Ash", "Snow"]);
  const other = await context.newPage();
  await other.goto("./");
  await showMyStories(other);
  await cover(other, "Ash").press("Enter");
  await expectTitle(other, "Ash");
  await rename(other, "Ashes");
  await chooseInMenu(other, "Undo");
  await expectTitle(other, "Ash");
  await expectAutosaved(other);
  await refuseCopies(other);
  await showMyStories(page);
  await more(page, "Ash").click();
  await act(page, "Rename", "Ash").click();
  await page.keyboard.type("Rain");
  await page.keyboard.press("Enter");
  await expect(message(page, "“Ash” wasn’t renamed.")).toBeVisible();
  await expectTitle(other, "Ash");
  await chooseInMenu(other, "Redo");
  await expectTitle(other, "Ashes");
});

test("with autosave off it asks before the story that is open is lost", async ({ page }) => {
  await make(page, ["Ash", "Snow"]);
  await choosePlace(page, "Off");
  await rename(page, "Snowfall");
  await showMyStories(page);
  await expect(cover(page, "Snowfall")).toHaveAccessibleDescription("Only in this page Open now");
  const asked = question(page, "Keep “Snowfall” first?");
  await cover(page, "Ash").press("Enter");
  await expect(asked.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expect(asked).toContainText(
    "Autosave is off. What you changed in “Snowfall” would be lost when “Ash” opens.",
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press("Escape");
  await expect(asked).toHaveCount(0);
  await expect(cover(page, "Ash")).toBeFocused();
  await expectTitle(page, "Snowfall");

  // A file is enough, once the author has seen that it is there.
  await page.keyboard.press("Enter");
  const coming = page.waitForEvent("download");
  await asked.getByRole("button", { name: "Download story" }).press("Enter");
  await coming;
  await expect(asked.locator("output")).toContainText("Look whether it is there before you go on.");
  await expect(asked.getByRole("button", { name: "Download story" })).toBeFocused();
  await asked.getByRole("button", { name: "Open “Ash”" }).press("Enter");
  await expectTitle(page, "Ash");

  // So is a version in My Stories, which opens again.
  await rename(page, "Ashes");
  await showMyStories(page);
  await cover(page, "Snow").press("Enter");
  await question(page, "Keep “Ashes” first?").getByRole("button", { name: "Save story" }).click();
  await expectTitle(page, "Snow");
  await showMyStories(page);
  await expect(cover(page, "Ashes")).toHaveAccessibleDescription("Saved");
  await page.keyboard.press("Escape");

  // And the author can let go of it.
  await rename(page, "Snowed in");
  await showMyStories(page);
  await cover(page, "Ashes").press("Enter");
  await button(page, "Open without saving").click();
  await expectTitle(page, "Ashes");
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(["Ashes", "Snow"]);
});

test("cancelling while the story is being saved opens nothing", async ({ page }) => {
  await make(page, ["Ash", "Snow"]);
  await choosePlace(page, "Off");
  await rename(page, "Snowfall");
  // The browser takes its time to say that it kept a version.
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { add } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.add = function (value: unknown) {
      const request = add.call(this, value);
      if (this.name !== "versions") return request;
      const late = Object.assign(new EventTarget(), { result: null });
      request.addEventListener("success", () => {
        Object.assign(window, { goOn: () => late.dispatchEvent(new Event("success")) });
      });
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- all that Plotty uses of it
      return late as unknown as IDBRequest<IDBValidKey>;
    };
  });
  await showMyStories(page);
  await cover(page, "Ash").press("Enter");
  const asked = question(page, "Keep “Snowfall” first?");
  await asked.getByRole("button", { name: "Save story" }).press("Enter");
  await page.waitForFunction("window.goOn");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.evaluate("goOn()");
  await expect(message(page, "Saved “Snowfall”")).toBeVisible();
  await page.waitForTimeout(300);
  await expectTitle(page, "Snowfall");
});

test("when the browser has no room, the story that is open stays until it is kept", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow"]);
  await refuseCopies(page);
  await rename(page, "Snowfall");
  await showMyStories(page);
  await cover(page, "Ash").press("Enter");
  const asked = question(page, "Keep “Snowfall” first?");
  await expect(asked).toContainText("This browser has no room for all of the story.");
  await expect(asked.getByRole("button")).toHaveText(["Cancel", "Download story", "Try again"]);
  await expectAccessible(page);
  const again = asked.getByRole("button", { name: "Try again" });
  await again.press("Enter");
  await expect(asked.locator("output")).toHaveText("It still can’t be kept.");
  await expect(again).toBeFocused();
  await page.evaluate("makeRoom()");
  await again.press("Enter");
  await expectTitle(page, "Ash");
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(["Snowfall", "Ash"]);
});

test("a title that the browser refuses to keep is told, and the old one stays", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow"]);
  await refuseCopies(page);
  await showMyStories(page);
  await more(page, "Ash").click();
  await act(page, "Rename", "Ash").click();
  await page.keyboard.type("Rain");
  await page.keyboard.press("Enter");
  await expect(message(page, "“Ash” wasn’t renamed.")).toBeVisible();
  await expect(titlesOnShelf(page)).toHaveText(["Snow", "Ash"]);
  // The one that is open as well.
  await more(page, "Snow").click();
  await act(page, "Rename", "Snow").click();
  await page.keyboard.type("Hail");
  await page.keyboard.press("Enter");
  await expect(message(page, "“Snow” wasn’t renamed.")).toBeVisible();
  await expect(titlesOnShelf(page)).toHaveText(["Snow", "Ash"]);
  await expectTitle(page, "Snow");
});

test("a story whose last save fails while another is being opened is asked about first", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow"]);
  // The browser takes its time, and then refuses.
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = function (copy: { readonly title?: string }) {
      if (this.name !== "copies" || copy.title !== "Snowfall") return put.call(this, copy);
      const late = Object.assign(new EventTarget(), { result: null, error: null });
      Object.assign(window, { refuse: () => late.dispatchEvent(new Event("error")) });
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- all that Plotty uses of it
      return late as unknown as IDBRequest<IDBValidKey>;
    };
  });
  await rename(page, "Snowfall");
  await begin(page, "Rain");
  await showMyStories(page);
  await cover(page, "Ash").press("Enter");
  await page.waitForFunction("window.refuse");
  await page.evaluate("refuse()");
  const asked = question(page, "Something isn’t saved yet");
  await expect(asked.getByRole("listitem")).toHaveText(["“Snowfall”, which Undo or Redo leads to"]);
  await expectTitle(page, "Rain");
  await asked.getByRole("button", { name: "Go on without it" }).press("Enter");
  await expectTitle(page, "Ash");
});

test("a note that was begun isn’t lost without a question", async ({ page }) => {
  await make(page, ["Ash", "Snow"]);
  await button(page, "Jotter").click();
  await jotter(page)
    .getByRole("button", { name: /^Add note on / })
    .click();
  const note = newNote(jotter(page));
  await note.fill("A glass slipper");
  await showMyStories(page);
  await cover(page, "Ash").press("Enter");
  const asked = question(page, "Something isn’t saved yet");
  await expect(asked.getByRole("listitem")).toHaveText(["A new note in the Jotter"]);
  await expectAccessible(page);
  await asked.getByRole("button", { name: "Cancel" }).click();
  await page.keyboard.press("Escape");
  await expect(note).toHaveText("A glass slipper");
  await showMyStories(page);
  await cover(page, "Ash").press("Enter");
  await asked.getByRole("button", { name: "Go on without it" }).click();
  await expectTitle(page, "Ash");
  await expect(note).toHaveCount(0);
  // The browser doesn't ask for it when the page closes either.
  await page.reload();
  await expectTitle(page, "Ash");
});
