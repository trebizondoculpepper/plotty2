import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { tabTo } from "./byName.ts";
import { closeAutosaveNews, openBlank } from "./open.ts";
import { expectTitle, rename } from "./storyTitle.ts";

/**
 * Leaves the copies as an older version of Plotty does, one for each title, the first the newest.
 * "Broken" can't be read. Without titles it only gives what is there.
 */
const older = (page: Page, titles: readonly string[] = []) =>
  page.evaluate(async (names) => {
    const done = <Result>(request: IDBRequest<Result>) =>
      new Promise<Result>((resolve, reject) => {
        request.addEventListener("success", () => resolve(request.result));
        request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
      });
    const storeOf = async (name: string) =>
      (await done(indexedDB.open(name))).transaction("copies", "readwrite").objectStore("copies");
    if (names.length > 0) {
      const now = await storeOf("plotty-library");
      const copies: unknown[] = await done(now.getAll());
      const text = String(Reflect.get(Object(copies[0]), "file"));
      const savedAt = Number(Reflect.get(Object(copies[0]), "savedAt"));
      await done(now.clear());
      const before = await storeOf("plotty");
      for (const [i, title] of names.entries()) {
        const file =
          title === "Broken" ? "alert(1)" : text.replace('"Cinder"', JSON.stringify(title));
        const mark = `older-${i}`;
        const changes = { id: `s${i}`, title, mark, file, savedAt: savedAt - i };
        await done(before.put(Object.assign({}, copies[0], changes)));
      }
      sessionStorage.clear();
    }
    return JSON.stringify(await done((await storeOf("plotty")).getAll()));
  }, titles);

const notice = (page: Page) => page.getByRole("region", { name: "Autosaved copies" });

async function openNewStory(page: Page) {
  await page.getByRole("button", { name: "Menu", exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "New story", exact: true }).press("Enter");
  return page.getByRole("region", { name: "My Stories in this browser" });
}

test("the stories of an older version are all there, and a ninth takes nobody’s place", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await closeAutosaveNews(page);
  const titles = ["Ash", "Fog", "Fog", "", "Broken", "Fog (2)", " ", "Snow"];
  const before = await older(page, titles);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.reload();

  // Only what couldn't come along is said.
  await expect(notice(page).getByRole("alert")).toHaveText(
    /^The copy of “Broken” in this browser can’t be opened\..*The copy itself is unchanged\. “New story” in the menu lists it\.$/,
  );
  await expect(notice(page).locator(":focus")).toHaveCount(0);
  // On the wheel, the buttons that float over it would lie over others at this place of the page.
  await page.getByRole("tab", { name: "Tags", exact: true }).press("Enter");
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await tabTo(page, notice(page).getByRole("button", { name: "OK" }));
  await page.keyboard.press("Enter");
  await expect(notice(page)).toHaveCount(0);

  // The last one of the list is reached with the keys.
  let list = await openNewStory(page);
  const names = ["Fog", "Fog (3)", "Untitled", "Broken", "Fog (2)", "Untitled (2)", "Snow"];
  await expect(list.locator("li strong")).toHaveText(names);
  await expectAccessible(page);
  const snow = list.getByRole("button", { name: /^Open Snow, / });
  await tabTo(page, snow);
  await expect(snow).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expectTitle(page, "Snow");

  await openNewStory(page);
  await page.getByRole("textbox", { name: "Name of the story" }).fill("Ninth");
  await page.keyboard.press("Enter");
  await expectAutosaved(page);
  await page.reload();
  await expect(notice(page)).toHaveCount(0);
  list = await openNewStory(page);
  await expect(list.locator("li strong")).toHaveText(["Ash", ...names]);
  expect(await older(page)).toBe(before);
});

test("a story that the browser has no room for opens from where it was", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  const before = await older(page, ["Ash", "Fog"]);
  await page.addInitScript(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await page.reload();
  await expectTitle(page, "Ash");
  await expect(notice(page).getByRole("alert")).toContainText(
    "“Fog” is still where older versions of Plotty kept it. This browser refuses to keep it beside your other stories, for example because it is full. Plotty tries again each time it opens.",
  );
  await expectAccessible(page);
  const list = await openNewStory(page);
  await expect(list.locator("li strong")).toHaveText(["Fog"]);
  expect(await older(page)).toBe(before);
});
