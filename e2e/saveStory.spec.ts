import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { choosePlace, expectAutosaved } from "./autosaved.ts";
import { button, expectSaid, message, tabTo } from "./byName.ts";
import { chooseInMenu, expectCan, knowsAutosave, openBlank } from "./open.ts";
import { rename, expectTitle } from "./storyTitle.ts";

const naming = (page: Page) => page.getByRole("dialog", { name: "Name your story" });
const nameField = (page: Page) => naming(page).getByRole("textbox", { name: "Name of the story" });
const state = (page: Page) => page.getByRole("region", { name: "My Stories", exact: true });
const setup = (page: Page) => page.getByRole("tab", { name: "Setup", exact: true });

/** The titles of all versions that the author saved, the oldest first. */
function versions(page: Page): Promise<readonly string[]> {
  return page.evaluate(async () => {
    const all = await indexedDB.databases();
    if (!all.some(({ name }) => name === "plotty-versions")) return [];
    return new Promise<string[]>((resolve, reject) => {
      const opening = indexedDB.open("plotty-versions");
      opening.addEventListener("error", () => reject(new Error("It doesn't open")));
      opening.addEventListener("success", () => {
        const asking = opening.result.transaction("versions").objectStore("versions").getAll();
        asking.addEventListener("success", () => {
          opening.result.close();
          resolve(asking.result.map(({ title }: { title: string }) => title));
        });
      });
    });
  });
}

/** The browser has no room for a version until it is let go. */
async function fill(page: Page) {
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { add } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.add = function refuse(...given) {
      if (this.name === "versions") throw new DOMException("Full", "QuotaExceededError");
      return add.apply(this, given);
    };
    window.addEventListener("test-room", () => (IDBObjectStore.prototype.add = add));
  });
}

test("the keys save the story while the author writes, and each version stays", async ({
  page,
}) => {
  await knowsAutosave(page);
  await openBlank(page);
  await rename(page, "Cinder");
  await setup(page).click();
  await expect(state(page)).toContainText("● You haven’t saved this story yet.");
  const synopsis = page.getByRole("textbox", { name: "Synopsis" });
  await synopsis.click();
  await page.keyboard.type("A shoe is lost.");
  await page.keyboard.press("ControlOrMeta+s");
  await expectSaid(page, "Saved “Cinder” in My Stories on this browser.");
  await expect(synopsis).toBeFocused();
  await expect(state(page)).toContainText(/✓ Saved at \d\d:\d\d\. No changes since\./);
  await expectAccessible(page);

  await page.keyboard.press("ControlOrMeta+s");
  await expectSaid(page, "“Cinder” is saved already.");
  expect(await versions(page)).toEqual(["Cinder"]);

  await rename(page, "Ash");
  await expect(state(page)).toContainText("The story has changed since.");
  await expectAutosaved(page);
  expect(await versions(page)).toEqual(["Cinder"]);
  await chooseInMenu(page, "Save story");
  await expectSaid(page, "Saved “Ash”. What you saved before is kept too.");
  await expect(button(page, "Menu")).toBeFocused();
  expect(await versions(page)).toEqual(["Cinder", "Ash"]);
  await expectAutosaved(page);
  await page.reload();
  await setup(page).click();
  await expect(state(page)).toContainText("No changes since.");
});

test("a story without a name asks for one, at 320 pixels and with keys alone", async ({ page }) => {
  await knowsAutosave(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await page.getByRole("button", { name: "Create story" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Unnamed story" })).toBeVisible();
  const start = "You can start writing now. You’ll need a name when you choose “Save story”.";
  await expect(message(page, start)).toBeVisible();
  await expect(page.getByRole("tab", { name: "Wheel" })).toBeFocused();
  await message(page, start)
    .getByRole("button", { name: /^Close message/ })
    .press("Enter");
  await expect(message(page, start)).toHaveCount(0);

  await setup(page).press("Enter");
  const save = state(page).getByRole("button", { name: "Save story" });
  await tabTo(page, save);
  await page.keyboard.press("Enter");
  await expect(nameField(page)).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.type("   ");
  await page.keyboard.press("Enter");
  await expect(naming(page).getByRole("alert")).toContainText("Type a name first");
  await expect(nameField(page)).toBeFocused();
  await expect(nameField(page)).toHaveAccessibleDescription(/^Type a name first/);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(naming(page)).toHaveCount(0);
  await expect(save).toBeFocused();
  await expectTitle(page, "");
  expect(await versions(page)).toEqual([]);

  await page.keyboard.press("ControlOrMeta+s");
  await nameField(page).fill("  Cinder ");
  await page.keyboard.press("Enter");
  await expectSaid(page, "Saved “Cinder” in My Stories on this browser.");
  await expect(save).toBeFocused();
  await expectTitle(page, "Cinder");
  expect(await versions(page)).toEqual(["Cinder"]);
  await expect(message(page, start)).toHaveCount(0);
  await expectCan(page, "Undo", true);

  // It has a name now, so nothing is asked.
  await rename(page, "Ash");
  await page.keyboard.press("ControlOrMeta+s");
  await expectSaid(page, "Saved “Ash”.");
  await expect(naming(page)).toHaveCount(0);
});

test("a save that fails stays on the page, and can be tried again or downloaded", async ({
  page,
}) => {
  await knowsAutosave(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openBlank(page);
  await rename(page, "Cinder");
  await fill(page);
  await page.keyboard.press("ControlOrMeta+s");
  const error = message(page, "“Cinder” couldn’t be saved in this browser.");
  await expect(error).toContainText("The browser has no room left for it.");
  await expect(error).toContainText("Your story is still open");
  await expectAccessible(page);
  await expectTitle(page, "Cinder");
  const download = page.waitForEvent("download");
  await error.getByRole("button", { name: /^Download story/ }).press("Enter");
  expect((await download).suggestedFilename()).toBe("Cinder.story.ts");
  await expect(error).toBeVisible();

  await page.evaluate(() => window.dispatchEvent(new Event("test-room")));
  await error.getByRole("button", { name: /^Try again/ }).press("Enter");
  await expectSaid(page, "Saved “Cinder” in My Stories on this browser.");
  await expect(error).toHaveCount(0);
  expect(await versions(page)).toEqual(["Cinder"]);
});

test("a save takes along the title of a chapter that is being typed", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await choosePlace(page, "Off");
  await button(page, "Add a chapter").click();
  await page.keyboard.type("Arrival");
  await page.keyboard.press("ControlOrMeta+s");
  await expectSaid(page, "Saved “Cinder”");
  await page.reload();
  await expectTitle(page, "Cinder");
  await expect(page.getByText("Arrival. Double-click for the Chapter Inspector")).toHaveCount(1);
});

test("the error of a save goes with its story, since its buttons are about the open one", async ({
  page,
}) => {
  await knowsAutosave(page);
  await openBlank(page);
  await rename(page, "Cinder");
  await fill(page);
  await page.keyboard.press("ControlOrMeta+s");
  const error = message(page, "“Cinder” couldn’t be saved in this browser.");
  await rename(page, "Ash");
  await expect(error).toBeVisible();
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill("Other");
  await page.keyboard.press("Enter");
  await expectTitle(page, "Other");
  await expect(error).toHaveCount(0);
});

test("with autosave off a save says what it covers, and is there after closing", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Cinder");
  await choosePlace(page, "Off");
  await page.keyboard.press("ControlOrMeta+s");
  await expectSaid(page, "Autosave is off, so later changes aren’t kept there");
  let asked = 0;
  page.on("dialog", (dialog) => {
    asked += 1;
    void dialog.accept();
  });
  await page.reload();
  await expectTitle(page, "Cinder");
  expect(asked).toBe(0);
  await setup(page).click();
  await expect(page.getByRole("region", { name: "Autosave", exact: true })).toContainText(
    "removes every story that Plotty keeps there, also what you saved",
  );
  await rename(page, "Ash");
  await page.reload();
  await expectTitle(page, "Cinder");
  expect(asked).toBe(1);
});

test("what was saved outlives the autosaved copies, and opens again", async ({ page }) => {
  await knowsAutosave(page);
  await openBlank(page);
  await rename(page, "Cinder");
  await page.keyboard.press("ControlOrMeta+s");
  await expectSaid(page, "Saved “Cinder”");
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill("Other");
  await page.keyboard.press("Enter");
  await expectTitle(page, "Other");
  await expectAutosaved(page);
  await chooseInMenu(page, "System settings");
  await button(page, "Delete autosaved copies").click();
  await button(page, "Click again to delete").click();
  await expectSaid(page, "Deleted.");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "New story");
  await page.getByRole("button", { name: /^Open Cinder/ }).click();
  await expectTitle(page, "Cinder");
  await setup(page).click();
  await expect(state(page)).toContainText("No changes since.");
});
