import { readFile } from "node:fs/promises";
import { message, tabTo } from "./byName.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { autosaveChoice, choosePlace, expectAutosaved } from "./autosaved.ts";
import { chooseInMenu, closeAutosaveNews, loadFile, openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { expectTitle, rename } from "./storyTitle.ts";

const log = (page: Page) => page.getByRole("dialog", { name: "History" });
const rows = (page: Page) => log(page).getByRole("listitem");
const TIME = String.raw`\d+ \w+ \d{4}, \d\d:\d\d:\d\d`;

/** From now on the browser refuses every copy, as if it were full. Reloading ends that. */
const fill = (page: Page) =>
  page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = function (value: unknown) {
      if (this.name === "copies") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, value);
    };
  });

/** Saves as they were on the first of May, one each minute. */
const addSaves = (page: Page, many: number, to: "browser" | "file" = "browser") =>
  page.evaluate(
    async ({ many: length, to: destination }) => {
      const story = sessionStorage.getItem("plotty.tab");
      const database = await new Promise<IDBDatabase>((resolve) => {
        const request = indexedDB.open("plotty-saves", 1);
        request.addEventListener("success", () => resolve(request.result));
      });
      const transaction = database.transaction("saves", "readwrite");
      for (let i = 0; i < length; i++) {
        const at = Date.UTC(2026, 4, 1, 9, i);
        transaction
          .objectStore("saves")
          .put({ id: `old-${i}`, story, at, to: destination, outcome: "saved" });
      }
      await new Promise((resolve) => transaction.addEventListener("complete", resolve));
      database.close();
    },
    { many, to },
  );

/** Requests to a service, as they would be written down. No service is asked for anything. */
const addRequests = (page: Page) =>
  page.evaluate(async () => {
    const story = sessionStorage.getItem("plotty.tab");
    const database = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("plotty-saves", 1);
      request.addEventListener("success", () => resolve(request.result));
    });
    const transaction = database.transaction("saves", "readwrite");
    const asked = { operation: "picture", model: "openai/gpt-image-1", count: 1, width: 1024 };
    const unknown = { request: null, tokens: null, cost: null, reason: null };
    const results = [
      { attempt: 1, outcome: "failed", reason: "offline", took: 30 },
      { attempt: 2, outcome: "failed", reason: "refused", took: 1200 },
      { attempt: 3, outcome: "succeeded", took: 12_400, tokens: 1290, cost: 0.0375 },
      { attempt: 1, outcome: "cancelled", took: 2000, model: null, count: 2, width: null },
      // Something that Plotty never writes isn't shown.
      { attempt: 9, outcome: "succeeded", took: 1, model: "a text of the author" },
    ];
    for (const [i, result] of results.entries())
      transaction.objectStore("saves").put({
        ...{ id: `asked-${i}`, story, at: Date.now() + 60_000 + i, height: 768 },
        ...{ ...asked, ...unknown, ...result },
        ...(result.outcome === "succeeded" && { request: `gen-1767229392-${"aB3".repeat(20)}` }),
      });
    await new Promise((resolve) => transaction.addEventListener("complete", resolve));
    database.close();
  });

test("requests for pictures say what came of each try, what it cost, and what isn’t known", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await closeAutosaveNews(page);
  await addRequests(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await chooseInMenu(page, "History");
  const about = (text: string) => rows(page).filter({ hasText: text });
  await expect(rows(page).filter({ hasText: "Request for a picture" })).toHaveCount(4);
  await expect(about("Succeeded.")).toContainText(
    "Attempt 3. Model: openai/gpt-image-1. Asked for: 1 picture, 1024 by 768 pixels. Time: 12.4 seconds. Usage: 1,290 tokens. Cost: $0.0375. Request ID: gen-1767229392-aB3",
  );
  await expect(about("There was no connection.")).toContainText(
    "Attempt 1. Model: openai/gpt-image-1. Asked for: 1 picture, 1024 by 768 pixels. Time: 0 seconds. Usage: unknown. Cost: unknown. Request ID: unavailable.",
  );
  await expect(about("Failed. The service refused it.")).toContainText("Attempt 2.");
  await expect(about("Cancelled. It can still have cost something.")).toContainText(
    "Model: unavailable. Asked for: 2 pictures, size unknown.",
  );
  // The long number of the request breaks, and nothing has to be scrolled sideways.
  expect(
    await log(page).evaluate((window) =>
      [...window.querySelectorAll("li, p")].every((each) => each.scrollWidth <= each.clientWidth),
    ),
  ).toBe(true);
  await expectAccessible(page);
  await page.keyboard.press("Escape");

  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const file = await readFile(await (await download).path(), "utf8");
  expect(file).toContain("Cinder");
  expect(file).not.toMatch(/gpt-image|gen-1767/);
});

test("the last autosave that worked is told apart from a later one that failed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openBlank(page);
  await rename(page, "Cinder");
  await closeAutosaveNews(page);
  await expectAutosaved(page);
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  await download;
  await expectAutosaved(page);
  await fill(page);
  await rename(page, "Ash");
  await expect(page.getByRole("alert")).toContainText("Autosave is unavailable");

  await page.getByRole("button", { name: "Menu", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("his");
  await page.keyboard.press("Enter");
  const first = log(page).getByRole("paragraph").first();
  await expect(first).toHaveText(
    new RegExp(
      `^The last autosave that worked was at ${TIME}\\. 1 later one failed, the last at ${TIME}\\.$`,
    ),
  );
  await expect(first).toBeFocused();
  await expect(rows(page).filter({ hasText: "The title of the story changed." })).toHaveCount(1);
  await expect(rows(page).first()).toHaveText(
    // It tries again by itself, and then says how often.
    new RegExp(
      `^${TIME}Autosave, in this browser: Not saved. The browser had no room left.( \\d+ times since ${TIME}.)?Technical details$`,
    ),
  );
  await expect(rows(page).filter({ hasText: "Download story" })).toHaveText(
    new RegExp(`^${TIME}Download story: Handed to the browser to download.$`),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(log(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
});

test("an error that was closed is still there, with its details", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openBlank(page);
  await rename(page, "Cinder");
  await closeAutosaveNews(page);
  await expectAutosaved(page);
  await fill(page);
  for (const name of ["Ash", "Snow"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await rename(page, name);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(page.getByRole("region", { name: "Autosave problem" })).toBeVisible();
    // oxlint-disable-next-line no-await-in-loop -- until it was tried
    await page.waitForTimeout(1200);
  }
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from("Cinder is no story");
  await (await chooser).setFiles({ name: "cinder.txt", mimeType: "text/plain", buffer });
  await message(page, "The file wasn’t opened").getByRole("button", { name: "OK" }).press("Enter");
  await expect(message(page, "The file wasn’t opened")).toHaveCount(0);

  await chooseInMenu(page, "History");
  const failed = rows(page).filter({ hasText: "Not saved. The browser had no room left." });
  await expect(failed).toHaveCount(1);
  await expect(failed).toContainText(new RegExp(`left\\. 2 times since ${TIME}\\.`));
  await expect(log(page).getByRole("paragraph").first()).toContainText("2 later ones failed");
  await expect(failed.getByRole("button", { name: /^Technical details: Autosave/ })).toBeVisible();

  const row = rows(page).filter({ hasText: "A story couldn’t be opened from a file." });
  const details = row.getByRole("button", { name: /^Technical details: A story couldn’t.*:\d\d$/ });
  await tabTo(page, details);
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("aria-expanded", "true");
  const text = row.getByRole("textbox", { name: /^Text of the technical details/ });
  await expect(text).toHaveValue(/^Code: not-a-story\nOperation: open a file\n/);
  await expect(text).not.toHaveValue(/cinder|ash|snow/i);
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // It is no step of Undo.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(
    page.getByRole("menuitem", { name: "Undo", exact: true }),
  ).toHaveAccessibleDescription(/title/);
});

test("edits, Undo and loading are listed with titles, and each story has its own", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const words = rows(page).filter({ hasNotText: "Autosave" }).locator("span");
  const story = example();
  const text = "<p>Nobody may read this.</p>";
  await openScenes(page, { ...story, scenes: story.scenes.map((each) => ({ ...each, text })) });
  const card = page.locator("[data-scene]").filter({ hasText: "Ash" });
  await card.click();
  await card.press("Enter");
  await page.getByRole("button", { name: "Delete this scene" }).press("Enter");
  await page.getByRole("button", { name: "Delete scene?" }).press("Enter");
  await expect(card).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(card).toHaveCount(1);
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from("no story");
  await (await chooser).setFiles({ name: "private-name.story.ts", mimeType: "text/plain", buffer });
  await message(page, "The file wasn’t opened").getByText("OK").click();
  await chooseInMenu(page, "History");
  await expect(words).toHaveText([
    "A story couldn’t be opened from a file.",
    "Undone. “Ash” is back.",
    "The scene “Ash” was deleted. Undone.",
  ]);
  await expect(log(page)).not.toContainText(/nobody|private-name|no story/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expectAccessible(page);
  await page.keyboard.press("Escape");

  await loadFile(page, { ...example(), title: "Ball" }, "Ball");
  await chooseInMenu(page, "History");
  await expect(words).toHaveText(["“Ball” was opened from a file."]);
});

test("a long list comes in parts, and is there after a refresh", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await addSaves(page, 120);
  await page.reload();
  await expectTitle(page, "Cinder");
  await chooseInMenu(page, "History");
  await expect(log(page).getByRole("heading", { level: 3 })).toHaveText(
    "The newest 50 of 122 entries",
  );
  await expect(rows(page)).toHaveCount(50);
  const older = log(page).getByRole("button", { name: "Show older" });
  await older.focus();
  await page.keyboard.press("Enter");
  await expect(rows(page)).toHaveCount(100);
  await expect(rows(page).nth(50)).toBeFocused();
  await older.click();
  await expect(rows(page)).toHaveCount(122);
  await expect(rows(page).nth(100)).toBeFocused();
  await expect(older).toHaveCount(0);
  await expect(log(page).getByRole("heading", { level: 3 })).toHaveText("122 entries");
});

test("a file from before “Download story” had its name keeps the one that it had", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await addSaves(page, 1, "file");
  await page.reload();
  await expectTitle(page, "Cinder");
  await chooseInMenu(page, "History");
  await expect(rows(page).last()).toContainText(
    "Save story, to a file: Handed to the browser to download.",
  );
  // It is no autosave.
  await expect(log(page).getByRole("paragraph").first()).not.toContainText("1 May 2026");
});

test("the search leads to it, and deleting the copies empties it", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await choosePlace(page, "Off");
  await chooseInMenu(page, "System settings");
  await page.getByRole("button", { name: "Delete autosaved copies" }).click();
  await page.getByRole("button", { name: "Click again to delete" }).click();
  await expect(autosaveChoice(page)).toContainText("Deleted.");
  await page.keyboard.press("Escape");
  await page.getByRole("combobox").first().fill("History");
  await page
    .getByRole("option", { name: /^History/ })
    .first()
    .click();
  await expect(log(page).getByRole("paragraph")).toHaveText([
    "No autosave of this story has worked yet.",
    "Autosave is off, so what is added to this list now is gone when the page closes. It has titles and names as they were at the time, and none of your texts or notes.",
  ]);
  await expect(rows(page)).toHaveCount(0);
  await expectAccessible(page);
});

test("a long word in a title breaks, so that the window doesn’t scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const story = example();
  const title = "Ash".repeat(30);
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((each) => (each.title === "Ash" ? { ...each, title } : each)),
  });
  const card = page.locator("[data-scene]").filter({ hasText: title });
  await card.click();
  await card.press("Enter");
  await page.getByRole("button", { name: "Delete this scene" }).press("Enter");
  await page.getByRole("button", { name: "Delete scene?" }).press("Enter");
  await expect(card).toHaveCount(0);
  await chooseInMenu(page, "History");
  await expect(rows(page).filter({ hasText: title })).toHaveCount(1);
  const extra = await log(page).evaluate((each) => each.scrollWidth - each.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
});

test("it can be read in every skin", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await chooseInMenu(page, "History");
      await expect(rows(page)).toHaveCount(2);
      await expectAccessible(page);
      await page.keyboard.press("Escape");
    });
  }
});

test("the menu says what Undo and Redo change next, and the list marks what is undone", async ({
  page,
}) => {
  const words = rows(page).filter({ hasNotText: "Autosave" }).locator("span");
  const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
  const step = page.getByRole("button", { name: "Menu", exact: true });
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await page.getByRole("tab", { name: "Ideas" }).click();
  await page.getByRole("textbox", { name: "New idea" }).fill("A pumpkin");
  await page.keyboard.press("Enter");
  await expectAutosaved(page);
  // A save is no step.
  await step.press("Enter");
  await expect(item("Undo")).toHaveAccessibleDescription("Takes back: An idea was added.");
  await expect(item("Redo")).toHaveAccessibleDescription("");
  await item("Undo").hover();
  await expect(page.locator('[data-next="Takes back: An idea was added."]')).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Enter");

  await step.press("Enter");
  await expect(item("Undo")).toHaveAccessibleDescription(
    "Takes back: The title of the story changed.",
  );
  await expect(item("Redo")).toHaveAccessibleDescription("Does again: An idea was added.");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "History");
  await expect(words).toHaveText([
    "Undone. An idea is gone.",
    "An idea was added. Undone.",
    "The title of the story changed.",
  ]);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Redo");
  await chooseInMenu(page, "History");
  await expect(words.last()).toHaveText("The title of the story changed.");
  await expect(words.filter({ hasText: "An idea was added." })).toHaveText("An idea was added.");
  await page.keyboard.press("Escape");

  // It has room beside the menu in a narrow window too.
  await page.setViewportSize({ width: 320, height: 640 });
  await step.press("Enter");
  await item("Undo").hover();
  const next = page.locator('[data-next="Takes back: An idea was added."]');
  await expect(next).toBeVisible();
  const box = await next.boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  await expectAccessible(page);
});
