import { expectTitle, rename, storyRow } from "./storyTitle.ts";
import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "./open.ts";
import { expectAccessible } from "./accessible.ts";

/** The menu, which is there but hidden, has the word "autosaved" too. */
const SAVED = /autosaved \d\d:\d\d/;

const menu = (page: Page) => page.getByRole("region", { name: "Autosave", exact: true });
const news = (page: Page) => page.getByRole("region", { name: "About autosave" });

async function choose(page: Page, place: string) {
  await page.getByRole("button", { name: "Autosave", exact: true }).click();
  await menu(page).getByRole("radio", { name: place }).check();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
}

test("a change survives a refresh, and closing the page", async ({ page, context, baseURL }) => {
  const elsewhere: string[] = [];
  context.on("request", (request) => {
    if (!request.url().startsWith(baseURL ?? "")) elsewhere.push(request.url());
  });
  await openBlank(page);
  await expect(storyRow(page)).toContainText("autosave on");
  await page.getByRole("tab", { name: "Tags" }).click();
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type("Mara");
  await page.keyboard.press("Enter");
  await rename(page, "Cinder");
  await expect(storyRow(page)).toContainText(SAVED);
  await page.reload();
  await expectTitle(page, "Cinder");
  await expect(storyRow(page)).toContainText(SAVED);
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  await page.getByRole("tab", { name: "Tags" }).click();
  await expect(page.locator("button[data-tag]", { hasText: "Mara" })).toBeVisible();

  await rename(page, "Cinder and ash");
  await page.close();
  const again = await context.newPage();
  await again.goto("./");
  await expectTitle(again, "Cinder and ash");
  expect(elsewhere).toEqual([]);
});

test("a refresh right after a change loses nothing", async ({ page }) => {
  await openBlank(page);
  for (const words of ["One", "Two", "Three"]) {
    await rename(page, words);
    await page.reload();
    await expectTitle(page, words);
  }
});

test("each tab comes back to its own story", async ({ page, context }) => {
  await openBlank(page);
  await rename(page, "Both");
  await page.reload();
  const other = await context.newPage();
  await other.goto("./");
  await expectTitle(other, "Both");
  await rename(other, "Other");
  await other.reload();
  await rename(page, "Own");
  await page.reload();
  await expectTitle(page, "Own");
  await other.reload();
  await expectTitle(other, "Other");
});

test("the notice comes once, and its answers work", async ({ page }) => {
  await openBlank(page);
  await expect(news(page)).toHaveCount(0);
  await rename(page, "Cinder");
  await expect(news(page)).toContainText("on this device only");
  await expectAccessible(page);
  await news(page).getByRole("button", { name: "This tab only" }).click();
  await expect(news(page)).toHaveCount(0);
  await expect(storyRow(page)).toContainText("(this tab only)");
  await rename(page, "Ash");
  await page.reload();
  await expectTitle(page, "Ash");
  await expect(news(page)).toHaveCount(0);
  await expect(storyRow(page)).toContainText("(this tab only)");
});

test("with autosave off, the browser asks before it closes the page", async ({ page }) => {
  await openBlank(page);
  await choose(page, "Off");
  await expect(storyRow(page)).toContainText("autosave off");
  await rename(page, "Cinder");
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
});

test("the menu works with the keyboard, and deletes on the second click", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await news(page).getByRole("button", { name: "Got it" }).click();
  const button = page.getByRole("button", { name: "Autosave", exact: true });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(menu(page)).toContainText("nothing is sent anywhere");
  await expectAccessible(page);
  await page.keyboard.press("Tab");
  await expect(menu(page).getByRole("radio", { name: "Save in this browser" })).toBeFocused();
  await menu(page).getByRole("button", { name: "Delete autosaved copies" }).click();
  await menu(page).getByRole("button", { name: "Click again to delete" }).click();
  await expect(menu(page)).toContainText("Deleted.");
  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await expectTitle(page, "Cinder");
  await page.reload();
  await expectTitle(page, "");
});

test("a browser that keeps nothing says so, and the app works", async ({ page }) => {
  await page.addInitScript(() => {
    const refuse = () => {
      throw new DOMException("No", "QuotaExceededError");
    };
    IDBFactory.prototype.open = refuse;
    Storage.prototype.setItem = refuse;
    Storage.prototype.getItem = refuse;
  });
  await openBlank(page);
  await rename(page, "Cinder");
  await expect(storyRow(page)).toContainText("autosave unavailable");
  await expect(page).toHaveTitle(/^Cinder — /);
  await expectAccessible(page);
});

test("a damaged copy is named and stays, and a blank story opens", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expect(storyRow(page)).toContainText(SAVED);
  /** Gives the files in the browser, and puts another text in the first one. */
  const change = (file: string | null) =>
    page.evaluate(async (text) => {
      const done = <Result>(request: IDBRequest<Result>) =>
        new Promise<Result>((resolve, reject) => {
          request.addEventListener("success", () => resolve(request.result));
          request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
        });
      const database = await done(indexedDB.open("plotty"));
      const store = database.transaction("copies", "readwrite").objectStore("copies");
      const copies: unknown[] = await done(store.getAll());
      if (text !== null) await done(store.put(Object.assign({}, copies[0], { file: text })));
      database.close();
      return JSON.stringify(copies);
    }, file);
  await change("alert(1)");
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("The copy of “Cinder”");
  await expectTitle(page, "");
  await expectAccessible(page);
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await rename(page, "New");
  await expect(storyRow(page)).toContainText(SAVED);
  expect(await change(null)).toContain("alert(1)");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("the menu fits", async ({ page }) => {
    await openBlank(page);
    await page.getByRole("button", { name: "Autosave", exact: true }).tap();
    await menu(page).getByRole("radio", { name: "This tab only" }).tap();
    await expect(storyRow(page)).toContainText("autosave: this tab only");
    const box = await menu(page).boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true);
    await menu(page).getByRole("button", { name: "Close" }).tap();
    await expect(menu(page)).toBeHidden();
  });
});
