import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, tabTo } from "./byName.ts";
import { chooseInMenu, closeAutosaveNews, expectCan, loadFile, openBlank } from "./open.ts";
import { cover, openFromShelf } from "./myStories.ts";
import { expectTitle, rename } from "./storyTitle.ts";
import { newStory } from "../src/model/story.ts";

const log = (page: Page) => page.getByRole("dialog", { name: "History" });
const problem = (page: Page) => page.getByRole("region", { name: "Autosave problem" });

async function named(page: Page, titles: readonly string[]) {
  await openBlank(page);
  for (const title of titles) {
    // oxlint-disable-next-line no-await-in-loop -- one change after another
    await rename(page, title);
    // oxlint-disable-next-line no-await-in-loop -- each is a step of its own
    await page.waitForTimeout(750);
  }
  await expectAutosaved(page);
  await closeAutosaveNews(page);
}

/** From now on the browser refuses every step, as if it were full. */
const refuseSteps = (page: Page) =>
  page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    Object.assign(window, { makeRoom: () => (IDBObjectStore.prototype.put = put) });
    IDBObjectStore.prototype.put = function (value: unknown) {
      if (this.name === "steps") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, value);
    };
  });

test("what was done before the page closed can be undone and redone, and is marked in History", async ({
  page,
}) => {
  const words = log(page)
    .getByRole("listitem")
    .filter({ hasNotText: "Autosave" })
    .locator("span:last-child");
  await openBlank(page);
  await rename(page, "Ash");
  await expectAutosaved(page);
  await page.getByRole("tab", { name: "Ideas" }).click();
  await page.getByRole("textbox", { name: "New idea" }).fill("A pumpkin");
  await page.keyboard.press("Enter");
  await expectAutosaved(page);
  await closeAutosaveNews(page);

  await page.reload();
  const pumpkin = page.getByRole("region", { name: "Board" }).getByText("A pumpkin").first();
  await expect(pumpkin).toBeVisible();
  await chooseInMenu(page, "Undo");
  await expect(pumpkin).toHaveCount(0);
  await chooseInMenu(page, "History");
  await expect(words).toHaveText([
    "Undone. An idea is gone.",
    "An idea was added. Undone.",
    "The title of the story changed.",
  ]);
  await page.keyboard.press("Escape");
  await expectAutosaved(page);

  await page.reload();
  await expectTitle(page, "Ash");
  await expect(pumpkin).toHaveCount(0);
  await chooseInMenu(page, "Redo");
  await expect(pumpkin).toBeVisible();
  await expectCan(page, "Redo", false);
  await chooseInMenu(page, "History");
  await expect(words.filter({ hasText: /^An idea was added\./ })).toHaveText("An idea was added.");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Undo");
  await chooseInMenu(page, "Undo");
  await expectCan(page, "Undo", false);
});

test("a story opened from My Stories has its own steps, and none that leads out of it", async ({
  page,
}) => {
  await named(page, ["Ash", "Ashes"]);
  await chooseInMenu(page, "New story");
  const start = page.getByRole("dialog", { name: "New story" });
  await start.getByRole("textbox").first().fill("Snow");
  await button(page, "Create story").click();
  await expectTitle(page, "Snow");
  await expectAutosaved(page);
  await page.reload();
  await openFromShelf(page, "Ashes");
  await expectTitle(page, "Ashes");
  await expectCan(page, "Redo", false);
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ash");
  await chooseInMenu(page, "Redo");
  await expectTitle(page, "Ashes");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ash");
  await chooseInMenu(page, "Undo");
  await expectCan(page, "Undo", false);
});

test("a refresh right after a change keeps that step too", async ({ page }) => {
  await named(page, ["Ash"]);
  await rename(page, "Ashes");
  await page.reload();
  await expectTitle(page, "Ashes");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ash");
  await expect(page.getByRole("region", { name: "Undo", exact: true })).toHaveCount(0);
});

test("steps that are gone are said when the story opens, once", async ({ page }) => {
  await named(page, ["Ash", "Ashes"]);
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase("plotty-undo");
        request.addEventListener("success", resolve);
        request.addEventListener("error", reject);
      }),
  );
  await page.reload();
  await expectTitle(page, "Ashes");
  const lost = page.getByRole("region", { name: "Undo", exact: true });
  await expect(lost.getByRole("alert")).toHaveText(
    "2 steps from before can’t be undone or redone any more. This browser doesn’t have them any more, or can’t read them. Your story opened from its copy.",
  );
  await expectAccessible(page);
  // In a lower one the tools of the wheel, which stay in sight, cover its gear until the page is scrolled.
  await page.setViewportSize({ width: 320, height: 1000 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  // It is about this story, and not about another that takes its place.
  await chooseInMenu(page, "New story");
  await page.getByRole("dialog", { name: "New story" }).getByRole("textbox").first().fill("Snow");
  await button(page, "Create story").click();
  await expectTitle(page, "Snow");
  await expect(lost).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ashes");
  await tabTo(page, lost.getByRole("button", { name: "OK" }));
  await page.keyboard.press("Enter");
  await expect(lost).toHaveCount(0);
  await expect(page.getByRole("tab", { selected: true }).first()).toBeFocused();
  await loadFile(page, newStory("Rain"), "Rain");
  await expect(lost).toHaveCount(0);
  await openFromShelf(page, "Ashes");
  await expectTitle(page, "Ashes");
  await expect(lost).toHaveCount(0);
  await chooseInMenu(page, "History");
  await expect(log(page)).toContainText("2 steps from before can’t be undone or redone any more.");
  await page.keyboard.press("Escape");
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Ashes");
  await expect(lost).toHaveCount(0);
});

test("without room for the steps the story is kept, and it is said until there is room", async ({
  page,
}) => {
  await named(page, ["Ash"]);
  await refuseSteps(page);
  await rename(page, "Ashes");
  await expect(problem(page).getByRole("alert")).toHaveText(
    "Not every step of Undo is kept. This browser is full, or refuses to keep them. Once Plotty closes, the oldest 2 steps can’t be undone any more. Your story itself is kept.",
  );
  await expectAccessible(page);
  // In a lower one the tools of the wheel, which stay in sight, cover its gear until the page is scrolled.
  await page.setViewportSize({ width: 320, height: 1000 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectCan(page, "Undo", true);
  await tabTo(page, button(page, "Try again"));
  await page.keyboard.press("Enter");
  await expect(problem(page)).toContainText("It still can’t be kept.");
  await expect(button(page, "Try again")).toBeFocused();
  await page.evaluate("makeRoom()");
  await page.keyboard.press("Enter");
  await expect(problem(page)).toHaveCount(0);
  await expect(page.getByRole("tab", { selected: true }).first()).toBeFocused();
  await page.reload();
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Ash");
});

test("a story that is still being looked up doesn’t take the place of one that was made meanwhile", async ({
  page,
}) => {
  await named(page, ["Ash", "Ashes"]);
  await chooseInMenu(page, "New story");
  const start = page.getByRole("dialog", { name: "New story" });
  await start.getByRole("textbox").first().fill("Snow");
  await button(page, "Create story").click();
  await expectAutosaved(page);
  // The browser takes its time to find the steps.
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own index below
    const { getAll } = IDBIndex.prototype;
    IDBIndex.prototype.getAll = function (key: IDBValidKey) {
      const request = getAll.call(this, key);
      if (this.objectStore.name !== "steps") return request;
      const late = Object.assign(new EventTarget(), { result: null as unknown });
      request.addEventListener("success", () => {
        late.result = request.result;
        Object.assign(window, { found: () => late.dispatchEvent(new Event("success")) });
      });
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- all that Plotty uses of it
      return late as unknown as IDBRequest<unknown[]>;
    };
  });
  const found = () => page.waitForFunction("window.found").then(() => page.evaluate("found()"));
  await chooseInMenu(page, "New story");
  await start.getByRole("button", { name: "Open story" }).click();
  await cover(page, "Ashes").press("Enter");
  // The author goes back before it has opened.
  await page.waitForFunction("window.found");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "My Stories" })).toHaveCount(0);
  await found();
  await page.waitForTimeout(300);
  await expectTitle(page, "Snow");
  await start.getByRole("button", { name: "Cancel" }).click();

  // Without anything else in between it opens.
  await page.evaluate("delete window.found");
  await openFromShelf(page, "Ashes");
  await found();
  await expectTitle(page, "Ashes");

  // Of two that are chosen one after the other, the last one opens, whichever is found first.
  await page.evaluate("delete window.found");
  await openFromShelf(page, "Snow");
  await found();
  await expectTitle(page, "Snow");
  await chooseInMenu(page, "New story");
  await start.getByRole("textbox").first().fill("Rain");
  await button(page, "Create story").click();
  await expectAutosaved(page);
  await page.evaluate("delete window.found");
  await openFromShelf(page, "Ashes");
  await page.waitForFunction("window.found");
  const first = await page.evaluateHandle("window.found");
  await page.evaluate("delete window.found");
  await cover(page, "Snow").evaluate((book: HTMLElement, foundFirst) => {
    book.click();
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- it was made above
    (foundFirst as () => void)();
  }, first);
  await found();
  await expectTitle(page, "Snow");
  await expect(page.getByRole("dialog", { name: "My Stories" })).toHaveCount(0);
});
