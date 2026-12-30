import { expectTitle, rename } from "./storyTitle.ts";
import { expect, test, type Page } from "@playwright/test";
import { button, expectSaid, tabTo } from "./byName.ts";
import { openBlank } from "./open.ts";
import { autosave, choosePlace, expectAutosaved, storyTab } from "./autosaved.ts";
import { expectAccessible } from "./accessible.ts";

const news = (page: Page) => page.getByRole("region", { name: "About autosave" });

test("a change survives a refresh, and closing the page", async ({ page, context, baseURL }) => {
  const elsewhere: string[] = [];
  context.on("request", (request) => {
    if (!request.url().startsWith(baseURL ?? "")) elsewhere.push(request.url());
  });
  await openBlank(page);
  await page.getByRole("tab", { name: "Tags" }).click();
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type("Mara");
  await page.keyboard.press("Enter");
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Cinder");
  await expectAutosaved(page);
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
  await storyTab(page).click();
  await expect(autosave(page)).toContainText(/Last autosaved at \d\d:\d\d\. Only in this tab\./);
  await rename(page, "Ash");
  await page.reload();
  await expectTitle(page, "Ash");
  await expect(news(page)).toHaveCount(0);
  await storyTab(page).click();
  await expect(autosave(page)).toContainText(/Last autosaved at \d\d:\d\d\. Only in this tab\./);
});

test("with autosave off, the browser asks before it closes the page", async ({ page }) => {
  await openBlank(page);
  await choosePlace(page, "Off");
  await expect(autosave(page)).toContainText("Autosave is off. Nothing is kept.");
  await rename(page, "Cinder");
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
});

test("copies are deleted on the second click, with the keyboard", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await news(page).getByRole("button", { name: "Got it" }).click();
  await storyTab(page).click();
  await expect(autosave(page)).toContainText("nothing is sent anywhere");
  await expectAccessible(page);
  await tabTo(page, autosave(page).getByRole("radio", { name: "Save in this browser" }));
  await tabTo(page, button(page, "Delete autosaved copies"));
  await page.keyboard.press("Enter");
  await button(page, "Click again to delete").press("Enter");
  await expect(autosave(page)).toContainText("Deleted.");
  await expect(autosave(page)).toContainText("Not autosaved yet.");
  await expectTitle(page, "Cinder");
  await page.reload();
  await expectTitle(page, "");
});

test("the tab of Story says what waits, and nothing once all is kept", async ({ page }) => {
  await page.clock.install();
  await openBlank(page);
  const mark = storyTab(page).locator("[data-mark]");
  const before = await storyTab(page).boundingBox();
  await expectAutosaved(page);
  await page.getByRole("tab", { name: "Tags" }).click();
  await button(page, "+ New tag").click();
  await page.keyboard.type("Mara");
  await page.keyboard.press("Enter");
  await expect(storyTab(page)).toHaveAccessibleDescription("Changes are waiting to be autosaved.");
  await expect(mark).toHaveAttribute("data-mark", "waiting");
  expect(await storyTab(page).boundingBox()).toEqual(before);
  await page.clock.runFor(2000);
  await expectAutosaved(page);
  await expect(mark).toHaveCount(0);

  await choosePlace(page, "Off");
  await page.getByRole("tab", { name: "Tags" }).click();
  await expect(storyTab(page)).toHaveAccessibleDescription("Autosave is off.");
  await expect(mark).toHaveAttribute("data-mark", "warning");
  await expectAccessible(page);
  await choosePlace(page, "Save in this browser");
  await expectAutosaved(page);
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
  await expect(page.getByRole("alert")).toContainText("Autosave is unavailable.");
  await expect(storyTab(page)).toHaveAccessibleDescription("Autosave is unavailable.");
  await expect(page).toHaveTitle(/^Cinder — /);
  await expectAccessible(page);
});

test("a failure is said in any view, until a copy can be kept again", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await news(page).getByRole("button", { name: "Got it" }).click();
  await expectAutosaved(page);
  await page.evaluate(() => {
    const open: unknown = Reflect.get(IDBFactory.prototype, "open");
    IDBFactory.prototype.open = () => {
      throw new DOMException("No", "QuotaExceededError");
    };
    Object.assign(globalThis, {
      makeRoom: () => Object.assign(IDBFactory.prototype, { open }),
    });
  });
  await page.getByRole("tab", { name: "Tags" }).click();
  await button(page, "+ New tag").click();
  await page.keyboard.type("Mara");
  await page.keyboard.press("Enter");
  const trouble = page.getByRole("region", { name: "Autosave problem" });
  await expect(trouble.getByRole("alert")).toContainText("Save the story to a file");
  await expect(storyTab(page)).toHaveAccessibleDescription("Autosave is unavailable.");
  await expectAccessible(page);

  await trouble.getByRole("button", { name: "Try again" }).press("Enter");
  await expectSaid(page, "It still can’t be kept.");
  await expect(trouble.getByRole("button", { name: "Try again" })).toBeFocused();
  await page.evaluate("makeRoom()");
  await page.keyboard.press("Enter");
  await expect(trouble).toHaveCount(0);
  await expectSaid(page, "Autosave works again.");
  await expect(page.getByRole("tab", { name: "Tags" })).toBeFocused();
  await expectAutosaved(page);
  await page.reload();
  await expect(page.locator("button[data-tag]", { hasText: "Mara" }).first()).toBeVisible();
});

test("a damaged copy is named and stays, and a blank story opens", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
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
  await expectAutosaved(page);
  expect(await change(null)).toContain("alert(1)");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("the choice is made by touch, and fits", async ({ page }) => {
    await openBlank(page);
    await storyTab(page).tap();
    await autosave(page).getByRole("radio", { name: "This tab only" }).tap();
    await expect(autosave(page)).toContainText("Not autosaved yet. Only in this tab.");
    const box = await autosave(page).boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true);
  });
});
