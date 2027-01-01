import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { jotter, newNote } from "./jotterNotes.ts";
import { books, cover, moveToTrash, myStories, showMyStories, trash } from "./myStories.ts";
import { chooseInMenu, expectCan, knowsAutosave, openBlank } from "./open.ts";
import { expectTitle, rename } from "./storyTitle.ts";

/** Makes these stories one after another. The last one stays open. */
async function make(page: Page, titles: readonly string[]) {
  await knowsAutosave(page);
  await openBlank(page);
  await rename(page, titles[0]);
  await expectAutosaved(page);
  for (const title of titles.slice(1)) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await begin(page, title);
  }
}

async function begin(page: Page, title: string) {
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill(title);
  await page.keyboard.press("Enter");
  await expectTitle(page, title);
  await expectAutosaved(page);
}

const undo = (page: Page) => myStories(page).getByRole("button", { name: /^Undo: / });
const opener = (page: Page, number: number) =>
  myStories(page).getByRole("button", { name: `Trash (${number})` });
const inTrash = (page: Page) =>
  trash(page).getByRole("list", { name: "Stories in Trash" }).getByRole("listitem");
const question = (page: Page) => page.getByRole("dialog", { name: /for good\?$/ });
const newStory = (page: Page) => page.getByRole("dialog", { name: "New story" });
const isCut = (page: Page) =>
  page
    .locator("dialog[open]")
    .last()
    .evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth);

test("with the keys alone a story goes to Trash and comes back", async ({ page }) => {
  await make(page, ["Ash", "Snow", "Rain"]);
  await showMyStories(page);
  const more = myStories(page).getByRole("button", { name: /^More for Snow, / });
  await tabTo(page, more);
  await page.keyboard.press("Enter");
  await tabTo(page, myStories(page).getByRole("button", { name: /^Move to Trash: Snow, / }));
  await page.keyboard.press("Enter");
  await expect(books(page)).toHaveCount(2);
  await expect(cover(page, "Ash")).toBeFocused();
  await expectSaid(page, "Moved “Snow” to Trash.");
  await expectAccessible(page);
  await undo(page).press("Enter");
  await expect(books(page)).toHaveCount(3);
  await expect(cover(page, "Snow")).toBeFocused();
  await expectSaid(page, "Restored “Snow”.");
  await expect(undo(page)).toHaveCount(0);

  // It is in Trash after a restart too.
  await moveToTrash(page, "Snow");
  await expect(opener(page, 1)).toBeVisible();
  await page.reload();
  await expectTitle(page, "Rain");
  await showMyStories(page);
  await tabTo(page, opener(page, 1));
  await page.keyboard.press("Enter");
  await expect(inTrash(page)).toHaveText([/^Snow, moved /]);
  await expect(inTrash(page).getByRole("button", { name: /^Restore Snow, / })).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expectSaid(page, "Restored “Snow”.");
  await expect(trash(page)).toContainText("Trash is empty.");
  await expect(trash(page).getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener(page, 0)).toBeFocused();
  await expect(books(page)).toHaveCount(3);
});

test("a story whose title is taken comes back with a number, and that is said", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow"]);
  await showMyStories(page);
  await moveToTrash(page, "Ash");
  await expect(opener(page, 1)).toBeVisible();
  await page.keyboard.press("Escape");
  await begin(page, "Ash");
  await showMyStories(page);
  await opener(page, 1).click();
  await inTrash(page)
    .getByRole("button", { name: /^Restore Ash, / })
    .click();
  await expectSaid(page, "Restored as “Ash (2)”, because “Ash” is already in My Stories.");
});

test("emptying Trash asks first, and then nothing is left", async ({ page }) => {
  await make(page, ["Ash", "Snow", "Rain"]);
  await page.setViewportSize({ width: 320, height: 900 });
  await showMyStories(page);
  await moveToTrash(page, "Ash");
  await expect(opener(page, 1)).toBeVisible();
  await moveToTrash(page, "Snow");
  await opener(page, 2).click();
  await expect(inTrash(page)).toHaveCount(2);
  expect(await isCut(page)).toBe(false);
  await expectAccessible(page);
  const empty = trash(page).getByRole("button", { name: "Empty Trash" });
  await tabTo(page, empty);
  await page.keyboard.press("Enter");
  await expect(question(page)).toHaveAccessibleName("Delete 2 stories for good?");
  await expect(question(page).getByRole("listitem")).toHaveText(["Snow", "Ash"]);
  await expect(question(page)).toContainText("This can’t be undone.");
  await expect(question(page).getByRole("button", { name: "Cancel" })).toBeFocused();
  expect(await isCut(page)).toBe(false);
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(question(page)).toHaveCount(0);
  await expect(empty).toBeFocused();
  await expect(inTrash(page)).toHaveCount(2);

  await page.keyboard.press("Enter");
  await tabTo(page, question(page).getByRole("button", { name: "Delete 2 stories for good" }));
  await page.keyboard.press("Enter");
  await expectSaid(page, "Deleted 2 stories for good.");
  await expect(trash(page).getByRole("button", { name: "Close" })).toBeFocused();
  await page.reload();
  await showMyStories(page);
  await expect(opener(page, 0)).toBeVisible();
  await expect(books(page)).toHaveCount(1);
});

test("the story that is open can go too, and a new one begins then", async ({ page }) => {
  await make(page, ["Ash", "Snow"]);
  await showMyStories(page);
  await moveToTrash(page, "Snow");
  await expect(books(page)).toHaveCount(1);
  await expect(cover(page, "Ash")).toBeFocused();
  await expect(myStories(page)).not.toContainText("Open now");
  await expect(page.getByRole("region", { name: "Story in Trash" })).toHaveCount(0);
  await expectAccessible(page);
  await myStories(page).getByRole("button", { name: "New story" }).click();
  await expect(newStory(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expectTitle(page, "");
  // Undo never leads to a story in Trash.
  await expectCan(page, "Undo", false);
  await expectCan(page, "Redo", false);

  await showMyStories(page);
  await opener(page, 1).click();
  await inTrash(page)
    .getByRole("button", { name: /^Restore Snow, / })
    .click();
  await page.keyboard.press("Escape");
  await cover(page, "Snow").click();
  await expectTitle(page, "Snow");
});

test("all stories go at once, and Undo brings back exactly those", async ({ page }) => {
  await make(page, ["Ash", "Snow", "Rain"]);
  await showMyStories(page);
  await moveToTrash(page, "Ash");
  await expect(books(page)).toHaveCount(2);
  await button(page, "Move all 2 stories to Trash").click();
  await expectSaid(page, "Moved 2 stories to Trash.");
  await expect(books(page)).toHaveCount(0);
  await expect(myStories(page).getByRole("heading", { name: "My Stories" })).toBeFocused();
  await expect(opener(page, 3)).toBeVisible();
  await undo(page).click();
  await expectSaid(page, "Restored 2 stories.");
  await expect(books(page)).toHaveCount(2);
  await expect(opener(page, 1)).toBeVisible();
});

test("a note that was begun keeps the open story out of Trash", async ({ page }) => {
  await make(page, ["Ash"]);
  await button(page, "Jotter").click();
  await jotter(page)
    .getByRole("button", { name: /^Add note on / })
    .click();
  await expect(newNote(jotter(page))).toBeFocused();
  await page.keyboard.type("What if");
  await showMyStories(page);
  await moveToTrash(page, "Ash");
  await expectSaid(
    page,
    "Nothing was moved, because this would be lost: A new note in the Jotter. Save or discard it first.",
  );
  await expect(books(page)).toHaveCount(1);
  await expect(undo(page)).toHaveCount(0);
});

test("nothing can be changed in the open story while it is on its way to Trash", async ({
  page,
}) => {
  await make(page, ["Ash", "Snow"]);
  await showMyStories(page);
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = function (row: unknown) {
      const request = put.call(this, row);
      if (this.name !== "stories") return request;
      const late = Object.assign(new EventTarget(), { result: null });
      const goOn = () => late.dispatchEvent(new Event("success"));
      request.addEventListener("success", () => Object.assign(window, { goOn }));
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- all that Plotty uses of it
      return late as unknown as IDBRequest<IDBValidKey>;
    };
  });
  await myStories(page)
    .getByRole("button", { name: /^More for Snow, / })
    .click();
  await myStories(page)
    .getByRole("button", { name: /^Move to Trash: Snow, / })
    .click();
  await page.waitForFunction("window.goOn");
  await page.keyboard.press("Escape");
  await myStories(page).getByRole("button", { name: "Close" }).click();
  await expect(myStories(page)).toBeVisible();
  await page.evaluate("goOn()");
  await expectSaid(page, "Moved “Snow” to Trash.");
  await myStories(page).getByRole("button", { name: "Close" }).click();
  await expect(newStory(page)).toBeVisible();
});

/** Holds back what the browser keeps of stories until the event "test:go". */
const holdCopies = (page: Page) =>
  page.evaluate(() => {
    const original = Reflect.get(IDBObjectStore.prototype, "put");
    let isHeld = true;
    addEventListener("test:go", () => (isHeld = false));
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...row) {
      const request: IDBRequest<IDBValidKey> = Reflect.apply(original, this, row);
      // The transaction stays open as long as it is asked something.
      const wait = () => {
        if (isHeld) this.count().addEventListener("success", wait);
      };
      if (this.name === "copies") wait();
      return request;
    };
  });

test("another tab that has the story open says so, and keeps what is in it", async ({ page }) => {
  await make(page, ["Ash"]);
  const other = await page.context().newPage();
  await other.goto("/");
  await expectTitle(other, "Ash");
  await showMyStories(page);
  await moveToTrash(page, "Ash");
  const news = other.getByRole("region", { name: "Story in Trash" });
  await expect(news.getByRole("alert")).toContainText("Another tab moved this story to Trash.");
  await expectAccessible(other);
  await other.setViewportSize({ width: 320, height: 900 });
  await expectAccessible(other);
  await rename(other, "Ashes");
  await expect(opener(page, 1)).toBeVisible();
  await news.getByRole("button", { name: "Restore" }).press("Enter");
  await expect(news).toHaveCount(0);
  await expectSaid(other, "Restored “Ashes”.");
  await expectTitle(other, "Ashes");
  await expectAutosaved(other);

  // And once it was deleted for good.
  await page.reload();
  await showMyStories(page);
  await moveToTrash(page, "Ashes");
  await opener(page, 1).click();
  await button(page, "Empty Trash").click();
  await button(page, "Delete 1 story for good").click();
  await expect(news.getByRole("alert")).toContainText("Another tab deleted this story for good.");
  // While the browser takes its time, the page goes on saying that the story isn’t kept.
  await holdCopies(other);
  const keep = news.getByRole("button", { name: "Keep it as a story" });
  await keep.press("Enter");
  await expect(news.getByRole("status")).toHaveText("Keeping the story…");
  await expect(keep).toHaveAttribute("aria-disabled", "true");
  await expect(keep).toBeFocused();
  await keep.press("Enter");
  await expectAccessible(other);
  await other.evaluate(() => window.dispatchEvent(new Event("test:go")));
  // At once, as someone does who sees that it is kept.
  await Promise.all([
    other.waitForEvent("load"),
    other.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const look = () => {
            if (document.querySelector('[aria-label="Story in Trash"]')) return;
            watcher.disconnect();
            location.reload();
            resolve();
          };
          const watcher = new MutationObserver(look);
          watcher.observe(document.body, { childList: true, subtree: true });
          look();
        }),
    ),
  ]);
  await expectTitle(other, "Ashes");
});
