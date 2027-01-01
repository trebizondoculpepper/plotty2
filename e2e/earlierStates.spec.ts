import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { tabTo } from "./byName.ts";
import { closeAutosaveNews, openBlank } from "./open.ts";
import { rename } from "./storyTitle.ts";

const problem = (page: Page) => page.getByRole("region", { name: "Autosave problem" });

/** The titles of the earlier states that the browser has. */
const states = (page: Page) =>
  page.evaluate(async () => {
    const found = await indexedDB.databases();
    if (!found.some(({ name }) => name === "plotty-snapshots")) return [];
    return new Promise<readonly string[]>((resolve) => {
      const request = indexedDB.open("plotty-snapshots");
      request.addEventListener("success", () => {
        const rows = request.result.transaction("snapshots").objectStore("snapshots").getAll();
        rows.addEventListener("success", () => {
          request.result.close();
          resolve(rows.result.flatMap(({ title }) => (title === undefined ? [] : [String(title)])));
        });
      });
    });
  });

/** Changes the title so many times. Between each of them and the next a minute and a half go by. */
async function write(page: Page, hour: number, words: string, times: number) {
  for (let i = 0; i < times; i++) {
    const at = new Date(Date.UTC(2027, 0, 31, hour, 0, i * 90));
    // oxlint-disable-next-line no-await-in-loop -- one change after another
    await page.clock.setFixedTime(at);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await rename(page, `${words} ${i}`);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await expect(page.getByRole("tab", { name: "Setup", exact: true })).toHaveAccessibleDescription(
      /^$|^No earlier state/,
    );
  }
}

test("while the author writes, earlier states are kept without a word", async ({ page }) => {
  await openBlank(page);
  await write(page, 9, "Ash", 4);
  expect(await states(page)).toEqual([]);
  await write(page, 10, "Snow", 5);
  await expect.poll(() => states(page)).toEqual(["Snow 1"]);
  await expect(problem(page)).toHaveCount(0);
});

test("without room for one the story is kept, and it is said until there is room", async ({
  page,
}) => {
  await openBlank(page);
  await write(page, 9, "Ash", 2);
  await closeAutosaveNews(page);
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    Object.assign(window, { makeRoom: () => (IDBObjectStore.prototype.put = put) });
    IDBObjectStore.prototype.put = function (value: unknown) {
      if (this.name === "snapshots") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, value);
    };
  });
  await write(page, 10, "Snow", 5);
  await expect(problem(page).getByRole("alert")).toHaveText(
    "No earlier state could be kept. While you write, Plotty keeps how your story was every few minutes. This browser is full, or refuses to keep that. Your story itself is kept as it is now.",
  );
  const setup = page.getByRole("tab", { name: "Setup" });
  await expect(setup).toHaveAccessibleDescription("No earlier state could be kept.");
  await expect(problem(page).getByRole("button", { name: "Download story" })).toBeVisible();
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 1000 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 800 });

  const again = problem(page).getByRole("button", { name: "Try again" });
  await tabTo(page, again);
  await page.keyboard.press("Enter");
  await expect(problem(page)).toContainText("It still can’t be kept.");
  await page.evaluate("makeRoom()");
  await tabTo(page, again);
  await page.keyboard.press("Enter");
  await expect(problem(page)).toHaveCount(0);
  expect(await states(page)).toEqual(["Snow 4"]);
  await expect(page.getByRole("tab", { selected: true }).first()).toBeFocused();
});
