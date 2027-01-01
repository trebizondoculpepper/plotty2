import { expectTitle, rename } from "./storyTitle.ts";
import { expect, test, type Page } from "@playwright/test";
import { button, expectSaid, tabTo } from "./byName.ts";
import { chooseInMenu, expectCan, openBlank } from "./open.ts";
import { autosave, autosaveChoice, choosePlace, expectAutosaved, storyTab } from "./autosaved.ts";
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
  await expectCan(page, "Undo", true);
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

test("the notice comes once, and says where to turn autosave off", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openBlank(page);
  await expect(news(page)).toHaveCount(0);
  await rename(page, "Cinder");
  await expect(news(page).getByRole("paragraph")).toHaveText(
    "Autosave is on. A copy of your work is saved in this browser on this device. You can turn autosave off in System settings.",
  );
  await expect(news(page).getByRole("button")).toHaveText(["System settings", "Got it"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // On the wheel, in so low a window, the tools at the bottom can lie over its gear.
  await storyTab(page).click();
  await expectAccessible(page);

  // Looking at the choice answers nothing, and leads back.
  const settings = news(page).getByRole("button", { name: "System settings" });
  await tabTo(page, settings);
  await page.keyboard.press("Enter");
  await expect(autosaveChoice(page).getByRole("radio", { name: "In this browser" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();

  // Another story tells it too, until somebody has read it.
  await chooseInMenu(page, "New story");
  await button(page, "Create story").click();
  await expectTitle(page, "");
  await expect(news(page)).toHaveCount(0);
  await rename(page, "Ash");
  await tabTo(page, news(page).getByRole("button", { name: "Got it" }));
  await page.keyboard.press("Enter");
  await expect(news(page)).toHaveCount(0);
  await expect(page.getByRole("tab", { selected: true })).toBeFocused();

  await rename(page, "Ash and rain");
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Ash and rain");
  await expect(news(page)).toHaveCount(0);
});

test("autosave turned off from the notice takes the notice with it", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await news(page).getByRole("button", { name: "System settings" }).click();
  await autosaveChoice(page).getByRole("radio", { name: "Off" }).check();
  await page.keyboard.press("Escape");
  await expect(news(page)).toHaveCount(0);
  // What opened the settings is gone.
  await expect(page.getByRole("tab", { selected: true })).toBeFocused();
  await rename(page, "Ash");
  await storyTab(page).click();
  await expect(autosave(page)).toContainText("Autosave is off. Nothing is kept by itself.");
  await expect(news(page)).toHaveCount(0);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("the notice works by tapping", async ({ page }) => {
    await openBlank(page);
    await rename(page, "Cinder");
    await news(page).getByRole("button", { name: "System settings" }).tap();
    await page
      .getByRole("dialog", { name: "System settings" })
      .getByRole("button", { name: "Close", exact: true })
      .tap();
    await news(page).getByRole("button", { name: "Got it" }).tap();
    await expect(news(page)).toHaveCount(0);
  });
});

test("with autosave off, the browser asks before it closes the page", async ({ page }) => {
  await openBlank(page);
  await choosePlace(page, "Off");
  await expect(autosave(page)).toContainText("Autosave is off. Nothing is kept by itself.");
  await rename(page, "Cinder");
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
});

test("the choice is for every story, and is there after a refresh", async ({ page }) => {
  await openBlank(page);
  await expect(page.getByRole("tabpanel").getByRole("radio", { name: "Off" })).toHaveCount(0);
  await choosePlace(page, "This tab only");
  // Nothing of it is a change to the story.
  await expectCan(page, "Undo", false);
  await rename(page, "Cinder");
  await chooseInMenu(page, "New story");
  await button(page, "Create story").click();
  await expectTitle(page, "");
  await storyTab(page).click();
  await expect(autosave(page)).toContainText("Only in this tab.");
  await page.reload();
  // The search opens it too.
  await page.getByRole("combobox", { name: "Search" }).fill("autosave");
  await page
    .getByRole("option", { name: /^Autosave/ })
    .first()
    .click();
  await expect(autosaveChoice(page).getByRole("radio", { name: "This tab only" })).toBeFocused();
  await expect(autosaveChoice(page).getByRole("radio", { name: "This tab only" })).toBeChecked();
});

test("copies are deleted on the second click, with the keyboard", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await news(page).getByRole("button", { name: "Got it" }).click();
  await storyTab(page).click();
  await tabTo(page, button(page, "Autosave settings…"));
  await page.keyboard.press("Enter");
  const place = autosaveChoice(page).getByRole("radio", { name: "Save in this browser" });
  await expect(place).toBeFocused();
  await expect(autosaveChoice(page)).toContainText("Your story is never in it.");
  await expectAccessible(page);
  await tabTo(page, button(page, "Delete autosaved copies"));
  await page.keyboard.press("Enter");
  await button(page, "Click again to delete").press("Enter");
  await expect(autosaveChoice(page)).toContainText("Deleted.");
  await page.keyboard.press("Escape");
  await expect(button(page, "Autosave settings…")).toBeFocused();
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
  await page.goto("./");
  // It can't know that the author has had the welcome.
  await expect(page.getByRole("dialog", { name: "Welcome to Plotty" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "New story" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await rename(page, "Cinder");
  await expect(page.getByRole("alert")).toContainText("Autosave is unavailable.");
  await expect(storyTab(page)).toHaveAccessibleDescription("Autosave is unavailable.");
  await expect(page).toHaveTitle("Plotty: Cinder");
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
  await expect(trouble.getByRole("alert")).toContainText("Download the story");
  await expect(storyTab(page)).toHaveAccessibleDescription("Autosave is unavailable.");
  await expectAccessible(page);

  // One line stays, in every view and through more changes, and says nothing again.
  await trouble.getByRole("button", { name: "Hide details" }).press("Enter");
  const details = trouble.getByRole("button", { name: "Show details" });
  await expect(details).toBeFocused();
  await expect(details).toHaveAttribute("aria-expanded", "false");
  await expect(trouble).toContainText("Autosave is unavailable.");
  await expect(trouble).not.toContainText("Download the story");
  await button(page, "+ New tag").click();
  await page.keyboard.type("Ash");
  await page.keyboard.press("Enter");
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(details).toBeVisible();
  await expect(trouble.getByRole("alert")).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 1000 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("tab", { name: "Tags" }).click();
  await details.click();
  await expect(trouble).toContainText("Download the story");
  await expect(trouble.getByRole("alert")).toHaveCount(0);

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
  await expect(page.locator("button[data-tag]", { hasText: "Ash" }).first()).toBeVisible();
});

test("a failure isn’t over before there is a copy, wherever copies are kept", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await page.evaluate(() => {
    const refuse = () => {
      throw new DOMException("No", "QuotaExceededError");
    };
    const setItem: unknown = Reflect.get(Storage.prototype, "setItem");
    IDBFactory.prototype.open = refuse;
    Storage.prototype.setItem = refuse;
    Object.assign(globalThis, { makeRoom: () => Object.assign(Storage.prototype, { setItem }) });
  });
  await rename(page, "Cinders");
  const trouble = page.getByRole("region", { name: "Autosave problem" });
  await trouble.getByRole("button", { name: "Hide details" }).click();
  await choosePlace(page, "This tab only");
  await expect(trouble).toBeVisible();
  await expect(page.getByText("Autosave works again.")).toHaveCount(0);

  // Handing over a file keeps a copy too, and the warning goes with the button that had the focus.
  await page.evaluate("makeRoom()");
  await trouble.getByRole("button", { name: "Download story" }).press("Enter");
  await expectSaid(page, "Autosave works again.");
  await expect(trouble).toHaveCount(0);
  await expect(page.getByRole("tab", { selected: true }).first()).toBeFocused();
});

/** Gives the files in the browser, and puts another text in the first one. */
const change = (page: Page, file: string | null) =>
  page.evaluate(async (text) => {
    const done = <Result>(request: IDBRequest<Result>) =>
      new Promise<Result>((resolve, reject) => {
        request.addEventListener("success", () => resolve(request.result));
        request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
      });
    const database = await done(indexedDB.open("plotty-library"));
    const store = database.transaction("copies", "readwrite").objectStore("copies");
    const copies: unknown[] = await done(store.getAll());
    if (text !== null) await done(store.put(Object.assign({}, copies[0], { file: text })));
    database.close();
    return JSON.stringify(copies);
  }, file);
test("a damaged copy is named and stays, and a blank story opens", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await change(page, "alert(1)");
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("The copy of “Cinder”");
  await expectTitle(page, "");
  await expectAccessible(page);
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await rename(page, "New");
  await expectAutosaved(page);
  expect(await change(page, null)).toContain("alert(1)");
});

test("a copy that opens only in part says what is there and what isn’t, and stays", async ({
  page,
}) => {
  // Made up: one tag has a type that there isn't, and a scene has a tag that isn't defined.
  const file = `
const chapter_a: Chapter = { title: "Home" };
const tag_mara: Tag = {
  name: "Mara",
  type: "hero",
};
const scene_a: Scene = {
  chapter: chapter_a,
  title: "Ash",
  tags: [{ tag: tag_gone, intensity: 1 }],
};
export const story: Story = {
  format: 1,
  title: "Cinder",
  chapters: [chapter_a],
  tags: [tag_mara],
  scenes: [scene_a],
};`;
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await change(page, file);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.reload();
  const notice = page.getByRole("region", { name: "Autosaved copies" });
  await expect(notice.getByRole("alert")).toHaveText(
    "“Cinder” was recovered, but not all of it. It opened with 1 chapter, 1 scene and 1 tag. 2 things were left out or replaced, as the details say. The copy itself is unchanged. “Open story” in the menu lists it.",
  );
  // On the wheel, the buttons that float over it would lie over others at this place of the page.
  await page.getByRole("tab", { name: "Tags", exact: true }).click();
  await expect(notice.getByRole("listitem")).toHaveCount(0);
  await notice.getByRole("button", { name: "Show details" }).press("Enter");
  await expect(notice.getByRole("button", { name: "Hide details" })).toBeFocused();
  await expect(notice.getByRole("listitem")).toHaveText([
    "Tag “Mara”, line 5: “type” isn't what it should be. It is Unknown.",
    "Scene “Ash”, line 10: tag_gone isn't defined. The link was left out.",
  ]);
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await notice.getByRole("button", { name: "Continue with recovered story" }).press("Enter");
  await expect(notice).toHaveCount(0);
  await expect(page.getByRole("tab", { selected: true })).toBeFocused();

  // It comes back whole after that, with what is changed in it. The first copy is as it was.
  await rename(page, "Cinder 2");
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Cinder 2");
  await expect(notice).toHaveCount(0);
  expect(await change(page, null)).toContain('type: \\"hero\\"');
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("the choice is made by touch, and fits", async ({ page }) => {
    await openBlank(page);
    await storyTab(page).tap();
    await button(page, "Autosave settings…").tap();
    const settings = autosaveChoice(page);
    await settings.getByRole("radio", { name: "This tab only" }).tap();
    const box = await settings.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true);
    await button(page, "Close").tap();
    await expect(autosave(page)).toContainText("Not autosaved yet. Only in this tab.");
  });
});
